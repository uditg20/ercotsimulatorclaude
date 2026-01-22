import { HistoricalPricePoint } from '../types';

export interface DailyFeatures {
  date: string; // YYYY-MM-DD
  startIndex: number;
  endIndex: number;
  middayAvg: number; // 11:00-14:00 average
  eveningAvg: number; // 17:00-21:00 average
  morningAvg: number; // 06:00-10:00 average
  dailyMax: number;
  dailyMin: number;
  rampToEvening: number; // eveningAvg - middayAvg
  realizedVol: number; // daily stdev of prices
  spikeScore: number; // max price / median price
  daRtBias: number; // avg(RT - DA) if available
  maxPriceHour: number;
  intervals: HistoricalPricePoint[];
}

export interface ScenarioWindow {
  scenarioId: string;
  startIndex: number;
  endIndex: number;
  startDate: Date;
  endDate: Date;
  dateLabel: string; // "Feb 15, 2021"
  dateRange: string; // "2021-02-15 10:00 → 2021-02-15 22:00"
  matchQuality: 'exact' | 'good' | 'closest';
  matchReason: string;
}

// Compute daily features from historical data
function computeDailyFeatures(data: HistoricalPricePoint[]): DailyFeatures[] {
  const dayMap = new Map<string, HistoricalPricePoint[]>();

  // Group by date
  for (const point of data) {
    const dateKey = point.timestamp.toISOString().split('T')[0];
    if (!dayMap.has(dateKey)) {
      dayMap.set(dateKey, []);
    }
    dayMap.get(dateKey)!.push(point);
  }

  const features: DailyFeatures[] = [];

  for (const [date, intervals] of dayMap) {
    if (intervals.length < 12) continue; // Need at least half a day

    // Sort by timestamp
    intervals.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

    // Find start/end indices in original data
    const startIndex = data.findIndex(p => p === intervals[0]);
    const endIndex = data.findIndex(p => p === intervals[intervals.length - 1]);

    // Extract prices by time of day
    const getHour = (p: HistoricalPricePoint) => p.timestamp.getHours();

    const morningPrices = intervals.filter(p => getHour(p) >= 6 && getHour(p) < 11).map(p => p.rtLMP);
    const middayPrices = intervals.filter(p => getHour(p) >= 11 && getHour(p) < 15).map(p => p.rtLMP);
    const eveningPrices = intervals.filter(p => getHour(p) >= 17 && getHour(p) < 22).map(p => p.rtLMP);
    const allPrices = intervals.map(p => p.rtLMP);

    const avg = (arr: number[]) => arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
    const stdev = (arr: number[]) => {
      if (arr.length < 2) return 0;
      const mean = avg(arr);
      return Math.sqrt(arr.reduce((sum, x) => sum + Math.pow(x - mean, 2), 0) / arr.length);
    };
    const median = (arr: number[]) => {
      if (arr.length === 0) return 0;
      const sorted = [...arr].sort((a, b) => a - b);
      return sorted[Math.floor(sorted.length / 2)];
    };

    const morningAvg = avg(morningPrices);
    const middayAvg = avg(middayPrices);
    const eveningAvg = avg(eveningPrices);
    const dailyMax = Math.max(...allPrices);
    const dailyMin = Math.min(...allPrices);
    const realizedVol = stdev(allPrices);
    const medianPrice = median(allPrices);
    const spikeScore = medianPrice > 0 ? dailyMax / medianPrice : 1;

    // DA-RT bias (if DA data exists)
    const daRtDiffs = intervals
      .filter(p => p.daLMP !== undefined && p.daLMP !== 0)
      .map(p => p.rtLMP - p.daLMP);
    const daRtBias = avg(daRtDiffs);

    // Find hour of max price
    const maxInterval = intervals.reduce((max, p) => p.rtLMP > max.rtLMP ? p : max, intervals[0]);
    const maxPriceHour = maxInterval.timestamp.getHours();

    features.push({
      date,
      startIndex,
      endIndex,
      morningAvg,
      middayAvg,
      eveningAvg,
      dailyMax,
      dailyMin,
      rampToEvening: eveningAvg - middayAvg,
      realizedVol,
      spikeScore,
      daRtBias,
      maxPriceHour,
      intervals,
    });
  }

  return features;
}

// Score each day for each scenario type
function scoreDayForScenario(day: DailyFeatures, scenarioId: string, allDays: DailyFeatures[]): number {
  // Compute percentiles for normalization
  const allVols = allDays.map(d => d.realizedVol).sort((a, b) => a - b);
  const allSpikes = allDays.map(d => d.spikeScore).sort((a, b) => a - b);
  const allRamps = allDays.map(d => d.rampToEvening).sort((a, b) => a - b);
  const allMaxes = allDays.map(d => d.dailyMax).sort((a, b) => a - b);

  const percentile = (arr: number[], val: number) => {
    const idx = arr.findIndex(v => v >= val);
    return idx === -1 ? 1 : idx / arr.length;
  };

  switch (scenarioId) {
    case 'solar-noon-crash':
      // Want: low midday, high evening, positive ramp
      const middayDrop = day.morningAvg > 0 ? (day.morningAvg - day.middayAvg) / day.morningAvg : 0;
      const eveningRamp = day.rampToEvening;
      return middayDrop * 50 + Math.max(0, eveningRamp) * 2;

    case 'evening-peak':
      // Want: high evening relative to day, peak in evening hours
      const eveningPeakScore = day.eveningAvg > day.middayAvg ? (day.eveningAvg - day.middayAvg) : 0;
      const peakInEvening = (day.maxPriceHour >= 17 && day.maxPriceHour <= 21) ? 50 : 0;
      return eveningPeakScore * 2 + peakInEvening;

    case 'scarcity-alert':
      // Want: high spike score (top percentile), high max price
      return percentile(allSpikes, day.spikeScore) * 100 + percentile(allMaxes, day.dailyMax) * 50;

    case 'high-ancillary':
      // Want: moderate volatility (AS prices track vol), not extreme spikes
      const volPercentile = percentile(allVols, day.realizedVol);
      const notTooSpiky = day.spikeScore < 3 ? 20 : 0;
      return volPercentile * 50 + notTooSpiky;

    case 'low-confidence':
      // Want: high volatility day (makes forecast unreliable)
      return percentile(allVols, day.realizedVol) * 100;

    case 'virtuals-opportunity':
      // Want: consistent DA-RT bias (predictable mispricing)
      const biasStrength = Math.abs(day.daRtBias);
      const lowVol = 1 - percentile(allVols, day.realizedVol);
      return biasStrength * 5 + lowVol * 30;

    case 'cycle-budget-tight':
      // Want: normal day (any day works, scenario constrains budget)
      // Prefer moderate activity
      return 50 - Math.abs(percentile(allVols, day.realizedVol) - 0.5) * 50;

    case 'regime-shift':
      // Want: big change in behavior morning vs afternoon
      const morningVsAfternoon = Math.abs(day.eveningAvg - day.morningAvg);
      return morningVsAfternoon * 2 + percentile(allRamps, Math.abs(day.rampToEvening)) * 50;

    default:
      return 0;
  }
}

// Get window bounds for a scenario based on the matched day
function getWindowBounds(
  day: DailyFeatures,
  scenarioId: string,
  data: HistoricalPricePoint[]
): { start: number; end: number } {
  const intervals = day.intervals;
  const getHour = (p: HistoricalPricePoint) => p.timestamp.getHours();

  switch (scenarioId) {
    case 'solar-noon-crash':
      // 10:00-22:00 to show midday low + evening ramp
      const solarStart = intervals.find(p => getHour(p) >= 10);
      const solarEnd = intervals.filter(p => getHour(p) <= 22).pop();
      return {
        start: solarStart ? data.indexOf(solarStart) : day.startIndex,
        end: solarEnd ? data.indexOf(solarEnd) : day.endIndex,
      };

    case 'evening-peak':
      // 16:00-22:00
      const eveningStart = intervals.find(p => getHour(p) >= 16);
      const eveningEnd = intervals.filter(p => getHour(p) <= 22).pop();
      return {
        start: eveningStart ? data.indexOf(eveningStart) : day.startIndex,
        end: eveningEnd ? data.indexOf(eveningEnd) : day.endIndex,
      };

    case 'scarcity-alert':
      // Window centered around max price ± 2 hours
      const maxInterval = intervals.reduce((max, p) => p.rtLMP > max.rtLMP ? p : max, intervals[0]);
      const maxHour = maxInterval.timestamp.getHours();
      const scarcityStart = intervals.find(p => getHour(p) >= Math.max(0, maxHour - 2));
      const scarcityEnd = intervals.filter(p => getHour(p) <= Math.min(23, maxHour + 2)).pop();
      return {
        start: scarcityStart ? data.indexOf(scarcityStart) : day.startIndex,
        end: scarcityEnd ? data.indexOf(scarcityEnd) : day.endIndex,
      };

    default:
      // Full day for other scenarios
      return { start: day.startIndex, end: day.endIndex };
  }
}

// Format date for display
function formatDateLabel(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatDateRange(start: Date, end: Date): string {
  const formatDateTime = (d: Date) => {
    const date = d.toISOString().split('T')[0];
    const time = d.toTimeString().slice(0, 5);
    return `${date} ${time}`;
  };
  return `${formatDateTime(start)} → ${formatDateTime(end)}`;
}

// Main function: find best windows for all scenarios
export function findScenarioWindows(
  data: HistoricalPricePoint[],
  scenarioIds: string[]
): Map<string, ScenarioWindow> {
  const results = new Map<string, ScenarioWindow>();

  if (data.length < 24) {
    // Not enough data - return empty with fallback
    for (const id of scenarioIds) {
      results.set(id, {
        scenarioId: id,
        startIndex: 0,
        endIndex: Math.min(24, data.length - 1),
        startDate: data[0]?.timestamp || new Date(),
        endDate: data[Math.min(24, data.length - 1)]?.timestamp || new Date(),
        dateLabel: 'No data',
        dateRange: 'No historical data available',
        matchQuality: 'closest',
        matchReason: 'Insufficient data in CSV',
      });
    }
    return results;
  }

  const dailyFeatures = computeDailyFeatures(data);

  if (dailyFeatures.length === 0) {
    // Fallback
    for (const id of scenarioIds) {
      results.set(id, {
        scenarioId: id,
        startIndex: 0,
        endIndex: Math.min(24, data.length - 1),
        startDate: data[0].timestamp,
        endDate: data[Math.min(24, data.length - 1)].timestamp,
        dateLabel: formatDateLabel(data[0].timestamp),
        dateRange: formatDateRange(data[0].timestamp, data[Math.min(24, data.length - 1)].timestamp),
        matchQuality: 'closest',
        matchReason: 'Could not compute daily features',
      });
    }
    return results;
  }

  for (const scenarioId of scenarioIds) {
    // Score all days
    const scores = dailyFeatures.map(day => ({
      day,
      score: scoreDayForScenario(day, scenarioId, dailyFeatures),
    }));

    // Sort by score descending
    scores.sort((a, b) => b.score - a.score);

    const bestDay = scores[0].day;
    const bestScore = scores[0].score;
    const bounds = getWindowBounds(bestDay, scenarioId, data);

    // Determine match quality
    const maxPossibleScore = 150; // Rough estimate
    const matchQuality: 'exact' | 'good' | 'closest' =
      bestScore > maxPossibleScore * 0.7 ? 'exact' :
      bestScore > maxPossibleScore * 0.4 ? 'good' : 'closest';

    const startDate = data[bounds.start].timestamp;
    const endDate = data[bounds.end].timestamp;

    results.set(scenarioId, {
      scenarioId,
      startIndex: bounds.start,
      endIndex: bounds.end,
      startDate,
      endDate,
      dateLabel: formatDateLabel(startDate),
      dateRange: formatDateRange(startDate, endDate),
      matchQuality,
      matchReason: getMatchReason(scenarioId, bestDay, matchQuality),
    });
  }

  return results;
}

function getMatchReason(scenarioId: string, day: DailyFeatures, quality: string): string {
  const qualityPrefix = quality === 'exact' ? 'Strong match:' :
    quality === 'good' ? 'Good match:' : 'Closest match:';

  switch (scenarioId) {
    case 'solar-noon-crash':
      return `${qualityPrefix} Midday prices ${((day.morningAvg - day.middayAvg) / day.morningAvg * 100).toFixed(0)}% below morning`;
    case 'evening-peak':
      return `${qualityPrefix} Evening ramp of $${day.rampToEvening.toFixed(0)}/MWh`;
    case 'scarcity-alert':
      return `${qualityPrefix} Price spike to $${day.dailyMax.toFixed(0)}/MWh (${day.spikeScore.toFixed(1)}x median)`;
    case 'high-ancillary':
      return `${qualityPrefix} Volatility $${day.realizedVol.toFixed(1)}/MWh (AS opportunity)`;
    case 'low-confidence':
      return `${qualityPrefix} High volatility day ($${day.realizedVol.toFixed(1)}/MWh stdev)`;
    case 'virtuals-opportunity':
      return `${qualityPrefix} DA-RT bias of $${day.daRtBias.toFixed(1)}/MWh`;
    case 'cycle-budget-tight':
      return `${qualityPrefix} Normal trading day`;
    case 'regime-shift':
      return `${qualityPrefix} Morning→evening shift of $${Math.abs(day.eveningAvg - day.morningAvg).toFixed(0)}/MWh`;
    default:
      return qualityPrefix;
  }
}

// Get scarcity proxy explanation
export function getScarcityProxyExplanation(data: HistoricalPricePoint[], threshold: number = 0.995): string {
  const allPrices = data.map(p => p.rtLMP).sort((a, b) => a - b);
  const topPercentilePrice = allPrices[Math.floor(allPrices.length * threshold)];
  return `Scarcity proxy: price in top ${((1 - threshold) * 100).toFixed(1)}% of all intervals (>${topPercentilePrice?.toFixed(0) || 'N/A'} $/MWh)`;
}

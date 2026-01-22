import { HistoricalPricePoint, HistoricalDataState } from '../types';

const DEFAULT_CSV_PATH = '/data/ercot-historical.csv';

export async function loadHistoricalData(): Promise<HistoricalDataState> {
  try {
    const response = await fetch(DEFAULT_CSV_PATH);

    if (!response.ok) {
      throw new Error(`Failed to fetch CSV: ${response.status}`);
    }

    const text = await response.text();
    const dataPoints = parseERCOTCSV(text);

    if (dataPoints.length === 0) {
      throw new Error('No valid data points found in CSV');
    }

    const timestamps = dataPoints.map(p => p.timestamp);

    return {
      isLoaded: true,
      isLoading: false,
      error: null,
      fileName: 'ercot-historical.csv',
      dataPoints,
      dateRange: {
        start: new Date(Math.min(...timestamps.map(t => t.getTime()))),
        end: new Date(Math.max(...timestamps.map(t => t.getTime()))),
      },
      availableSeries: getAvailableSeries(dataPoints[0]),
    };
  } catch (error) {
    return {
      isLoaded: false,
      isLoading: false,
      error: error instanceof Error ? error.message : 'Unknown error loading CSV',
      fileName: null,
      dataPoints: [],
      dateRange: { start: null, end: null },
      availableSeries: [],
    };
  }
}

function parseERCOTCSV(text: string): HistoricalPricePoint[] {
  const lines = text.split('\n');
  const dataPoints: HistoricalPricePoint[] = [];

  // Find column indices from header rows
  // CSV format: RowNum, RowType (H1/H2/D), DateTime, TimeZone, Date, HourEnding, ...data columns...
  // Row 1 (H1): Header names for first group of columns
  // Row 2 (H2): Header names for data columns
  // Row 3+ (D): Data rows

  const columnMap: Record<string, number> = {};

  // Parse header structure (rows 1-2)
  if (lines.length < 3) return dataPoints;

  const header1 = parseCSVLine(lines[0]);
  const header2 = parseCSVLine(lines[1]);

  // Map columns based on the two header rows
  // Note: First two columns are row number and row type marker
  for (let i = 0; i < Math.max(header1.length, header2.length); i++) {
    const h1 = header1[i]?.trim().replace(/"/g, '') || '';
    const h2 = header2[i]?.trim().replace(/"/g, '') || '';

    if (h1 === 'DateTime') columnMap['DateTime'] = i;
    if (h1 === 'TimeZone') columnMap['TimeZone'] = i;
    if (h1 === 'Date') columnMap['Date'] = i;
    if (h1 === 'HourEnding') columnMap['HourEnding'] = i;

    // Data columns from header2
    if (h2 === 'DALMP') columnMap['DALMP'] = i;
    if (h2 === 'RTLMP') columnMap['RTLMP'] = i;
    if (h2 === 'DACONG_ESTIMATED') columnMap['DACONG'] = i;
    if (h2 === 'RTCONG_ESTIMATED') columnMap['RTCONG'] = i;
    if (h2 === 'ASM_DA_REGUP') columnMap['ASM_DA_REGUP'] = i;
    if (h2 === 'ASM_DA_REGDOWN') columnMap['ASM_DA_REGDOWN'] = i;
    if (h2 === 'ASM_DA_RRS') columnMap['ASM_DA_RRS'] = i;
    if (h2 === 'ASM_DA_ECRS') columnMap['ASM_DA_ECRS'] = i;
    if (h2 === 'ASM_RT_REGUP') columnMap['ASM_RT_REGUP'] = i;
    if (h2 === 'ASM_RT_REGDOWN') columnMap['ASM_RT_REGDOWN'] = i;
  }

  // Parse data rows (starting from row 3)
  for (let i = 2; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const values = parseCSVLine(line);

    // Check if this is a data row - the second column should be "D"
    const rowType = values[1]?.replace(/"/g, '').trim();
    if (rowType !== 'D') continue;

    try {
      const dateTimeStr = values[columnMap['DateTime']]?.replace(/"/g, '').trim();
      if (!dateTimeStr) continue;

      const timestamp = parseERCOTDateTime(dateTimeStr);
      if (!timestamp || isNaN(timestamp.getTime())) continue;

      const daLMP = parseFloat(values[columnMap['DALMP']]?.replace(/"/g, '') || '0');
      const rtLMP = parseFloat(values[columnMap['RTLMP']]?.replace(/"/g, '') || '0');

      // Skip rows with invalid price data
      if (isNaN(daLMP) && isNaN(rtLMP)) continue;

      dataPoints.push({
        timestamp,
        daLMP: isNaN(daLMP) ? rtLMP : daLMP,
        rtLMP: isNaN(rtLMP) ? daLMP : rtLMP,
        daCongestion: safeParseFloat(values[columnMap['DACONG']]),
        rtCongestion: safeParseFloat(values[columnMap['RTCONG']]),
        asmDaRegUp: safeParseFloat(values[columnMap['ASM_DA_REGUP']]),
        asmDaRegDown: safeParseFloat(values[columnMap['ASM_DA_REGDOWN']]),
        asmDaRRS: safeParseFloat(values[columnMap['ASM_DA_RRS']]),
        asmDaECRS: safeParseFloat(values[columnMap['ASM_DA_ECRS']]),
        asmRtRegUp: safeParseFloat(values[columnMap['ASM_RT_REGUP']]),
        asmRtRegDown: safeParseFloat(values[columnMap['ASM_RT_REGDOWN']]),
      });
    } catch (e) {
      // Skip problematic rows
      continue;
    }
  }

  // Sort by timestamp
  dataPoints.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

  return dataPoints;
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);

  return result;
}

function parseERCOTDateTime(dateTimeStr: string): Date {
  // Format: "01/01/2023 01:00:00"
  const parts = dateTimeStr.split(' ');
  if (parts.length < 2) {
    // Try alternate format
    return new Date(dateTimeStr);
  }

  const dateParts = parts[0].split('/');
  const timeParts = parts[1].split(':');

  if (dateParts.length >= 3 && timeParts.length >= 3) {
    const month = parseInt(dateParts[0], 10) - 1;
    const day = parseInt(dateParts[1], 10);
    const year = parseInt(dateParts[2], 10);
    const hour = parseInt(timeParts[0], 10);
    const minute = parseInt(timeParts[1], 10);
    const second = parseInt(timeParts[2], 10);

    return new Date(year, month, day, hour, minute, second);
  }

  return new Date(dateTimeStr);
}

function safeParseFloat(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const cleaned = value.replace(/"/g, '').trim();
  if (!cleaned) return undefined;
  const num = parseFloat(cleaned);
  return isNaN(num) ? undefined : num;
}

function getAvailableSeries(sample: HistoricalPricePoint): string[] {
  const series: string[] = [];
  if (sample.daLMP !== undefined) series.push('DALMP');
  if (sample.rtLMP !== undefined) series.push('RTLMP');
  if (sample.daCongestion !== undefined) series.push('DA Congestion');
  if (sample.rtCongestion !== undefined) series.push('RT Congestion');
  if (sample.asmDaRegUp !== undefined) series.push('Reg Up (DA)');
  if (sample.asmDaRegDown !== undefined) series.push('Reg Down (DA)');
  if (sample.asmDaRRS !== undefined) series.push('RRS (DA)');
  if (sample.asmDaECRS !== undefined) series.push('ECRS (DA)');
  return series;
}

// Convert historical data to price points for the simulator
export function historicalToPricePoint(
  historical: HistoricalPricePoint,
  synthesizeAS: boolean = true
): {
  timestamp: Date;
  daPrice: number;
  rtPrice: number;
  regUpPrice: number;
  regDownPrice: number;
  rrsPrice: number;
  ecrsPrice: number;
  nonSpinPrice: number;
} {
  // Use actual AS prices if available, otherwise synthesize from RT volatility
  let regUpPrice = historical.asmDaRegUp ?? 0;
  let regDownPrice = historical.asmDaRegDown ?? 0;
  let rrsPrice = historical.asmDaRRS ?? 0;
  let ecrsPrice = historical.asmDaECRS ?? 0;

  if (synthesizeAS && (!historical.asmDaRegUp || historical.asmDaRegUp === 0)) {
    // Synthesize AS prices from RT price level and volatility
    const rtLevel = Math.abs(historical.rtLMP);
    const spread = Math.abs(historical.rtLMP - historical.daLMP);

    regUpPrice = Math.max(1, rtLevel * 0.15 + spread * 0.5);
    regDownPrice = Math.max(1, rtLevel * 0.10 + spread * 0.3);
    rrsPrice = Math.max(1, rtLevel * 0.12 + spread * 0.4);
    ecrsPrice = Math.max(1, rtLevel * 0.08 + spread * 0.2);
  }

  return {
    timestamp: historical.timestamp,
    daPrice: historical.daLMP,
    rtPrice: historical.rtLMP,
    regUpPrice,
    regDownPrice,
    rrsPrice,
    ecrsPrice,
    nonSpinPrice: Math.max(0.5, (rrsPrice || 0) * 0.5),
  };
}

// Find date ranges for specific scenarios
export function findScenarioDateRange(
  data: HistoricalPricePoint[],
  scenarioType: string
): { start: number; end: number } | null {
  if (data.length < 24) return null;

  switch (scenarioType) {
    case 'solar-noon-crash':
      // Find a day with significant noon price dip
      return findPatternWindow(data, (slice) => {
        const noonPrices = slice.filter((_, i) => i >= 10 && i <= 14);
        const avgNoon = noonPrices.reduce((s, p) => s + p.rtLMP, 0) / noonPrices.length;
        const avgMorning = slice.slice(6, 10).reduce((s, p) => s + p.rtLMP, 0) / 4;
        return avgNoon < avgMorning * 0.6;
      });

    case 'evening-peak':
      // Find a day with evening price spike
      return findPatternWindow(data, (slice) => {
        const eveningPrices = slice.filter((_, i) => i >= 17 && i <= 21);
        const avgEvening = eveningPrices.reduce((s, p) => s + p.rtLMP, 0) / eveningPrices.length;
        const avgDay = slice.reduce((s, p) => s + p.rtLMP, 0) / slice.length;
        return avgEvening > avgDay * 1.5;
      });

    case 'scarcity-alert':
      // Find extreme price spike
      return findPatternWindow(data, (slice) => {
        return slice.some(p => p.rtLMP > 200);
      });

    case 'high-ancillary':
      // Find high AS price period
      return findPatternWindow(data, (slice) => {
        const avgAS = slice.reduce((s, p) => s + (p.asmDaRegUp || 0), 0) / slice.length;
        return avgAS > 10;
      });

    default:
      // Return a random 24-hour window
      const startIdx = Math.floor(Math.random() * (data.length - 24));
      return { start: startIdx, end: startIdx + 24 };
  }
}

function findPatternWindow(
  data: HistoricalPricePoint[],
  matcher: (slice: HistoricalPricePoint[]) => boolean
): { start: number; end: number } | null {
  // Look for 24-hour windows that match the pattern
  for (let i = 0; i < data.length - 24; i += 24) {
    const slice = data.slice(i, i + 24);
    if (matcher(slice)) {
      return { start: i, end: i + 24 };
    }
  }
  // If no match, return first window
  return { start: 0, end: Math.min(24, data.length) };
}

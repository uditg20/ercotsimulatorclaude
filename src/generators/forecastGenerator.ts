import { ForecastPoint, ForecastConfig, MarketConditions } from '../types';
import { PriceGenerator } from './priceGenerator';

export class ForecastGenerator {
  private priceGenerator: PriceGenerator;

  constructor() {
    this.priceGenerator = new PriceGenerator();
  }

  generateForecast(
    conditions: MarketConditions,
    config: ForecastConfig,
    hoursAhead: number = 24,
    intervalMinutes: number = 15
  ): ForecastPoint[] {
    const points: ForecastPoint[] = [];
    const startTime = new Date();
    const numPoints = (hoursAhead * 60) / intervalMinutes;

    // Generate base prices
    const basePrices = this.priceGenerator.generateDailyPrices(conditions, intervalMinutes);

    for (let i = 0; i < numPoints && i < basePrices.length; i++) {
      const timestamp = new Date(startTime.getTime() + i * intervalMinutes * 60 * 1000);
      const hour = timestamp.getHours() + timestamp.getMinutes() / 60;
      const basePrice = basePrices[i];

      // Calculate confidence band width
      const bandMultiplier = this.getConfidenceBandMultiplier(config);
      const daUncertainty = config.bandWidth * bandMultiplier;
      const rtUncertainty = config.bandWidth * bandMultiplier * 1.3; // RT more uncertain

      // Add fragility effect (wider bands, potential bias)
      const fragilityFactor = config.isFragile ? 1.5 : 1.0;

      // Scarcity probability increases during peak hours and with scarcity likelihood
      const scarcityProb = this.calculateScarcityProbability(
        hour,
        conditions.scarcityLikelihood,
        conditions.rtVolatility
      );

      points.push({
        timestamp,
        daPriceMean: basePrice.daPrice,
        daPriceUpper: basePrice.daPrice * (1 + daUncertainty * fragilityFactor / 100),
        daPriceLower: Math.max(0, basePrice.daPrice * (1 - daUncertainty * fragilityFactor / 100)),
        rtPriceMean: basePrice.rtPrice,
        rtPriceUpper: basePrice.rtPrice * (1 + rtUncertainty * fragilityFactor / 100),
        rtPriceLower: Math.max(0, basePrice.rtPrice * (1 - rtUncertainty * fragilityFactor / 100)),
        scarcityProbability: scarcityProb,
      });
    }

    return points;
  }

  private getConfidenceBandMultiplier(config: ForecastConfig): number {
    switch (config.confidence) {
      case 'high':
        return 0.6;
      case 'medium':
        return 1.0;
      case 'low':
        return 1.8;
    }
  }

  private calculateScarcityProbability(
    hour: number,
    baseScarcityLikelihood: number,
    volatility: number
  ): number {
    let prob = baseScarcityLikelihood;

    // Higher during evening peak (5pm-9pm)
    if (hour >= 17 && hour <= 21) {
      prob *= 2.5;
    }
    // Lower during solar noon
    else if (hour >= 11 && hour <= 14) {
      prob *= 0.2;
    }
    // Moderate during morning ramp
    else if (hour >= 6 && hour <= 9) {
      prob *= 1.3;
    }

    // Volatility amplifies scarcity risk
    prob *= 1 + volatility * 0.5;

    return Math.min(1, prob);
  }

  // Get current forecast snapshot (next few hours)
  getCurrentForecastSnapshot(
    conditions: MarketConditions,
    config: ForecastConfig
  ): ForecastPoint[] {
    return this.generateForecast(conditions, config, 6, 15); // 6 hours ahead
  }
}

import { PricePoint, MarketConditions } from '../types';

// ERCOT-specific price pattern generator
export class PriceGenerator {
  private baseDAPrice = 50; // $/MWh

  generateDailyPrices(conditions: MarketConditions, intervalMinutes: number = 15): PricePoint[] {
    const pointsPerDay = (24 * 60) / intervalMinutes;
    const prices: PricePoint[] = [];
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    for (let i = 0; i < pointsPerDay; i++) {
      const timestamp = new Date(startOfDay.getTime() + i * intervalMinutes * 60 * 1000);
      const hour = timestamp.getHours() + timestamp.getMinutes() / 60;

      prices.push({
        timestamp,
        daPrice: this.generateDAPrice(hour, conditions),
        rtPrice: this.generateRTPrice(hour, conditions),
        regUpPrice: this.generateASPrice('reg-up', hour, conditions),
        regDownPrice: this.generateASPrice('reg-down', hour, conditions),
        rrsPrice: this.generateASPrice('rrs', hour, conditions),
        ecrsPrice: this.generateASPrice('ecrs', hour, conditions),
        nonSpinPrice: this.generateASPrice('non-spin', hour, conditions),
      });
    }

    return prices;
  }

  private generateDAPrice(hour: number, conditions: MarketConditions): number {
    let price = this.baseDAPrice;

    // ERCOT-specific daily pattern
    // Solar noon crash (11am-2pm)
    if (hour >= 11 && hour <= 14) {
      price *= 0.3 + (0.4 * (1 - conditions.daSpread));
    }
    // Evening peak (5pm-9pm)
    else if (hour >= 17 && hour <= 21) {
      price *= 1.5 + (1.0 * conditions.daSpread);
    }
    // Overnight (11pm-6am)
    else if (hour >= 23 || hour <= 6) {
      price *= 0.6;
    }
    // Morning ramp (6am-9am)
    else if (hour > 6 && hour < 9) {
      price *= 0.8 + 0.3 * ((hour - 6) / 3);
    }

    // Add some noise
    price *= 0.95 + Math.random() * 0.1;

    // Scarcity events (rare but extreme)
    if (Math.random() < conditions.scarcityLikelihood * 0.01) {
      price *= 5 + Math.random() * 10;
    }

    return Math.max(0, price);
  }

  private generateRTPrice(hour: number, conditions: MarketConditions): number {
    const daPrice = this.generateDAPrice(hour, conditions);

    // RT has volatility around DA
    const volatilitySpread = conditions.rtVolatility * 20 * (Math.random() - 0.5);
    let rtPrice = daPrice + volatilitySpread;

    // RT typically has slight premium during stress
    if (hour >= 17 && hour <= 21) {
      rtPrice *= 1.05 + conditions.rtVolatility * 0.1;
    }

    // Scarcity events are more common in RT
    if (Math.random() < conditions.scarcityLikelihood * 0.02) {
      rtPrice *= 8 + Math.random() * 12;
    }

    return Math.max(0, rtPrice);
  }

  private generateASPrice(
    product: string,
    hour: number,
    conditions: MarketConditions
  ): number {
    const basePrice = this.baseDAPrice * 0.3;
    let price = basePrice * (0.5 + conditions.ancillaryPriceLevel);

    // Regulation products (faster response, higher value)
    if (product === 'reg-up' || product === 'reg-down') {
      price *= 1.8;
      // Higher during peak hours
      if (hour >= 6 && hour <= 22) {
        price *= 1.3;
      }
    }

    // RRS (Responsive Reserve Service)
    if (product === 'rrs') {
      price *= 1.4;
      // Higher during stress periods
      if (hour >= 17 && hour <= 21) {
        price *= 1.5;
      }
    }

    // ECRS (Emergency Condition Responsive Service) - higher during scarcity
    if (product === 'ecrs') {
      price *= 0.8;
      if (conditions.scarcityLikelihood > 0.5) {
        price *= 2.5;
      }
    }

    // Non-Spin (lowest value, slowest response)
    if (product === 'non-spin') {
      price *= 0.6;
    }

    // Add noise
    price *= 0.9 + Math.random() * 0.2;

    return Math.max(0, price);
  }

  // Generate a single snapshot for current market state
  generateCurrentPrices(conditions: MarketConditions): PricePoint {
    const now = new Date();
    const hour = now.getHours() + now.getMinutes() / 60;

    return {
      timestamp: now,
      daPrice: this.generateDAPrice(hour, conditions),
      rtPrice: this.generateRTPrice(hour, conditions),
      regUpPrice: this.generateASPrice('reg-up', hour, conditions),
      regDownPrice: this.generateASPrice('reg-down', hour, conditions),
      rrsPrice: this.generateASPrice('rrs', hour, conditions),
      ecrsPrice: this.generateASPrice('ecrs', hour, conditions),
      nonSpinPrice: this.generateASPrice('non-spin', hour, conditions),
    };
  }
}

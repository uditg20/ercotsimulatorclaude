import {
  BatteryConfig,
  MarketConditions,
  ForecastConfig,
  RiskControls,
  Decision,
  StrategyValue,
  ForecastPoint,
  PricePoint,
  ActionType,
  AncillaryProduct,
  MarketRegime,
  BreakItMode,
} from '../types';

export class DecisionEngine {
  private readonly DEGRADATION_COST_PER_CYCLE = 50; // $/cycle (adjustable)

  evaluateStrategies(
    battery: BatteryConfig,
    market: MarketConditions,
    forecast: ForecastConfig,
    risks: RiskControls,
    currentPrices: PricePoint,
    forecastPoints: ForecastPoint[],
    regime: MarketRegime,
    breakItMode?: BreakItMode
  ): { decision: Decision; strategyValues: StrategyValue[] } {
    const strategies: StrategyValue[] = [];

    // Evaluate each strategy
    const physicalEnergy = this.evaluatePhysicalArbitrage(
      battery,
      market,
      forecast,
      risks,
      currentPrices,
      forecastPoints,
      breakItMode
    );
    strategies.push(physicalEnergy);

    const ancillary = this.evaluateAncillaryServices(
      battery,
      market,
      forecast,
      risks,
      currentPrices,
      regime
    );
    strategies.push(ancillary);

    const virtuals = this.evaluateVirtuals(
      battery,
      market,
      forecast,
      risks,
      currentPrices,
      forecastPoints,
      breakItMode
    );
    strategies.push(virtuals);

    const hold = this.evaluateHold(
      battery,
      market,
      forecast,
      risks,
      forecastPoints,
      breakItMode
    );
    strategies.push(hold);

    // Select best strategy
    strategies.sort((a, b) => b.riskAdjustedValue - a.riskAdjustedValue);
    const bestStrategy = strategies[0];
    const secondBest = strategies[1];

    // Generate decision with rationale
    const decision = this.generateDecision(
      bestStrategy,
      secondBest,
      battery,
      market,
      forecast,
      currentPrices
    );

    return { decision, strategyValues: strategies };
  }

  private evaluatePhysicalArbitrage(
    battery: BatteryConfig,
    _market: MarketConditions,
    forecast: ForecastConfig,
    _risks: RiskControls,
    currentPrices: PricePoint,
    forecastPoints: ForecastPoint[],
    breakItMode?: BreakItMode
  ): StrategyValue {
    const constraints: string[] = [];

    // Check cycle budget
    if (battery.dailyCycleBudget < 0.25) {
      constraints.push('Daily cycle budget tight');
    }

    // Check SOC constraints for charge/discharge
    if (battery.soc >= battery.maxSOC - 5) {
      constraints.push('SOC near maximum');
    }
    if (battery.soc <= battery.minSOC + 5) {
      constraints.push('SOC near minimum');
    }

    // Calculate expected spread
    const avgFutureRT = forecastPoints.slice(1, 9).reduce((sum, p) => sum + p.rtPriceMean, 0) / 8;
    const currentRT = currentPrices.rtPrice;
    const spread = Math.abs(avgFutureRT - currentRT);

    // Raw value based on spread
    let rawValue = spread * battery.powerMW * 0.25; // Per interval

    // Account for efficiency losses
    rawValue *= (battery.chargeEfficiency * battery.dischargeEfficiency);

    // Degradation cost
    const degradationCost = this.DEGRADATION_COST_PER_CYCLE * battery.degradationSensitivity;

    // Risk adjustments
    let riskAdjustedValue = rawValue - degradationCost;

    // Confidence haircut
    if (!breakItMode?.ignoreConfidence) {
      const confidenceHaircut = this.getConfidenceHaircut(forecast.confidence);
      riskAdjustedValue *= confidenceHaircut;
    }

    // Penalize if chasing spread with low confidence (unless in break-it mode)
    if (breakItMode?.alwaysChaseSpread) {
      riskAdjustedValue *= 1.5; // Artificially boost to demonstrate failure
    } else if (forecast.isFragile) {
      riskAdjustedValue *= 0.6; // Heavy penalty for fragile forecast
    }

    // Cycle budget penalty
    if (battery.dailyCycleBudget < 0.5) {
      riskAdjustedValue *= battery.dailyCycleBudget * 1.5;
    }

    // Max cycles check
    if (battery.dailyCycleBudget <= 0) {
      riskAdjustedValue = 0;
      constraints.push('Daily cycles exhausted');
    }

    return {
      strategy: 'Physical Energy Arbitrage',
      rawValue,
      riskAdjustedValue: Math.max(0, riskAdjustedValue),
      constraints,
    };
  }

  private evaluateAncillaryServices(
    battery: BatteryConfig,
    market: MarketConditions,
    _forecast: ForecastConfig,
    _risks: RiskControls,
    currentPrices: PricePoint,
    regime: MarketRegime
  ): StrategyValue {
    const constraints: string[] = [];

    // Check SOC headroom for AS provision
    const socHeadroom = battery.maxSOC - battery.soc;
    const socAvailable = battery.soc - battery.minSOC;

    if (socHeadroom < 20 && socAvailable < 20) {
      constraints.push('Insufficient SOC headroom for AS');
    }

    // Under RTC+B, AS and energy are co-optimized
    if (regime === 'rtc-b') {
      constraints.push('RTC+B co-optimization active');
    }

    // Regulation Up/Down (highest value, fastest response)
    const regValue = (currentPrices.regUpPrice + currentPrices.regDownPrice) / 2;
    const rrsValue = currentPrices.rrsPrice;
    const ecrsValue = currentPrices.ecrsPrice;

    // Best AS product
    const bestASPrice = Math.max(regValue, rrsValue, ecrsValue);

    // Raw value: AS pays for availability/speed with minimal throughput
    let rawValue = bestASPrice * battery.powerMW * 0.25; // Per interval

    // Minimal degradation (0.1 cycle equivalent for AS)
    const degradationCost = this.DEGRADATION_COST_PER_CYCLE * 0.1 * battery.degradationSensitivity;

    let riskAdjustedValue = rawValue - degradationCost;

    // AS is less sensitive to forecast confidence (paid for availability)
    const confidenceHaircut = 0.9; // Minimal haircut
    riskAdjustedValue *= confidenceHaircut;

    // Boost during high ancillary price regime
    if (market.ancillaryPriceLevel > 0.7) {
      riskAdjustedValue *= 1.3;
    }

    // Under RTC+B, AS value enhanced by co-optimization
    if (regime === 'rtc-b') {
      riskAdjustedValue *= 1.15;
    }

    return {
      strategy: 'Ancillary Services',
      rawValue,
      riskAdjustedValue: Math.max(0, riskAdjustedValue),
      constraints,
    };
  }

  private evaluateVirtuals(
    battery: BatteryConfig,
    _market: MarketConditions,
    forecast: ForecastConfig,
    risks: RiskControls,
    _currentPrices: PricePoint,
    forecastPoints: ForecastPoint[],
    breakItMode?: BreakItMode
  ): StrategyValue {
    const constraints: string[] = [];

    // Check virtual exposure limit
    const virtualHeadroom = risks.maxVirtualMWExposure; // Simplified
    if (virtualHeadroom < battery.powerMW * 0.5) {
      constraints.push('Virtual exposure limit approaching');
    }

    // Calculate expected DA-RT basis
    const avgForecastRT = forecastPoints.slice(0, 4).reduce((sum, p) => sum + p.rtPriceMean, 0) / 4;
    const avgForecastDA = forecastPoints.slice(0, 4).reduce((sum, p) => sum + p.daPriceMean, 0) / 4;
    const basis = avgForecastRT - avgForecastDA;

    // Raw value based on basis
    let rawValue = Math.abs(basis) * battery.powerMW * 0.25;

    // NO degradation cost (key advantage)
    let riskAdjustedValue = rawValue;

    // Confidence is CRITICAL for virtuals
    if (!breakItMode?.ignoreConfidence) {
      const confidenceHaircut = this.getConfidenceHaircut(forecast.confidence);
      riskAdjustedValue *= confidenceHaircut * confidenceHaircut; // Double penalty
    }

    // High confidence makes virtuals very attractive
    if (forecast.confidence === 'high' && !forecast.isFragile) {
      riskAdjustedValue *= 1.4;
    }

    // Low confidence kills virtual value
    if (forecast.confidence === 'low' || forecast.isFragile) {
      riskAdjustedValue *= 0.3;
    }

    // Boost when cycle budget tight (preserve battery life)
    if (battery.dailyCycleBudget < 0.5) {
      riskAdjustedValue *= 1.3;
      constraints.push('Preserves cycle budget');
    }

    return {
      strategy: 'DA Virtuals',
      rawValue,
      riskAdjustedValue: Math.max(0, riskAdjustedValue),
      constraints,
    };
  }

  private evaluateHold(
    battery: BatteryConfig,
    _market: MarketConditions,
    forecast: ForecastConfig,
    risks: RiskControls,
    forecastPoints: ForecastPoint[],
    breakItMode?: BreakItMode
  ): StrategyValue {
    const constraints: string[] = [];

    // Calculate scarcity option value
    const maxScarcityProb = Math.max(...forecastPoints.map(p => p.scarcityProbability));

    // Raw value: option value of holding SOC for scarcity
    let rawValue = 0;

    if (maxScarcityProb > 0.3) {
      // Scarcity events have extreme tail value
      const scarcityValue = maxScarcityProb * 500 * battery.powerMW; // $500/MWh scarcity premium
      rawValue = scarcityValue * 0.25; // Per interval
      constraints.push('Scarcity probability elevated');
    }

    // Uncertainty option value
    if (forecast.confidence === 'low' || forecast.isFragile) {
      const uncertaintyValue = forecast.bandWidth * 2 * battery.powerMW;
      rawValue += uncertaintyValue;
      constraints.push('High forecast uncertainty');
    }

    // Cycle preservation value
    if (battery.dailyCycleBudget < 0.3) {
      const cyclePreservationValue = (0.3 - battery.dailyCycleBudget) * 200 * battery.powerMW;
      rawValue += cyclePreservationValue;
      constraints.push('Preserving remaining cycle budget');
    }

    let riskAdjustedValue = rawValue;

    // If protect scarcity enabled
    if (risks.protectScarcity && maxScarcityProb > 0.4) {
      riskAdjustedValue *= 1.5;
    }

    // Break-it mode: never hold for scarcity
    if (breakItMode?.neverHoldForScarcity) {
      riskAdjustedValue *= 0.1; // Artificially suppress
    }

    return {
      strategy: 'Hold for Scarcity/Optionality',
      rawValue,
      riskAdjustedValue: Math.max(0, riskAdjustedValue),
      constraints,
    };
  }

  private getConfidenceHaircut(confidence: 'low' | 'medium' | 'high'): number {
    switch (confidence) {
      case 'high':
        return 0.95;
      case 'medium':
        return 0.75;
      case 'low':
        return 0.45;
    }
  }

  private generateDecision(
    best: StrategyValue,
    secondBest: StrategyValue,
    battery: BatteryConfig,
    market: MarketConditions,
    forecast: ForecastConfig,
    prices: PricePoint
  ): Decision {
    let action: ActionType = 'hold';
    let ancillaryProduct: AncillaryProduct | undefined;
    let virtualType: 'inc' | 'dec' | undefined;

    if (best.strategy.includes('Physical')) {
      action = prices.rtPrice > prices.daPrice ? 'discharge' : 'charge';
    } else if (best.strategy.includes('Ancillary')) {
      action = 'ancillary';
      // Select best AS product
      const asProducts = [
        { product: 'reg-up' as AncillaryProduct, price: prices.regUpPrice },
        { product: 'rrs' as AncillaryProduct, price: prices.rrsPrice },
        { product: 'ecrs' as AncillaryProduct, price: prices.ecrsPrice },
      ];
      ancillaryProduct = asProducts.sort((a, b) => b.price - a.price)[0].product;
    } else if (best.strategy.includes('Virtual')) {
      action = 'virtual';
      virtualType = prices.rtPrice > prices.daPrice ? 'inc' : 'dec';
    } else {
      action = 'hold';
    }

    const rationale = this.generateRationale(
      best,
      secondBest,
      action,
      battery,
      market,
      forecast
    );

    return {
      action,
      ancillaryProduct,
      virtualType,
      powerMW: battery.powerMW,
      expectedValue: best.rawValue,
      riskAdjustedValue: best.riskAdjustedValue,
      rationale,
    };
  }

  private generateRationale(
    best: StrategyValue,
    secondBest: StrategyValue,
    action: ActionType,
    battery: BatteryConfig,
    market: MarketConditions,
    forecast: ForecastConfig
  ): Decision['rationale'] {
    let signal = '';
    let constraint = '';
    let riskAvoided = '';
    let alternativeRejected = '';

    // Signal
    if (action === 'charge' || action === 'discharge') {
      signal = forecast.confidence === 'high'
        ? 'High confidence DA↔RT spread forecast'
        : 'Moderate price spread with acceptable confidence';
    } else if (action === 'ancillary') {
      signal = market.ancillaryPriceLevel > 0.7
        ? 'Elevated ancillary service prices'
        : 'Favorable AS pricing relative to energy arbitrage';
    } else if (action === 'virtual') {
      signal = forecast.confidence === 'high'
        ? 'High confidence DA-RT basis mispricing detected'
        : 'Clear DA-RT basis opportunity';
    } else {
      signal = market.scarcityLikelihood > 0.5
        ? 'Elevated scarcity probability in forecast'
        : forecast.confidence === 'low'
        ? 'Low forecast confidence creates high uncertainty'
        : 'Limited cycle budget remaining';
    }

    // Constraint
    if (battery.dailyCycleBudget < 0.3) {
      constraint = `Daily cycle budget ${(battery.dailyCycleBudget * 100).toFixed(0)}% remaining`;
    } else if (battery.soc > 80) {
      constraint = 'SOC near maximum capacity';
    } else if (battery.soc < 20) {
      constraint = 'SOC near minimum reserve';
    } else {
      constraint = best.constraints[0] || 'No binding constraints';
    }

    // Risk avoided
    if (forecast.confidence === 'low' && action !== 'charge' && action !== 'discharge') {
      riskAvoided = 'Avoided physical cycling with low forecast confidence';
    } else if (action === 'virtual') {
      riskAvoided = 'Monetized mispricing without battery throughput or degradation';
    } else if (action === 'ancillary') {
      riskAvoided = 'Minimal throughput and degradation; paid for speed and availability';
    } else if (action === 'hold') {
      riskAvoided = market.scarcityLikelihood > 0.5
        ? 'Preserved optionality for high-value scarcity events'
        : 'Avoided regret in uncertain market conditions';
    } else {
      riskAvoided = 'Confidence sufficient to justify physical arbitrage';
    }

    // Alternative rejected
    alternativeRejected = `${secondBest.strategy} rejected: ${
      best.riskAdjustedValue > secondBest.riskAdjustedValue * 1.2
        ? 'risk-adjusted value significantly lower'
        : secondBest.constraints[0] || 'lower expected return'
    }`;

    return {
      signal,
      constraint,
      riskAvoided,
      alternativeRejected,
    };
  }
}

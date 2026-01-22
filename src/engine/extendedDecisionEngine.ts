import {
  BatteryConfig,
  MarketConditions,
  ForecastConfig,
  RiskControls,
  DecisionExtended,
  StrategyValue,
  ForecastPoint,
  PricePoint,
  ActionType,
  AncillaryProduct,
  MarketRegime,
  BreakItMode,
  RiskProfileType,
  RiskLadderRung,
  VirtualPositionType,
} from '../types';
import { RISK_PROFILES } from '../utils/riskProfiles';
import { RISK_LADDER } from '../utils/riskLadder';

export class ExtendedDecisionEngine {
  private readonly DEGRADATION_COST_PER_CYCLE = 50;

  evaluateStrategies(
    battery: BatteryConfig,
    market: MarketConditions,
    forecast: ForecastConfig,
    risks: RiskControls,
    currentPrices: PricePoint,
    forecastPoints: ForecastPoint[],
    regime: MarketRegime,
    profile: RiskProfileType,
    rung: RiskLadderRung,
    breakItMode?: BreakItMode
  ): { decision: DecisionExtended; strategyValues: StrategyValue[] } {
    const profileConfig = RISK_PROFILES[profile];
    const rungConfig = RISK_LADDER[rung];
    const strategies: StrategyValue[] = [];

    // Evaluate each strategy with profile haircuts
    const physicalEnergy = this.evaluatePhysicalArbitrage(
      battery,
      market,
      forecast,
      risks,
      currentPrices,
      forecastPoints,
      profileConfig,
      rungConfig,
      breakItMode
    );
    strategies.push(physicalEnergy);

    const ancillary = this.evaluateAncillaryServices(
      battery,
      market,
      forecast,
      risks,
      currentPrices,
      regime,
      profileConfig,
      rungConfig
    );
    strategies.push(ancillary);

    const virtuals = this.evaluateVirtuals(
      battery,
      market,
      forecast,
      risks,
      currentPrices,
      forecastPoints,
      profileConfig,
      rungConfig,
      breakItMode
    );
    strategies.push(virtuals);

    const hold = this.evaluateHold(
      battery,
      market,
      forecast,
      risks,
      forecastPoints,
      profileConfig,
      rungConfig,
      breakItMode
    );
    strategies.push(hold);

    // Apply ladder tie-breaker preferences
    this.applyLadderTieBreakers(strategies, rungConfig);

    // Sort by risk-adjusted value
    strategies.sort((a, b) => b.riskAdjustedValue - a.riskAdjustedValue);
    const bestStrategy = strategies[0];
    const secondBest = strategies[1];

    // Generate decision with extended rationale
    const decision = this.generateExtendedDecision(
      bestStrategy,
      secondBest,
      battery,
      market,
      forecast,
      currentPrices,
      profile,
      rung,
      profileConfig,
      rungConfig
    );

    return { decision, strategyValues: strategies };
  }

  private applyLadderTieBreakers(
    strategies: StrategyValue[],
    rungConfig: typeof RISK_LADDER[RiskLadderRung]
  ): void {
    // Add small tie-breaker bonus based on ladder preferences
    const tieBreakBonus = 0.5;

    for (const strategy of strategies) {
      if (rungConfig.settings.preferHold && strategy.strategy.includes('Hold')) {
        strategy.riskAdjustedValue += tieBreakBonus;
      }
      if (rungConfig.settings.preferAS && strategy.strategy.includes('Ancillary')) {
        strategy.riskAdjustedValue += tieBreakBonus;
      }
      if (rungConfig.settings.preferVirtuals && strategy.strategy.includes('DA↔RT')) {
        strategy.riskAdjustedValue += tieBreakBonus;
      }
      if (rungConfig.settings.preferEnergy && strategy.strategy.includes('Physical')) {
        strategy.riskAdjustedValue += tieBreakBonus;
      }
    }
  }

  private evaluatePhysicalArbitrage(
    battery: BatteryConfig,
    _market: MarketConditions,
    forecast: ForecastConfig,
    _risks: RiskControls,
    currentPrices: PricePoint,
    forecastPoints: ForecastPoint[],
    profileConfig: typeof RISK_PROFILES[RiskProfileType],
    rungConfig: typeof RISK_LADDER[RiskLadderRung],
    breakItMode?: BreakItMode
  ): StrategyValue {
    const constraints: string[] = [];

    if (battery.dailyCycleBudget < 0.25) {
      constraints.push('Daily cycle budget tight');
    }
    if (battery.soc >= battery.maxSOC - 5) {
      constraints.push('SOC near maximum');
    }
    if (battery.soc <= battery.minSOC + 5) {
      constraints.push('SOC near minimum');
    }

    const avgFutureRT = forecastPoints.slice(1, 9).reduce((sum, p) => sum + p.rtPriceMean, 0) / 8;
    const currentRT = currentPrices.rtPrice;
    const spread = Math.abs(avgFutureRT - currentRT);

    // Check spread threshold from ladder
    if (spread < rungConfig.settings.spreadThreshold) {
      constraints.push(`Spread below threshold (${rungConfig.settings.spreadThreshold})`);
    }

    let rawValue = spread * battery.powerMW * 0.25;
    rawValue *= (battery.chargeEfficiency * battery.dischargeEfficiency);

    // Degradation cost with profile penalty
    const degradationCost = this.DEGRADATION_COST_PER_CYCLE *
      battery.degradationSensitivity *
      profileConfig.penalties.degradationPenalty;

    let riskAdjustedValue = rawValue - degradationCost;

    // Apply profile haircut
    riskAdjustedValue *= profileConfig.haircuts.energy;

    // Confidence haircut with profile sensitivity
    if (!breakItMode?.ignoreConfidence) {
      const baseHaircut = this.getConfidenceHaircut(forecast.confidence);
      const adjustedHaircut = Math.pow(baseHaircut, profileConfig.penalties.confidenceHaircut);
      riskAdjustedValue *= adjustedHaircut;
    }

    // Break-it mode boost
    if (breakItMode?.alwaysChaseSpread) {
      riskAdjustedValue *= 1.5;
    } else if (forecast.isFragile) {
      riskAdjustedValue *= 0.6;
    }

    // Cycle aggressiveness from ladder
    riskAdjustedValue *= rungConfig.settings.cycleAggressiveness;

    // Cycle budget penalty
    if (battery.dailyCycleBudget < 0.5) {
      riskAdjustedValue *= battery.dailyCycleBudget * 1.5;
    }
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
    regime: MarketRegime,
    profileConfig: typeof RISK_PROFILES[RiskProfileType],
    rungConfig: typeof RISK_LADDER[RiskLadderRung]
  ): StrategyValue {
    const constraints: string[] = [];

    const socHeadroom = battery.maxSOC - battery.soc;
    const socAvailable = battery.soc - battery.minSOC;

    if (socHeadroom < 20 && socAvailable < 20) {
      constraints.push('Insufficient SOC headroom for AS');
    }

    if (regime === 'rtc-b') {
      constraints.push('RTC+B: SOC feasibility continuously binding');
    }

    const regValue = (currentPrices.regUpPrice + currentPrices.regDownPrice) / 2;
    const rrsValue = currentPrices.rrsPrice;
    const ecrsValue = currentPrices.ecrsPrice;
    const bestASPrice = Math.max(regValue, rrsValue, ecrsValue);

    let rawValue = bestASPrice * battery.powerMW * 0.25;

    // Minimal degradation
    const degradationCost = this.DEGRADATION_COST_PER_CYCLE * 0.1 *
      battery.degradationSensitivity *
      profileConfig.penalties.degradationPenalty;

    let riskAdjustedValue = rawValue - degradationCost;

    // Apply profile haircut
    riskAdjustedValue *= profileConfig.haircuts.ancillary;

    // AS is less sensitive to confidence
    riskAdjustedValue *= 0.9;

    // Boost during high AS regime
    if (market.ancillaryPriceLevel > 0.7) {
      riskAdjustedValue *= 1.3;
    }

    // RTC+B enhancement
    if (regime === 'rtc-b') {
      riskAdjustedValue *= 1.15;
    }

    // Ladder preference boost
    if (rungConfig.activeModules.includes('ancillary')) {
      riskAdjustedValue *= 1.1;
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
    profileConfig: typeof RISK_PROFILES[RiskProfileType],
    rungConfig: typeof RISK_LADDER[RiskLadderRung],
    breakItMode?: BreakItMode
  ): StrategyValue {
    const constraints: string[] = [];

    // Adjusted virtual exposure based on ladder
    const adjustedExposure = risks.maxVirtualMWExposure * rungConfig.settings.virtualExposureMultiplier;
    if (adjustedExposure < battery.powerMW * 0.5) {
      constraints.push('Virtual exposure limit approaching');
    }

    const avgForecastRT = forecastPoints.slice(0, 4).reduce((sum, p) => sum + p.rtPriceMean, 0) / 4;
    const avgForecastDA = forecastPoints.slice(0, 4).reduce((sum, p) => sum + p.daPriceMean, 0) / 4;
    const basis = avgForecastRT - avgForecastDA;

    let rawValue = Math.abs(basis) * battery.powerMW * 0.25;

    // NO degradation cost
    let riskAdjustedValue = rawValue;

    // Apply profile haircut
    riskAdjustedValue *= profileConfig.haircuts.virtual;

    // Confidence is CRITICAL - apply profile-adjusted penalty
    if (!breakItMode?.ignoreConfidence) {
      const baseHaircut = this.getConfidenceHaircut(forecast.confidence);
      const adjustedHaircut = Math.pow(baseHaircut, profileConfig.penalties.virtualExposurePenalty);
      riskAdjustedValue *= adjustedHaircut;
    }

    // High confidence boost
    if (forecast.confidence === 'high' && !forecast.isFragile) {
      riskAdjustedValue *= 1.4;
    }

    // Low confidence penalty
    if (forecast.confidence === 'low' || forecast.isFragile) {
      riskAdjustedValue *= 0.3;
    }

    // Cycle preservation bonus
    if (battery.dailyCycleBudget < 0.5) {
      riskAdjustedValue *= 1.3;
      constraints.push('Preserves cycle budget');
    }

    // Ladder preference
    if (rungConfig.activeModules.includes('virtual')) {
      riskAdjustedValue *= 1.15;
    }

    return {
      strategy: 'DA↔RT Financial Position',
      rawValue,
      riskAdjustedValue: Math.max(0, riskAdjustedValue),
      constraints,
    };
  }

  private evaluateHold(
    battery: BatteryConfig,
    market: MarketConditions,
    forecast: ForecastConfig,
    risks: RiskControls,
    forecastPoints: ForecastPoint[],
    profileConfig: typeof RISK_PROFILES[RiskProfileType],
    rungConfig: typeof RISK_LADDER[RiskLadderRung],
    breakItMode?: BreakItMode
  ): StrategyValue {
    const constraints: string[] = [];

    const maxScarcityProb = Math.max(...forecastPoints.map(p => p.scarcityProbability));
    let rawValue = 0;

    // Scarcity option value with profile multiplier
    if (maxScarcityProb > 0.3) {
      const scarcityValue = maxScarcityProb * 500 * battery.powerMW *
        profileConfig.penalties.scarcityOptionMultiplier;
      rawValue = scarcityValue * 0.25;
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

    // Apply profile haircut
    riskAdjustedValue *= profileConfig.haircuts.hold;

    // Scarcity protection
    if (risks.protectScarcity && maxScarcityProb > 0.4) {
      riskAdjustedValue *= 1.5;
    }

    // Ladder scarcity reserve setting
    if (rungConfig.settings.reserveSOCForScarcity && market.scarcityLikelihood > 0.4) {
      riskAdjustedValue *= 1.3;
    }

    // Break-it mode
    if (breakItMode?.neverHoldForScarcity) {
      riskAdjustedValue *= 0.1;
    }

    // Ladder preference
    if (rungConfig.activeModules.includes('hold')) {
      riskAdjustedValue *= 1.1;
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
      case 'high': return 0.95;
      case 'medium': return 0.75;
      case 'low': return 0.45;
    }
  }

  private generateExtendedDecision(
    best: StrategyValue,
    secondBest: StrategyValue,
    battery: BatteryConfig,
    market: MarketConditions,
    forecast: ForecastConfig,
    prices: PricePoint,
    profile: RiskProfileType,
    rung: RiskLadderRung,
    profileConfig: typeof RISK_PROFILES[RiskProfileType],
    rungConfig: typeof RISK_LADDER[RiskLadderRung]
  ): DecisionExtended {
    let action: ActionType = 'hold';
    let ancillaryProduct: AncillaryProduct | undefined;
    let virtualType: VirtualPositionType | undefined;

    if (best.strategy.includes('Physical')) {
      action = prices.rtPrice > prices.daPrice ? 'discharge' : 'charge';
    } else if (best.strategy.includes('Ancillary')) {
      action = 'ancillary';
      const asProducts = [
        { product: 'reg-up' as AncillaryProduct, price: prices.regUpPrice },
        { product: 'rrs' as AncillaryProduct, price: prices.rrsPrice },
        { product: 'ecrs' as AncillaryProduct, price: prices.ecrsPrice },
      ];
      ancillaryProduct = asProducts.sort((a, b) => b.price - a.price)[0].product;
    } else if (best.strategy.includes('DA↔RT')) {
      action = 'virtual';
      virtualType = prices.rtPrice > prices.daPrice ? 'buy-da-settle-rt' : 'sell-da-settle-rt';
    } else {
      action = 'hold';
    }

    const rationale = this.generateRationale(best, secondBest, action, battery, market, forecast);

    // Generate risk lens explanation
    const haircutExplanation = this.generateHaircutExplanation(profile, rung, profileConfig, rungConfig);
    const tieBreakExplanation = this.generateTieBreakExplanation(best, secondBest, rungConfig);

    return {
      action,
      ancillaryProduct,
      virtualType: virtualType as 'inc' | 'dec' | undefined, // Type compatibility
      powerMW: battery.powerMW,
      expectedValue: best.rawValue,
      riskAdjustedValue: best.riskAdjustedValue,
      rationale,
      riskLens: {
        profileApplied: profile,
        rungApplied: rung,
        haircutExplanation,
        tieBreakExplanation,
      },
    };
  }

  private generateRationale(
    best: StrategyValue,
    secondBest: StrategyValue,
    action: ActionType,
    battery: BatteryConfig,
    market: MarketConditions,
    forecast: ForecastConfig
  ): DecisionExtended['rationale'] {
    let signal = '';
    let constraint = '';
    let riskAvoided = '';
    let alternativeRejected = '';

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
        ? 'High confidence DA↔RT basis mispricing detected'
        : 'Clear DA↔RT basis opportunity';
    } else {
      signal = market.scarcityLikelihood > 0.5
        ? 'Elevated scarcity probability in forecast'
        : forecast.confidence === 'low'
        ? 'Low forecast confidence creates high uncertainty'
        : 'Limited cycle budget remaining';
    }

    if (battery.dailyCycleBudget < 0.3) {
      constraint = `Daily cycle budget ${(battery.dailyCycleBudget * 100).toFixed(0)}% remaining`;
    } else if (battery.soc > 80) {
      constraint = 'SOC near maximum capacity';
    } else if (battery.soc < 20) {
      constraint = 'SOC near minimum reserve';
    } else {
      constraint = best.constraints[0] || 'No binding constraints';
    }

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

    alternativeRejected = `${secondBest.strategy} rejected: ${
      best.riskAdjustedValue > secondBest.riskAdjustedValue * 1.2
        ? 'risk-adjusted value significantly lower'
        : secondBest.constraints[0] || 'lower expected return'
    }`;

    return { signal, constraint, riskAvoided, alternativeRejected };
  }

  private generateHaircutExplanation(
    profile: RiskProfileType,
    _rung: RiskLadderRung,
    profileConfig: typeof RISK_PROFILES[RiskProfileType],
    _rungConfig: typeof RISK_LADDER[RiskLadderRung]
  ): string {
    const profileName = profileConfig.name.split('(')[0].trim();

    if (profile === 'conservative') {
      return `${profileName} profile applies heavier penalties to forecast-dependent strategies and values scarcity protection highly.`;
    } else if (profile === 'aggressive') {
      return `${profileName} profile reduces penalties on active strategies but enforces tighter stop-out discipline.`;
    } else if (profile === 'defensive') {
      return `${profileName} profile strongly favors holding for scarcity events over other revenue streams.`;
    } else {
      return `${profileName} profile applies balanced adjustments across all strategy types.`;
    }
  }

  private generateTieBreakExplanation(
    best: StrategyValue,
    secondBest: StrategyValue,
    rungConfig: typeof RISK_LADDER[RiskLadderRung]
  ): string | undefined {
    const valueDiff = Math.abs(best.riskAdjustedValue - secondBest.riskAdjustedValue);
    const isClose = valueDiff < 2;

    if (!isClose) return undefined;

    return `Close call: Rung ${rungConfig.rung} (${rungConfig.name}) prefers ${
      rungConfig.settings.preferHold ? 'holding' :
      rungConfig.settings.preferAS ? 'ancillary services' :
      rungConfig.settings.preferVirtuals ? 'financial positions' :
      rungConfig.settings.preferEnergy ? 'physical arbitrage' : 'best opportunity'
    } when values are similar.`;
  }
}

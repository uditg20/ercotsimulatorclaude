// Core type definitions for ERCOT BESS Simulator

export type ConfidenceLevel = 'low' | 'medium' | 'high';
export type MarketRegime = 'pre-rtc-b' | 'rtc-b';

export interface BatteryConfig {
  soc: number; // State of Charge (%)
  powerMW: number; // Power capacity (MW)
  durationHours: number; // 2h or 4h
  chargeEfficiency: number; // 0-1
  dischargeEfficiency: number; // 0-1
  minSOC: number; // %
  maxSOC: number; // %
  dailyCycleBudget: number;
  annualCycleBudget: number;
  degradationSensitivity: number; // 0-1 (conservative to aggressive)
  rampSpeed: number; // MW/min
}

export interface MarketConditions {
  daSpread: number; // Day-Ahead spread (Low→High)
  rtVolatility: number; // Real-Time volatility (Low→High)
  ancillaryPriceLevel: number; // AS price level (Low→High)
  scarcityLikelihood: number; // 0-1
}

export interface ForecastConfig {
  confidence: ConfidenceLevel;
  bandWidth: number; // Numeric band width
  isFragile: boolean; // Forecast stable vs fragile
}

export interface RiskControls {
  maxDailyCycles: number;
  maxVirtualMWExposure: number;
  enableLossLimit: boolean;
  protectScarcity: boolean;
  minSOCReservedForScarcity: number; // %
}

export interface PricePoint {
  timestamp: Date;
  daPrice: number;
  rtPrice: number;
  regUpPrice: number;
  regDownPrice: number;
  rrsPrice: number;
  ecrsPrice: number;
  nonSpinPrice: number;
}

export interface ForecastPoint {
  timestamp: Date;
  daPriceMean: number;
  daPriceUpper: number;
  daPriceLower: number;
  rtPriceMean: number;
  rtPriceUpper: number;
  rtPriceLower: number;
  scarcityProbability: number;
}

export type ActionType = 'charge' | 'discharge' | 'ancillary' | 'virtual' | 'hold';

export type AncillaryProduct = 'reg-up' | 'reg-down' | 'rrs' | 'ecrs' | 'non-spin';

export interface Decision {
  action: ActionType;
  ancillaryProduct?: AncillaryProduct;
  virtualType?: 'inc' | 'dec';
  powerMW?: number;
  socChange?: number;
  expectedValue: number;
  riskAdjustedValue: number;
  rationale: {
    signal: string;
    constraint: string;
    riskAvoided: string;
    alternativeRejected: string;
  };
}

export interface StrategyValue {
  strategy: string;
  rawValue: number;
  riskAdjustedValue: number;
  constraints: string[];
}

export interface PnLAttribution {
  energyPnL: number;
  ancillaryPnL: number;
  virtualPnL: number;
  degradationCost: number;
  forecastErrorImpact: number;
  totalPnL: number;
}

export interface SimulationState {
  currentSOC: number;
  cyclesUsedToday: number;
  cyclesUsedAnnual: number;
  virtualExposureMW: number;
  asCommitmentMW: number;
  currentDecision: Decision;
  strategyValues: StrategyValue[];
  pnl: PnLAttribution;
  timestamp: Date;
}

export interface ScenarioPreset {
  id: string;
  name: string;
  description: string;
  expectedAction: ActionType;
  rationale: string;
  marketConditions: MarketConditions;
  forecastConfig: ForecastConfig;
  batteryOverrides?: Partial<BatteryConfig>;
}

export interface BreakItMode {
  ignoreConfidence: boolean;
  alwaysChaseSpread: boolean;
  neverHoldForScarcity: boolean;
}

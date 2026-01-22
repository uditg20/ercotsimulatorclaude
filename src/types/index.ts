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

// ==================== RISK LADDER ====================

export type RiskLadderRung = 1 | 2 | 3 | 4 | 5 | 6;

export interface RiskLadderConfig {
  rung: RiskLadderRung;
  name: string;
  description: string;
  optionalitySold: string;
  risk: string;
  revenueLever: string;
  activeModules: ('energy' | 'ancillary' | 'virtual' | 'hold')[];
  heatLevel: 1 | 2 | 3 | 4 | 5;
  expectedDrawdown: number; // 0-1
  // Settings this rung applies
  settings: {
    preferHold: boolean;
    preferAS: boolean;
    preferVirtuals: boolean;
    preferEnergy: boolean;
    spreadThreshold: number; // Min spread to chase
    reserveSOCForScarcity: boolean;
    cycleAggressiveness: number; // 0-1
    virtualExposureMultiplier: number; // Multiplier on max exposure
  };
}

// ==================== RISK PROFILES ====================

export type RiskProfileType =
  | 'conservative'
  | 'balanced'
  | 'aggressive'
  | 'opportunistic'
  | 'defensive';

export interface RiskProfile {
  id: RiskProfileType;
  name: string;
  objective: string;
  avoids: string;
  makesMoney: string;
  failureMode: string;
  // Haircuts applied to strategy values (0-1, where 1 = no haircut)
  haircuts: {
    energy: number;
    ancillary: number;
    virtual: number;
    hold: number;
  };
  // Penalty/multiplier strengths
  penalties: {
    confidenceHaircut: number; // 0-2 (higher = more sensitive to confidence)
    degradationPenalty: number; // 0-2
    scarcityOptionMultiplier: number; // 0-3
    virtualExposurePenalty: number; // 0-2
    stopOutSensitivity: number; // 0-2
  };
  // Default risk control overrides
  riskControlOverrides: Partial<RiskControls>;
  // Rationale language style
  languageStyle: 'conservative' | 'balanced' | 'aggressive';
}

// ==================== HISTORICAL DATA ====================

export interface HistoricalPricePoint {
  timestamp: Date;
  daLMP: number;
  rtLMP: number;
  daCongestion?: number;
  rtCongestion?: number;
  asmDaRegUp?: number;
  asmDaRegDown?: number;
  asmDaRRS?: number;
  asmDaECRS?: number;
  asmRtRegUp?: number;
  asmRtRegDown?: number;
}

export interface HistoricalDataState {
  isLoaded: boolean;
  isLoading: boolean;
  error: string | null;
  fileName: string | null;
  dataPoints: HistoricalPricePoint[];
  dateRange: {
    start: Date | null;
    end: Date | null;
  };
  availableSeries: string[];
}

export interface PlaybackState {
  isPlaying: boolean;
  currentIndex: number;
  speed: number; // 1x, 2x, 4x
  startIndex: number;
  endIndex: number;
}

// ==================== PROFILE COMPARISON ====================

export interface ProfileComparisonResult {
  profileId: RiskProfileType;
  profileName: string;
  totalPnL: number;
  maxDrawdown: number;
  cyclesUsed: number;
  intervalBreakdown: {
    hold: number;
    ancillary: number;
    energy: number;
    virtual: number;
  };
  biggestFailure: {
    timestamp: Date;
    loss: number;
    reason: string;
  } | null;
}

// ==================== SCENARIO CONTENT (SELECTIONS/ACTIONS/RESULTS) ====================

export interface ScenarioSelections {
  daSpread: string;        // e.g., "Low" or "High"
  rtVolatility: string;    // e.g., "Moderate" or "Elevated"
  ancillaryPrices: string; // e.g., "Normal" or "Elevated"
  scarcityRisk: string;    // e.g., "Low" or "High"
  confidence: string;      // e.g., "High" or "Low"
  cycleBudget?: string;    // e.g., "Tight" (optional)
}

export interface ScenarioActions {
  primaryAction: string;   // e.g., "Charge battery during solar valley"
  posture: string;         // e.g., "Balanced / Rung 3"
  keyReason: string;       // e.g., "Low prices + evening spread opportunity"
}

export interface ScenarioResults {
  lastRunPnL?: number;     // Last run P&L (populated dynamically)
  expectedOutcome: string; // e.g., "Capture $15-25/MWh spread"
  riskNote: string;        // e.g., "Moderate forecast confidence limits position size"
}

export interface ScenarioContent {
  selections: ScenarioSelections;
  actions: ScenarioActions;
  results: ScenarioResults;
}

// ==================== UPDATED SCENARIO PRESETS ====================

export interface ScenarioPresetExtended extends ScenarioPreset {
  recommendedProfile: RiskProfileType;
  recommendedRung: RiskLadderRung;
  riskPostureRationale: string;
  content: ScenarioContent;           // New SELECTIONS/ACTIONS/RESULTS
  historicalWindow?: {                // Matched from CSV
    dateLabel: string;                // "Feb 15, 2021"
    dateRange: string;                // "2021-02-15 10:00 → 2021-02-15 22:00"
    matchQuality: 'exact' | 'good' | 'closest';
    matchReason: string;
    startIndex: number;
    endIndex: number;
  };
}

// ==================== DECISION WITH RISK LENS ====================

export interface DecisionExtended extends Decision {
  riskLens?: {
    profileApplied: RiskProfileType;
    rungApplied: RiskLadderRung;
    haircutExplanation: string;
    tieBreakExplanation?: string;
  };
}

// ==================== VIRTUAL TYPE UPDATE (ERCOT TERMINOLOGY) ====================

export type VirtualPositionType = 'buy-da-settle-rt' | 'sell-da-settle-rt';

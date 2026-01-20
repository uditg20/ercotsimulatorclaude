import { ScenarioPreset } from '../types';

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'solar-noon-crash',
    name: 'Solar Noon Crash',
    description: 'Low prices midday due to solar oversupply, moderate confidence',
    expectedAction: 'charge',
    rationale: 'DA prices bottoming out with high confidence. Charge now to capitalize on evening peak spread.',
    marketConditions: {
      daSpread: 0.3,
      rtVolatility: 0.4,
      ancillaryPriceLevel: 0.3,
      scarcityLikelihood: 0.2,
    },
    forecastConfig: {
      confidence: 'medium',
      bandWidth: 15,
      isFragile: false,
    },
  },
  {
    id: 'evening-peak',
    name: 'Evening Peak',
    description: 'High prices 5-9pm, clear discharge opportunity',
    expectedAction: 'discharge',
    rationale: 'Strong evening demand peak. RT prices elevated with high confidence. Discharge to capture spread.',
    marketConditions: {
      daSpread: 0.8,
      rtVolatility: 0.6,
      ancillaryPriceLevel: 0.4,
      scarcityLikelihood: 0.4,
    },
    forecastConfig: {
      confidence: 'high',
      bandWidth: 10,
      isFragile: false,
    },
  },
  {
    id: 'scarcity-alert',
    name: 'Scarcity Alert',
    description: 'High tail risk, holding SOC dominates',
    expectedAction: 'hold',
    rationale: 'Scarcity probability elevated. Current spreads insufficient to justify cycling. Preserve optionality for extreme price events.',
    marketConditions: {
      daSpread: 0.5,
      rtVolatility: 0.9,
      ancillaryPriceLevel: 0.5,
      scarcityLikelihood: 0.85,
    },
    forecastConfig: {
      confidence: 'low',
      bandWidth: 40,
      isFragile: true,
    },
  },
  {
    id: 'high-ancillary',
    name: 'High Ancillary Day',
    description: 'AS markets elevated, ancillaries dominate energy arbitrage',
    expectedAction: 'ancillary',
    rationale: 'Regulation prices elevated. Risk-adjusted return on speed/availability dominates low-confidence energy arbitrage. Minimal throughput preserves cycles.',
    marketConditions: {
      daSpread: 0.4,
      rtVolatility: 0.5,
      ancillaryPriceLevel: 0.9,
      scarcityLikelihood: 0.3,
    },
    forecastConfig: {
      confidence: 'medium',
      bandWidth: 20,
      isFragile: false,
    },
  },
  {
    id: 'low-confidence',
    name: 'Low Confidence Day',
    description: 'Forecast uncertainty high, hold or ancillaries preferred',
    expectedAction: 'hold',
    rationale: 'Forecast confidence low. Wide uncertainty bands make energy arbitrage risky. Ancillaries or holding preferred to avoid regret.',
    marketConditions: {
      daSpread: 0.6,
      rtVolatility: 0.7,
      ancillaryPriceLevel: 0.6,
      scarcityLikelihood: 0.4,
    },
    forecastConfig: {
      confidence: 'low',
      bandWidth: 50,
      isFragile: true,
    },
  },
  {
    id: 'virtuals-opportunity',
    name: 'Virtuals Opportunity',
    description: 'High confidence DA-RT mispricing, virtuals dominate',
    expectedAction: 'virtual',
    rationale: 'Clear DA-RT basis with high forecast confidence. Virtuals monetize mispricing without cycling battery. Zero throughput cost.',
    marketConditions: {
      daSpread: 0.7,
      rtVolatility: 0.3,
      ancillaryPriceLevel: 0.4,
      scarcityLikelihood: 0.2,
    },
    forecastConfig: {
      confidence: 'high',
      bandWidth: 8,
      isFragile: false,
    },
  },
  {
    id: 'cycle-budget-tight',
    name: 'Cycle Budget Tight',
    description: 'Limited cycles remaining, virtuals/hold preferred',
    expectedAction: 'virtual',
    rationale: 'Daily cycle budget nearly exhausted. Physical arbitrage penalized heavily. Virtuals or holding preserve remaining optionality.',
    marketConditions: {
      daSpread: 0.6,
      rtVolatility: 0.5,
      ancillaryPriceLevel: 0.5,
      scarcityLikelihood: 0.3,
    },
    forecastConfig: {
      confidence: 'high',
      bandWidth: 12,
      isFragile: false,
    },
    batteryOverrides: {
      dailyCycleBudget: 0.3,
    },
  },
  {
    id: 'regime-shift',
    name: 'Regime Shift',
    description: 'Forecast fragile, optimizer becomes defensive',
    expectedAction: 'ancillary',
    rationale: 'Market regime uncertain. Forecast models fragile. Optimizer shifts to defensive posture: ancillaries provide revenue with minimal directional risk.',
    marketConditions: {
      daSpread: 0.5,
      rtVolatility: 0.8,
      ancillaryPriceLevel: 0.7,
      scarcityLikelihood: 0.5,
    },
    forecastConfig: {
      confidence: 'low',
      bandWidth: 60,
      isFragile: true,
    },
  },
];

export function getScenarioById(id: string): ScenarioPreset | undefined {
  return SCENARIO_PRESETS.find(s => s.id === id);
}

import { ScenarioPresetExtended, RiskProfileType, RiskLadderRung } from '../types';

export const SCENARIO_PRESETS: ScenarioPresetExtended[] = [
  {
    id: 'solar-noon-crash',
    name: 'Solar Noon Crash',
    description: 'Low prices midday due to solar oversupply',
    expectedAction: 'charge',
    rationale: 'DA prices bottoming out. Charge now to capitalize on evening peak spread.',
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
    recommendedProfile: 'balanced',
    recommendedRung: 3,
    riskPostureRationale: 'Clear charging opportunity with moderate confidence — selective energy arbitrage appropriate.',
    content: {
      selections: {
        daSpread: 'Low (midday solar)',
        rtVolatility: 'Moderate',
        ancillaryPrices: 'Normal',
        scarcityRisk: 'Low',
        confidence: 'Medium',
      },
      actions: {
        primaryAction: 'Charge battery during solar valley',
        posture: 'Balanced / Rung 3',
        keyReason: 'Midday prices depressed → evening spread opportunity',
      },
      results: {
        expectedOutcome: 'Capture $15-25/MWh spread by evening discharge',
        riskNote: 'Moderate confidence limits aggressive sizing',
      },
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
    recommendedProfile: 'aggressive',
    recommendedRung: 3,
    riskPostureRationale: 'High-confidence peak with strong spreads — aggressive posture justified for energy arbitrage.',
    content: {
      selections: {
        daSpread: 'High',
        rtVolatility: 'Elevated',
        ancillaryPrices: 'Moderate',
        scarcityRisk: 'Moderate',
        confidence: 'High',
      },
      actions: {
        primaryAction: 'Discharge into evening peak',
        posture: 'Aggressive / Rung 3',
        keyReason: 'Strong demand + high confidence = full dispatch',
      },
      results: {
        expectedOutcome: 'Capture $40-80/MWh peak spread',
        riskNote: 'Monitor for scarcity escalation',
      },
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
    recommendedProfile: 'defensive',
    recommendedRung: 5,
    riskPostureRationale: 'Scarcity risk elevated — defensive posture with scarcity-tail positioning preserves option value.',
    content: {
      selections: {
        daSpread: 'Moderate',
        rtVolatility: 'Very High',
        ancillaryPrices: 'Elevated',
        scarcityRisk: 'High (85%+)',
        confidence: 'Low (fragile forecast)',
      },
      actions: {
        primaryAction: 'Hold SOC for scarcity event',
        posture: 'Defensive / Rung 5',
        keyReason: 'Option value of SOC > current spread',
      },
      results: {
        expectedOutcome: 'Preserve optionality for $200-5000/MWh spikes',
        riskNote: 'Opportunity cost if scarcity does not materialize',
      },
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
    recommendedProfile: 'balanced',
    recommendedRung: 2,
    riskPostureRationale: 'AS prices attractive — AS Availability Harvester captures value with minimal cycling.',
    content: {
      selections: {
        daSpread: 'Moderate',
        rtVolatility: 'Moderate',
        ancillaryPrices: 'High',
        scarcityRisk: 'Low-Moderate',
        confidence: 'Medium',
      },
      actions: {
        primaryAction: 'Commit to ancillary services (Reg Up/RRS)',
        posture: 'Balanced / Rung 2',
        keyReason: 'AS $/MW > energy arbitrage risk-adjusted',
      },
      results: {
        expectedOutcome: 'Earn $8-15/MW-hr availability payment',
        riskNote: 'Minimal throughput (~0.1 cycle equivalent)',
      },
    },
  },
  {
    id: 'low-confidence',
    name: 'Low Confidence Day',
    description: 'Forecast uncertainty high, defensive posture',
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
    recommendedProfile: 'conservative',
    recommendedRung: 1,
    riskPostureRationale: 'Low confidence demands defensive positioning — preserve optionality and avoid regret.',
    content: {
      selections: {
        daSpread: 'Appears High (uncertain)',
        rtVolatility: 'Elevated',
        ancillaryPrices: 'Moderate-High',
        scarcityRisk: 'Moderate (uncertain)',
        confidence: 'Low (wide bands)',
      },
      actions: {
        primaryAction: 'Hold or light AS commitment',
        posture: 'Conservative / Rung 1',
        keyReason: 'Forecast unreliable → avoid directional bets',
      },
      results: {
        expectedOutcome: 'Preserve optionality, avoid regret',
        riskNote: 'May miss opportunities if forecast was right',
      },
    },
  },
  {
    id: 'virtuals-opportunity',
    name: 'Virtuals Opportunity',
    description: 'High confidence DA-RT mispricing',
    expectedAction: 'virtual',
    rationale: 'Clear DA-RT basis with high forecast confidence. Financial positions monetize mispricing without cycling battery. Zero throughput cost.',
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
    recommendedProfile: 'balanced',
    recommendedRung: 4,
    riskPostureRationale: 'High confidence + clear mispricing = virtuals overlay perfect for monetizing without cycling.',
    content: {
      selections: {
        daSpread: 'High',
        rtVolatility: 'Low',
        ancillaryPrices: 'Normal',
        scarcityRisk: 'Low',
        confidence: 'High (tight bands)',
      },
      actions: {
        primaryAction: 'Take DA-RT financial position (Buy DA, Settle RT)',
        posture: 'Balanced / Rung 4',
        keyReason: 'Clear mispricing + zero battery wear',
      },
      results: {
        expectedOutcome: 'Capture $5-15/MWh DA-RT basis',
        riskNote: 'Exposure limited by position sizing rules',
      },
    },
  },
  {
    id: 'cycle-budget-tight',
    name: 'Cycle Budget Tight',
    description: 'Limited cycles remaining, preserve throughput',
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
    recommendedProfile: 'conservative',
    recommendedRung: 4,
    riskPostureRationale: 'Tight cycle budget — use virtuals to earn without depleting physical optionality.',
    content: {
      selections: {
        daSpread: 'Moderate-High',
        rtVolatility: 'Moderate',
        ancillaryPrices: 'Normal',
        scarcityRisk: 'Low-Moderate',
        confidence: 'High',
        cycleBudget: 'Tight (30% remaining)',
      },
      actions: {
        primaryAction: 'Virtuals or Hold (avoid cycling)',
        posture: 'Conservative / Rung 4',
        keyReason: 'Physical throughput too expensive',
      },
      results: {
        expectedOutcome: 'Preserve cycles for higher-value opportunities',
        riskNote: 'Degradation cost dominates spread value',
      },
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
    recommendedProfile: 'opportunistic',
    recommendedRung: 2,
    riskPostureRationale: 'Regime uncertainty — opportunistic profile with AS harvesting avoids directional bets.',
    content: {
      selections: {
        daSpread: 'Moderate (uncertain)',
        rtVolatility: 'High',
        ancillaryPrices: 'Elevated',
        scarcityRisk: 'Moderate (50%)',
        confidence: 'Low (regime change)',
      },
      actions: {
        primaryAction: 'Pivot to ancillary services',
        posture: 'Opportunistic / Rung 2',
        keyReason: 'AS revenue without directional forecast bet',
      },
      results: {
        expectedOutcome: 'Stable AS income while market stabilizes',
        riskNote: 'Miss energy upside if regime resolves favorably',
      },
    },
  },
];

export function getScenarioById(id: string): ScenarioPresetExtended | undefined {
  return SCENARIO_PRESETS.find(s => s.id === id);
}

export function getRecommendedPosture(scenarioId: string): {
  profile: RiskProfileType;
  rung: RiskLadderRung;
  rationale: string;
} | null {
  const scenario = getScenarioById(scenarioId);
  if (!scenario) return null;

  return {
    profile: scenario.recommendedProfile,
    rung: scenario.recommendedRung,
    rationale: scenario.riskPostureRationale,
  };
}

// Get all scenario IDs for window finding
export function getAllScenarioIds(): string[] {
  return SCENARIO_PRESETS.map(s => s.id);
}

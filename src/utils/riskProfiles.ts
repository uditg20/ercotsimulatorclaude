import { RiskProfile, RiskProfileType, RiskControls } from '../types';

export const RISK_PROFILES: Record<RiskProfileType, RiskProfile> = {
  conservative: {
    id: 'conservative',
    name: 'Conservative (Capital Preservation)',
    objective: 'Preserve optionality and avoid regret',
    avoids: 'Large drawdowns, forecast errors, over-cycling',
    makesMoney: 'High-confidence AS + selective scarcity plays',
    failureMode: 'Under-earns in strong trending markets',
    haircuts: {
      energy: 0.7, // Penalize physical cycling
      ancillary: 1.0, // Full value for AS
      virtual: 0.5, // Heavy penalty for virtuals
      hold: 1.2, // Boost hold value
    },
    penalties: {
      confidenceHaircut: 1.8, // Very sensitive to confidence
      degradationPenalty: 1.5, // High degradation cost awareness
      scarcityOptionMultiplier: 1.5, // Value scarcity option highly
      virtualExposurePenalty: 1.8, // Heavy virtual penalty
      stopOutSensitivity: 0.8, // Less aggressive stop-outs (already conservative)
    },
    riskControlOverrides: {
      maxDailyCycles: 1.0,
      maxVirtualMWExposure: 100,
      enableLossLimit: true,
      protectScarcity: true,
      minSOCReservedForScarcity: 30,
    },
    languageStyle: 'conservative',
  },

  balanced: {
    id: 'balanced',
    name: 'Balanced (Risk-Managed Alpha)',
    objective: 'Optimize risk-adjusted returns across all levers',
    avoids: 'Excessive concentration in any one strategy',
    makesMoney: 'Diversified: spreads + AS + selective virtuals',
    failureMode: 'May miss extreme opportunities by staying balanced',
    haircuts: {
      energy: 0.9,
      ancillary: 1.0,
      virtual: 0.85,
      hold: 1.0,
    },
    penalties: {
      confidenceHaircut: 1.2,
      degradationPenalty: 1.0,
      scarcityOptionMultiplier: 1.0,
      virtualExposurePenalty: 1.0,
      stopOutSensitivity: 1.2,
    },
    riskControlOverrides: {
      maxDailyCycles: 1.5,
      maxVirtualMWExposure: 200,
      enableLossLimit: true,
      protectScarcity: true,
      minSOCReservedForScarcity: 20,
    },
    languageStyle: 'balanced',
  },

  aggressive: {
    id: 'aggressive',
    name: 'Aggressive (Revenue Maximizer)',
    objective: 'Maximize revenue with disciplined stop-outs',
    avoids: 'Leaving money on the table; idle capacity',
    makesMoney: 'All levers: energy + AS + virtuals combined',
    failureMode: 'Correlated losses during regime shifts; larger drawdowns',
    haircuts: {
      energy: 1.1, // Boost energy arbitrage
      ancillary: 0.95,
      virtual: 1.1, // Boost virtuals
      hold: 0.7, // Penalize holding
    },
    penalties: {
      confidenceHaircut: 0.8, // Less sensitive to confidence
      degradationPenalty: 0.7, // Accept more degradation
      scarcityOptionMultiplier: 0.6, // Lower scarcity option value
      virtualExposurePenalty: 0.6, // Lower virtual penalty
      stopOutSensitivity: 1.8, // TIGHTER stop-outs (discipline)
    },
    riskControlOverrides: {
      maxDailyCycles: 2.5,
      maxVirtualMWExposure: 350,
      enableLossLimit: true, // MUST have loss limits
      protectScarcity: false,
      minSOCReservedForScarcity: 10,
    },
    languageStyle: 'aggressive',
  },

  opportunistic: {
    id: 'opportunistic',
    name: 'Opportunistic (Regime-Switcher)',
    objective: 'Adapt strategy to current market regime',
    avoids: 'Stale positioning when markets shift',
    makesMoney: 'Reading regime changes before others',
    failureMode: 'Whipsaws during unclear transitions',
    haircuts: {
      energy: 1.0,
      ancillary: 1.0,
      virtual: 1.0,
      hold: 1.0,
    },
    penalties: {
      confidenceHaircut: 1.0,
      degradationPenalty: 1.0,
      scarcityOptionMultiplier: 1.2,
      virtualExposurePenalty: 0.9,
      stopOutSensitivity: 1.4,
    },
    riskControlOverrides: {
      maxDailyCycles: 2.0,
      maxVirtualMWExposure: 250,
      enableLossLimit: true,
      protectScarcity: true,
      minSOCReservedForScarcity: 15,
    },
    languageStyle: 'balanced',
  },

  defensive: {
    id: 'defensive',
    name: 'Defensive (Scarcity Protector)',
    objective: 'Position for extreme price events',
    avoids: 'Depleting SOC before scarcity arrives',
    makesMoney: 'Scarcity premiums and emergency dispatch',
    failureMode: 'Under-earns when scarcity doesn\'t materialize',
    haircuts: {
      energy: 0.6,
      ancillary: 0.9,
      virtual: 0.5,
      hold: 1.5, // Strong preference for holding
    },
    penalties: {
      confidenceHaircut: 1.5,
      degradationPenalty: 1.3,
      scarcityOptionMultiplier: 2.0, // Very high scarcity value
      virtualExposurePenalty: 1.5,
      stopOutSensitivity: 1.0,
    },
    riskControlOverrides: {
      maxDailyCycles: 0.75,
      maxVirtualMWExposure: 75,
      enableLossLimit: true,
      protectScarcity: true,
      minSOCReservedForScarcity: 40,
    },
    languageStyle: 'conservative',
  },
};

export function getProfile(profileId: RiskProfileType): RiskProfile {
  return RISK_PROFILES[profileId];
}

export function applyProfileToRiskControls(
  profileId: RiskProfileType,
  baseControls: RiskControls
): RiskControls {
  const profile = RISK_PROFILES[profileId];
  return {
    ...baseControls,
    ...profile.riskControlOverrides,
  };
}

export function getProfileLanguage(
  profileId: RiskProfileType,
  context: 'signal' | 'risk' | 'decision'
): string {
  const profile = RISK_PROFILES[profileId];

  const languageMap = {
    conservative: {
      signal: 'Given our conservative mandate, we prioritize capital preservation',
      risk: 'Avoided potential regret from forecast error',
      decision: 'Selected the lower-risk option to preserve optionality',
    },
    balanced: {
      signal: 'Balancing risk and return across available opportunities',
      risk: 'Managed exposure while capturing reasonable upside',
      decision: 'Chose risk-adjusted best option across all levers',
    },
    aggressive: {
      signal: 'Exploiting the edge while maintaining discipline',
      risk: 'Accepted calculated risk within stop-out limits',
      decision: 'Maximized expected value within governance constraints',
    },
  };

  const style = profile.languageStyle;
  return languageMap[style][context];
}

export function getProfileExplainer(profileId: RiskProfileType): { point1: string; point2: string } {
  const explainers: Record<RiskProfileType, { point1: string; point2: string }> = {
    conservative: {
      point1: 'Prioritizes avoiding losses over maximizing gains',
      point2: 'Best for uncertain markets or risk-sensitive mandates',
    },
    balanced: {
      point1: 'Takes calculated risks with diversification',
      point2: 'Suitable for most market conditions',
    },
    aggressive: {
      point1: 'Accepts larger swings for higher expected returns',
      point2: 'Requires disciplined stop-outs to manage tail risk',
    },
    opportunistic: {
      point1: 'Shifts strategy based on detected regime',
      point2: 'Performs well in transitional markets',
    },
    defensive: {
      point1: 'Preserves SOC for scarcity events',
      point2: 'Underperforms in calm markets but shines in crises',
    },
  };
  return explainers[profileId];
}

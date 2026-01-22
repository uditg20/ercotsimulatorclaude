import { RiskLadderConfig, RiskLadderRung } from '../types';

export const RISK_LADDER: Record<RiskLadderRung, RiskLadderConfig> = {
  1: {
    rung: 1,
    name: 'Defensive / Preserve Optionality',
    description: 'Mostly hold SOC + selective AS; minimal cycling to preserve options',
    optionalitySold: 'Almost none — keep all options open',
    risk: 'Opportunity cost; under-earning in calm markets',
    revenueLever: 'Scarcity option value + high-quality AS',
    activeModules: ['hold', 'ancillary'],
    heatLevel: 1,
    expectedDrawdown: 0.05,
    settings: {
      preferHold: true,
      preferAS: true,
      preferVirtuals: false,
      preferEnergy: false,
      spreadThreshold: 50, // Only chase very large spreads
      reserveSOCForScarcity: true,
      cycleAggressiveness: 0.2,
      virtualExposureMultiplier: 0.3,
    },
  },
  2: {
    rung: 2,
    name: 'AS Availability Harvester',
    description: 'Prioritize Regulation/Reserves — paid for availability, low throughput',
    optionalitySold: 'Some SOC headroom for AS commitments',
    risk: 'SOC drift; missed energy arbitrage opportunities',
    revenueLever: 'Speed + availability payments with minimal degradation',
    activeModules: ['ancillary', 'hold'],
    heatLevel: 2,
    expectedDrawdown: 0.10,
    settings: {
      preferHold: false,
      preferAS: true,
      preferVirtuals: false,
      preferEnergy: false,
      spreadThreshold: 35,
      reserveSOCForScarcity: true,
      cycleAggressiveness: 0.3,
      virtualExposureMultiplier: 0.4,
    },
  },
  3: {
    rung: 3,
    name: 'Selective Energy Arbitrage',
    description: 'Cycle only when spreads are clearly worth the throughput cost',
    optionalitySold: 'Cycle budget when spread exceeds degradation',
    risk: 'Over-cycling; degradation cost; missing scarcity windows',
    revenueLever: 'DA-RT spreads (physical) when high confidence',
    activeModules: ['energy', 'ancillary', 'hold'],
    heatLevel: 3,
    expectedDrawdown: 0.18,
    settings: {
      preferHold: false,
      preferAS: false,
      preferVirtuals: false,
      preferEnergy: true,
      spreadThreshold: 20,
      reserveSOCForScarcity: true,
      cycleAggressiveness: 0.5,
      virtualExposureMultiplier: 0.5,
    },
  },
  4: {
    rung: 4,
    name: 'DA↔RT Mispricing / Virtuals Overlay',
    description: 'Use financial positions to monetize mispricing without cycling',
    optionalitySold: 'Forecast accuracy — exposed to prediction errors',
    risk: 'Forecast error losses; exposure limits; regime shift drawdowns',
    revenueLever: 'DA↔RT basis with zero throughput cost',
    activeModules: ['virtual', 'ancillary', 'hold'],
    heatLevel: 3,
    expectedDrawdown: 0.22,
    settings: {
      preferHold: false,
      preferAS: false,
      preferVirtuals: true,
      preferEnergy: false,
      spreadThreshold: 25,
      reserveSOCForScarcity: true,
      cycleAggressiveness: 0.4,
      virtualExposureMultiplier: 1.0,
    },
  },
  5: {
    rung: 5,
    name: 'Scarcity-Tail Positioning',
    description: 'Reserve SOC + position for rare extreme events; skip small spreads',
    optionalitySold: 'Regular earnings — betting on tail events',
    risk: 'Scarcity doesn\'t arrive; timing wrong; under-earning in calm periods',
    revenueLever: 'Extreme price spikes (scarcity events)',
    activeModules: ['hold', 'energy'],
    heatLevel: 4,
    expectedDrawdown: 0.28,
    settings: {
      preferHold: true,
      preferAS: false,
      preferVirtuals: false,
      preferEnergy: false,
      spreadThreshold: 40,
      reserveSOCForScarcity: true,
      cycleAggressiveness: 0.3,
      virtualExposureMultiplier: 0.5,
    },
  },
  6: {
    rung: 6,
    name: 'Aggressive Merchant / Multi-Lever',
    description: 'Combine Energy + AS + Virtuals with disciplined stop-outs',
    optionalitySold: 'All levers engaged — cycle budget + forecast + SOC',
    risk: 'Correlated losses; larger drawdowns; stop-out triggers',
    revenueLever: 'All revenue streams: spreads + AS + virtuals',
    activeModules: ['energy', 'ancillary', 'virtual'],
    heatLevel: 5,
    expectedDrawdown: 0.35,
    settings: {
      preferHold: false,
      preferAS: false,
      preferVirtuals: false,
      preferEnergy: false, // No preference — take best opportunity
      spreadThreshold: 12,
      reserveSOCForScarcity: false,
      cycleAggressiveness: 0.8,
      virtualExposureMultiplier: 1.2,
    },
  },
};

export function getRungSettings(rung: RiskLadderRung): RiskLadderConfig {
  return RISK_LADDER[rung];
}

export function getRungExplainer(rung: RiskLadderRung): { point1: string; point2: string } {
  const explainers: Record<RiskLadderRung, { point1: string; point2: string }> = {
    1: {
      point1: 'Preserve SOC for high-value opportunities',
      point2: 'Accept lower daily returns for crisis optionality',
    },
    2: {
      point1: 'Earn availability payments with minimal wear',
      point2: 'SOC reserved means missing some energy trades',
    },
    3: {
      point1: 'Only cycle when spread covers degradation + risk',
      point2: 'Balanced approach — earns in normal markets',
    },
    4: {
      point1: 'Virtuals monetize forecast skill without cycling',
      point2: 'Forecast errors hit P&L directly — confidence critical',
    },
    5: {
      point1: 'Bet that extreme events will arrive eventually',
      point2: 'May under-earn for weeks waiting for the right moment',
    },
    6: {
      point1: 'Maximum earning potential with disciplined limits',
      point2: 'Requires tight risk governance; bigger swings',
    },
  };
  return explainers[rung];
}

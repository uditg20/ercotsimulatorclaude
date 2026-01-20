import { useState, useEffect } from 'react';
import { ControlPanel } from './components/panels/ControlPanel';
import { DecisionDisplay } from './components/panels/DecisionDisplay';
import { RationalePanel } from './components/panels/RationalePanel';
import { ForecastChart } from './components/charts/ForecastChart';
import { ValueBars } from './components/charts/ValueBars';
import { ConstraintGauges } from './components/charts/ConstraintGauges';
import { PnLAttribution } from './components/charts/PnLAttribution';
import { ScenarioPresets } from './components/panels/ScenarioPresets';
import { BreakItControls } from './components/panels/BreakItControls';
import { DecisionEngine } from './engine/decisionEngine';
import { PriceGenerator } from './generators/priceGenerator';
import { ForecastGenerator } from './generators/forecastGenerator';
import {
  BatteryConfig,
  MarketConditions,
  ForecastConfig,
  RiskControls,
  MarketRegime,
  BreakItMode,
  Decision,
  StrategyValue,
  ForecastPoint,
  PnLAttribution as PnLType,
  ScenarioPreset,
} from './types';
import './App.css';

const DEFAULT_BATTERY: BatteryConfig = {
  soc: 50,
  powerMW: 100,
  durationHours: 4,
  chargeEfficiency: 0.9,
  dischargeEfficiency: 0.9,
  minSOC: 10,
  maxSOC: 90,
  dailyCycleBudget: 1.5,
  annualCycleBudget: 365,
  degradationSensitivity: 0.5,
  rampSpeed: 10,
};

const DEFAULT_MARKET: MarketConditions = {
  daSpread: 0.5,
  rtVolatility: 0.5,
  ancillaryPriceLevel: 0.5,
  scarcityLikelihood: 0.3,
};

const DEFAULT_FORECAST: ForecastConfig = {
  confidence: 'medium',
  bandWidth: 20,
  isFragile: false,
};

const DEFAULT_RISKS: RiskControls = {
  maxDailyCycles: 2,
  maxVirtualMWExposure: 200,
  enableLossLimit: false,
  protectScarcity: true,
  minSOCReservedForScarcity: 20,
};

const DEFAULT_BREAK_IT: BreakItMode = {
  ignoreConfidence: false,
  alwaysChaseSpread: false,
  neverHoldForScarcity: false,
};

function App() {
  const [battery, setBattery] = useState<BatteryConfig>(DEFAULT_BATTERY);
  const [market, setMarket] = useState<MarketConditions>(DEFAULT_MARKET);
  const [forecast, setForecast] = useState<ForecastConfig>(DEFAULT_FORECAST);
  const [risks, setRisks] = useState<RiskControls>(DEFAULT_RISKS);
  const [regime, setRegime] = useState<MarketRegime>('rtc-b');
  const [breakItMode, setBreakItMode] = useState<BreakItMode>(DEFAULT_BREAK_IT);

  const [decision, setDecision] = useState<Decision | null>(null);
  const [strategyValues, setStrategyValues] = useState<StrategyValue[]>([]);
  const [forecastPoints, setForecastPoints] = useState<ForecastPoint[]>([]);
  const [pnl, setPnl] = useState<PnLType>({
    energyPnL: 0,
    ancillaryPnL: 0,
    virtualPnL: 0,
    degradationCost: 0,
    forecastErrorImpact: 0,
    totalPnL: 0,
  });

  const decisionEngine = new DecisionEngine();
  const priceGenerator = new PriceGenerator();
  const forecastGenerator = new ForecastGenerator();

  useEffect(() => {
    runSimulation();
  }, [battery, market, forecast, risks, regime, breakItMode]);

  const runSimulation = () => {
    // Generate forecast
    const forecastData = forecastGenerator.getCurrentForecastSnapshot(market, forecast);
    setForecastPoints(forecastData);

    // Generate current prices
    const currentPrices = priceGenerator.generateCurrentPrices(market);

    // Run decision engine
    const result = decisionEngine.evaluateStrategies(
      battery,
      market,
      forecast,
      risks,
      currentPrices,
      forecastData,
      regime,
      breakItMode
    );

    setDecision(result.decision);
    setStrategyValues(result.strategyValues);

    // Calculate simplified P&L
    calculatePnL(result.decision);
  };

  const calculatePnL = (decision: Decision) => {
    let energyPnL = 0;
    let ancillaryPnL = 0;
    let virtualPnL = 0;
    let degradationCost = 0;

    if (decision.action === 'charge' || decision.action === 'discharge') {
      energyPnL = decision.riskAdjustedValue * 0.8;
      degradationCost = 50 * battery.degradationSensitivity;
    } else if (decision.action === 'ancillary') {
      ancillaryPnL = decision.riskAdjustedValue;
      degradationCost = 5 * battery.degradationSensitivity;
    } else if (decision.action === 'virtual') {
      virtualPnL = decision.riskAdjustedValue;
      degradationCost = 0;
    }

    // Forecast error impact (simulated)
    const forecastErrorImpact =
      forecast.confidence === 'high'
        ? Math.random() * 10 - 2
        : forecast.confidence === 'medium'
        ? Math.random() * 20 - 10
        : Math.random() * 40 - 20;

    const totalPnL = energyPnL + ancillaryPnL + virtualPnL - degradationCost + forecastErrorImpact;

    setPnl({
      energyPnL,
      ancillaryPnL,
      virtualPnL,
      degradationCost,
      forecastErrorImpact,
      totalPnL,
    });
  };

  const handleBatteryChange = (updates: Partial<BatteryConfig>) => {
    setBattery({ ...battery, ...updates });
  };

  const handleMarketChange = (updates: Partial<MarketConditions>) => {
    setMarket({ ...market, ...updates });
  };

  const handleForecastChange = (updates: Partial<ForecastConfig>) => {
    setForecast({ ...forecast, ...updates });
  };

  const handleRisksChange = (updates: Partial<RiskControls>) => {
    setRisks({ ...risks, ...updates });
  };

  const handleBreakItChange = (updates: Partial<BreakItMode>) => {
    setBreakItMode({ ...breakItMode, ...updates });
  };

  const handleScenarioSelect = (scenario: ScenarioPreset) => {
    setMarket(scenario.marketConditions);
    setForecast(scenario.forecastConfig);
    if (scenario.batteryOverrides) {
      setBattery({ ...battery, ...scenario.batteryOverrides });
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>ERCOT Merchant BESS Optimizer</h1>
        <p className="app-subtitle">
          Research-Grounded Executive Education Tool | Vendor-Neutral
        </p>
      </header>

      <div className="app-layout">
        <aside className="left-panel">
          <ControlPanel
            battery={battery}
            market={market}
            forecast={forecast}
            risks={risks}
            regime={regime}
            onBatteryChange={handleBatteryChange}
            onMarketChange={handleMarketChange}
            onForecastChange={handleForecastChange}
            onRisksChange={handleRisksChange}
            onRegimeChange={setRegime}
          />
        </aside>

        <main className="center-panel">
          {decision && <DecisionDisplay decision={decision} />}

          <div className="charts-section">
            <ForecastChart forecast={forecastPoints} showScarcityWindow={true} />
            <ValueBars strategies={strategyValues} />
            <ConstraintGauges
              battery={battery}
              risks={risks}
              virtualExposureMW={0}
              asCommitmentMW={decision?.action === 'ancillary' ? battery.powerMW * 0.5 : 0}
            />
          </div>
        </main>

        <aside className="right-panel">
          {decision && <RationalePanel decision={decision} />}
          <PnLAttribution pnl={pnl} />
        </aside>
      </div>

      <div className="bottom-section">
        <ScenarioPresets onSelectScenario={handleScenarioSelect} />
        <BreakItControls breakItMode={breakItMode} onChange={handleBreakItChange} />
      </div>
    </div>
  );
}

export default App;

import { useState, useEffect, useCallback, useMemo } from 'react';
import { ControlPanel } from './components/panels/ControlPanel';
import { DecisionDisplay } from './components/panels/DecisionDisplay';
import { RationalePanel } from './components/panels/RationalePanel';
import { ForecastChart } from './components/charts/ForecastChart';
import { ValueBars } from './components/charts/ValueBars';
import { ConstraintGauges } from './components/charts/ConstraintGauges';
import { PnLAttribution } from './components/charts/PnLAttribution';
import { BreakItControls } from './components/panels/BreakItControls';
import { RiskLadder } from './components/panels/RiskLadder';
import { RiskProfileSelector } from './components/panels/RiskProfileSelector';
import { RiskProfileCard } from './components/panels/RiskProfileCard';
import { RiskReturnVisual } from './components/charts/RiskReturnVisual';
import { ProfileComparison } from './components/panels/ProfileComparison';
import { HistoricalDataStatus } from './components/panels/HistoricalDataStatus';
import { PlaybackControls } from './components/panels/PlaybackControls';
import ScenarioBar from './components/panels/ScenarioBar';
import { ExtendedDecisionEngine } from './engine/extendedDecisionEngine';
import { PriceGenerator } from './generators/priceGenerator';
import { ForecastGenerator } from './generators/forecastGenerator';
import { loadHistoricalData, historicalToPricePoint } from './utils/historicalDataLoader';
import { RISK_LADDER } from './utils/riskLadder';
import { applyProfileToRiskControls } from './utils/riskProfiles';
import { SCENARIO_PRESETS, getAllScenarioIds } from './utils/scenarioPresets';
import { findScenarioWindows, ScenarioWindow } from './utils/scenarioWindowFinder';
import {
  BatteryConfig,
  MarketConditions,
  ForecastConfig,
  RiskControls,
  MarketRegime,
  BreakItMode,
  DecisionExtended,
  StrategyValue,
  ForecastPoint,
  PnLAttribution as PnLType,
  ScenarioPresetExtended,
  RiskProfileType,
  RiskLadderRung,
  HistoricalDataState,
  PlaybackState,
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

const DEFAULT_PLAYBACK: PlaybackState = {
  isPlaying: false,
  currentIndex: 0,
  speed: 1,
  startIndex: 0,
  endIndex: 24,
};

function App() {
  // Core state
  const [battery, setBattery] = useState<BatteryConfig>(DEFAULT_BATTERY);
  const [market, setMarket] = useState<MarketConditions>(DEFAULT_MARKET);
  const [forecast, setForecast] = useState<ForecastConfig>(DEFAULT_FORECAST);
  const [risks, setRisks] = useState<RiskControls>(DEFAULT_RISKS);
  const [regime, setRegime] = useState<MarketRegime>('rtc-b');
  const [breakItMode, setBreakItMode] = useState<BreakItMode>(DEFAULT_BREAK_IT);

  // Risk ladder and profile state
  const [riskProfile, setRiskProfile] = useState<RiskProfileType>('balanced');
  const [riskRung, setRiskRung] = useState<RiskLadderRung>(3);

  // Historical data state
  const [historicalData, setHistoricalData] = useState<HistoricalDataState>({
    isLoaded: false,
    isLoading: true,
    error: null,
    fileName: null,
    dataPoints: [],
    dateRange: { start: null, end: null },
    availableSeries: [],
  });
  const [playback, setPlayback] = useState<PlaybackState>(DEFAULT_PLAYBACK);
  const [useHistoricalMode, setUseHistoricalMode] = useState(false);

  // Scenario state
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);
  const [scenarioWindows, setScenarioWindows] = useState<Map<string, ScenarioWindow>>(new Map());

  // UI state
  const [showComparison, setShowComparison] = useState(false);
  const [showRiskVisual, setShowRiskVisual] = useState(false);

  // Decision state
  const [decision, setDecision] = useState<DecisionExtended | null>(null);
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

  const decisionEngine = new ExtendedDecisionEngine();
  const priceGenerator = new PriceGenerator();
  const forecastGenerator = new ForecastGenerator();

  // Load historical data on mount
  useEffect(() => {
    loadHistoricalData().then((data) => {
      setHistoricalData(data);
      if (data.isLoaded && data.dataPoints.length > 0) {
        setPlayback((prev) => ({
          ...prev,
          endIndex: Math.min(24, data.dataPoints.length - 1),
        }));

        // Compute scenario windows from historical data
        const scenarioIds = getAllScenarioIds();
        const windows = findScenarioWindows(data.dataPoints, scenarioIds);
        setScenarioWindows(windows);
      }
    });
  }, []);

  // Memoized scenarios with windows attached
  const scenariosWithWindows = useMemo(() => {
    return SCENARIO_PRESETS.map(scenario => {
      const window = scenarioWindows.get(scenario.id);
      if (window) {
        return {
          ...scenario,
          historicalWindow: {
            dateLabel: window.dateLabel,
            dateRange: window.dateRange,
            matchQuality: window.matchQuality,
            matchReason: window.matchReason,
            startIndex: window.startIndex,
            endIndex: window.endIndex,
          },
        };
      }
      return scenario;
    });
  }, [scenarioWindows]);

  const runSimulation = useCallback(() => {
    // Apply risk profile to risk controls
    const adjustedRisks = applyProfileToRiskControls(riskProfile, risks);

    // Apply ladder settings
    const rungConfig = RISK_LADDER[riskRung];
    const adjustedBattery = {
      ...battery,
      degradationSensitivity: battery.degradationSensitivity * (2 - rungConfig.settings.cycleAggressiveness),
    };

    let currentPrices;
    let forecastData: ForecastPoint[];

    if (useHistoricalMode && historicalData.isLoaded && historicalData.dataPoints.length > 0) {
      // Use historical data
      const currentPoint = historicalData.dataPoints[playback.currentIndex];
      if (currentPoint) {
        currentPrices = historicalToPricePoint(currentPoint, true);

        // Generate forecast from surrounding historical data
        const futurePoints = historicalData.dataPoints.slice(
          playback.currentIndex,
          Math.min(playback.currentIndex + 24, historicalData.dataPoints.length)
        );

        forecastData = futurePoints.map((point, i) => {
          const converted = historicalToPricePoint(point, true);
          const uncertainty = forecast.bandWidth * (i + 1) * 0.02;
          return {
            timestamp: point.timestamp,
            daPriceMean: converted.daPrice,
            daPriceUpper: converted.daPrice * (1 + uncertainty / 100),
            daPriceLower: converted.daPrice * (1 - uncertainty / 100),
            rtPriceMean: converted.rtPrice,
            rtPriceUpper: converted.rtPrice * (1 + uncertainty * 1.3 / 100),
            rtPriceLower: converted.rtPrice * (1 - uncertainty * 1.3 / 100),
            scarcityProbability: converted.rtPrice > 100 ? 0.6 : converted.rtPrice > 50 ? 0.3 : 0.1,
          };
        });
      } else {
        // Fallback to synthetic
        currentPrices = priceGenerator.generateCurrentPrices(market);
        forecastData = forecastGenerator.getCurrentForecastSnapshot(market, forecast);
      }
    } else {
      // Use synthetic data
      currentPrices = priceGenerator.generateCurrentPrices(market);
      forecastData = forecastGenerator.getCurrentForecastSnapshot(market, forecast);
    }

    setForecastPoints(forecastData);

    // Run decision engine
    const result = decisionEngine.evaluateStrategies(
      adjustedBattery,
      market,
      forecast,
      adjustedRisks,
      currentPrices,
      forecastData,
      regime,
      riskProfile,
      riskRung,
      breakItMode
    );

    setDecision(result.decision);
    setStrategyValues(result.strategyValues);

    // Calculate P&L
    calculatePnL(result.decision);
  }, [battery, market, forecast, risks, regime, breakItMode, riskProfile, riskRung, playback.currentIndex, useHistoricalMode, historicalData]);

  // Run simulation when inputs change
  useEffect(() => {
    runSimulation();
  }, [runSimulation]);

  // Playback interval
  useEffect(() => {
    if (!playback.isPlaying || !historicalData.isLoaded) return;

    const interval = setInterval(() => {
      setPlayback((prev) => {
        if (prev.currentIndex >= prev.endIndex) {
          return { ...prev, isPlaying: false };
        }
        return { ...prev, currentIndex: prev.currentIndex + 1 };
      });
    }, 1000 / playback.speed);

    return () => clearInterval(interval);
  }, [playback.isPlaying, playback.speed, historicalData.isLoaded]);

  const calculatePnL = (decision: DecisionExtended) => {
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

  const handleScenarioSelect = (scenario: ScenarioPresetExtended) => {
    // Apply scenario settings
    setMarket(scenario.marketConditions);
    setForecast(scenario.forecastConfig);
    if (scenario.batteryOverrides) {
      setBattery({ ...battery, ...scenario.batteryOverrides });
    }
    // Apply recommended risk posture
    setRiskProfile(scenario.recommendedProfile);
    setRiskRung(scenario.recommendedRung);

    // Mark scenario as active
    setActiveScenarioId(scenario.id);

    // Jump to historical window if available
    const window = scenarioWindows.get(scenario.id);
    if (window && historicalData.isLoaded) {
      setUseHistoricalMode(true);
      setPlayback((prev) => ({
        ...prev,
        startIndex: window.startIndex,
        endIndex: window.endIndex,
        currentIndex: window.startIndex,
        isPlaying: false,
      }));
    }
  };

  const handleReset = () => {
    // Reset all state to defaults
    setBattery(DEFAULT_BATTERY);
    setMarket(DEFAULT_MARKET);
    setForecast(DEFAULT_FORECAST);
    setRisks(DEFAULT_RISKS);
    setBreakItMode(DEFAULT_BREAK_IT);
    setRiskProfile('balanced');
    setRiskRung(3);
    setActiveScenarioId(null);

    // Reset playback to beginning
    if (historicalData.isLoaded && historicalData.dataPoints.length > 0) {
      setPlayback({
        ...DEFAULT_PLAYBACK,
        endIndex: Math.min(24, historicalData.dataPoints.length - 1),
      });
    } else {
      setPlayback(DEFAULT_PLAYBACK);
    }
    setUseHistoricalMode(false);
  };

  const handleRungChange = (rung: RiskLadderRung) => {
    setRiskRung(rung);
  };

  const handleProfileChange = (profile: RiskProfileType) => {
    setRiskProfile(profile);
  };

  const handlePlayPause = () => {
    setPlayback((prev) => ({ ...prev, isPlaying: !prev.isPlaying }));
  };

  const handleStop = () => {
    setPlayback((prev) => ({
      ...prev,
      isPlaying: false,
      currentIndex: prev.startIndex,
    }));
  };

  const handleSeek = (index: number) => {
    setPlayback((prev) => ({ ...prev, currentIndex: index }));
  };

  const handleSpeedChange = (speed: number) => {
    setPlayback((prev) => ({ ...prev, speed }));
  };

  const handleRangeChange = (start: number, end: number) => {
    setPlayback((prev) => ({ ...prev, startIndex: start, endIndex: end, currentIndex: start }));
  };

  const retryHistoricalLoad = () => {
    setHistoricalData((prev) => ({ ...prev, isLoading: true, error: null }));
    loadHistoricalData().then((data) => {
      setHistoricalData(data);
      if (data.isLoaded && data.dataPoints.length > 0) {
        const scenarioIds = getAllScenarioIds();
        const windows = findScenarioWindows(data.dataPoints, scenarioIds);
        setScenarioWindows(windows);
      }
    });
  };

  return (
    <div className="app">
      {/* Scenario Bar at Top */}
      <ScenarioBar
        scenarios={scenariosWithWindows}
        scenarioWindows={scenarioWindows}
        activeScenarioId={activeScenarioId}
        onSelectScenario={handleScenarioSelect}
        onReset={handleReset}
      />

      <header className="app-header">
        <div className="header-main">
          <h1>ERCOT Merchant BESS Optimizer</h1>
          <p className="app-subtitle">
            Research-Grounded Executive Education Tool | Vendor-Neutral
          </p>
        </div>
        <div className="header-status">
          <HistoricalDataStatus dataState={historicalData} onRetry={retryHistoricalLoad} />
          <div className="mode-toggle">
            <label className="mode-label">
              <input
                type="checkbox"
                checked={useHistoricalMode}
                onChange={(e) => setUseHistoricalMode(e.target.checked)}
                disabled={!historicalData.isLoaded}
              />
              <span>Historical Mode</span>
            </label>
          </div>
        </div>
      </header>

      <div className="risk-selector-bar">
        <RiskProfileSelector
          currentProfile={riskProfile}
          onProfileChange={handleProfileChange}
        />
        <div className="regime-toggle">
          <span className="regime-label">Market Regime:</span>
          <button
            className={`regime-btn ${regime === 'pre-rtc-b' ? 'active' : ''}`}
            onClick={() => setRegime('pre-rtc-b')}
          >
            Pre-RTC+B
          </button>
          <button
            className={`regime-btn ${regime === 'rtc-b' ? 'active' : ''}`}
            onClick={() => setRegime('rtc-b')}
          >
            RTC+B
          </button>
        </div>
      </div>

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
          {useHistoricalMode && historicalData.isLoaded && (
            <PlaybackControls
              playbackState={playback}
              dataState={historicalData}
              onPlayPause={handlePlayPause}
              onStop={handleStop}
              onSeek={handleSeek}
              onSpeedChange={handleSpeedChange}
              onRangeChange={handleRangeChange}
            />
          )}

          {decision && (
            <div className="decision-with-badge">
              <div className="profile-rung-badge">
                <span className="badge-profile">{riskProfile}</span>
                <span className="badge-divider">•</span>
                <span className="badge-rung">Rung {riskRung}</span>
              </div>
              <DecisionDisplay decision={decision} />
            </div>
          )}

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
          <RiskProfileCard profile={riskProfile} rung={riskRung} />
          {decision && <RationalePanel decision={decision} />}
          <PnLAttribution pnl={pnl} />
        </aside>
      </div>

      <div className="risk-ladder-section">
        <RiskLadder currentRung={riskRung} onRungChange={handleRungChange} />

        <div className="risk-visual-toggle">
          <button
            className="visual-toggle-btn"
            onClick={() => setShowRiskVisual(!showRiskVisual)}
          >
            {showRiskVisual ? 'Hide' : 'Show'} Risk↔Return Visual
          </button>
          <button
            className="compare-btn"
            onClick={() => setShowComparison(true)}
            disabled={!historicalData.isLoaded}
          >
            Compare Profiles
          </button>
        </div>

        {showRiskVisual && <RiskReturnVisual currentRung={riskRung} />}
      </div>

      <div className="bottom-section">
        <BreakItControls breakItMode={breakItMode} onChange={handleBreakItChange} />
      </div>

      {showComparison && (
        <ProfileComparison
          historicalData={historicalData.dataPoints}
          onClose={() => setShowComparison(false)}
        />
      )}
    </div>
  );
}

export default App;

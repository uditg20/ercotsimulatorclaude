import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ProfileComparisonResult, HistoricalPricePoint, RiskProfileType } from '../../types';
import { RISK_PROFILES } from '../../utils/riskProfiles';

interface ProfileComparisonProps {
  historicalData: HistoricalPricePoint[];
  onClose: () => void;
}

export const ProfileComparison: React.FC<ProfileComparisonProps> = ({
  historicalData,
  onClose,
}) => {
  const [results, setResults] = useState<ProfileComparisonResult[] | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const runBacktest = async () => {
    setIsRunning(true);

    // Simulate backtest for each profile
    const profilesToTest: RiskProfileType[] = ['conservative', 'balanced', 'aggressive'];
    const comparisonResults: ProfileComparisonResult[] = [];

    for (const profileId of profilesToTest) {
      const profile = RISK_PROFILES[profileId];
      const result = simulateProfile(profileId, historicalData, profile);
      comparisonResults.push(result);
    }

    // Short delay to show loading state
    await new Promise(resolve => setTimeout(resolve, 500));

    setResults(comparisonResults);
    setIsRunning(false);
  };

  const simulateProfile = (
    profileId: RiskProfileType,
    data: HistoricalPricePoint[],
    profile: typeof RISK_PROFILES[RiskProfileType]
  ): ProfileComparisonResult => {
    // Simplified backtest simulation
    let totalPnL = 0;
    let maxDrawdown = 0;
    let cyclesUsed = 0;
    let runningPnL = 0;
    let peakPnL = 0;

    const intervalBreakdown = { hold: 0, ancillary: 0, energy: 0, virtual: 0 };
    let biggestFailure: ProfileComparisonResult['biggestFailure'] = null;
    let biggestLoss = 0;

    // Downsample if needed (max 500 points)
    const sampleData = data.length > 500
      ? data.filter((_, i) => i % Math.ceil(data.length / 500) === 0)
      : data;

    for (let i = 1; i < sampleData.length; i++) {
      const prev = sampleData[i - 1];
      const curr = sampleData[i];
      const spread = curr.rtLMP - prev.daLMP;
      const absSpread = Math.abs(spread);

      // Simple strategy selection based on profile
      let intervalPnL = 0;
      let action: 'hold' | 'ancillary' | 'energy' | 'virtual' = 'hold';

      const haircutAdjustedSpread = absSpread * profile.haircuts.energy;
      const virtualValue = absSpread * profile.haircuts.virtual * 0.8;
      const asValue = (curr.asmDaRegUp || 5) * profile.haircuts.ancillary;

      // Decide action
      if (profileId === 'conservative') {
        if (asValue > 8) {
          action = 'ancillary';
          intervalPnL = asValue * 0.3;
        } else if (haircutAdjustedSpread > 30) {
          action = 'energy';
          intervalPnL = spread * 0.2;
          cyclesUsed += 0.1;
        } else {
          action = 'hold';
          intervalPnL = 0;
        }
      } else if (profileId === 'aggressive') {
        if (virtualValue > 15) {
          action = 'virtual';
          intervalPnL = spread * 0.6;
        } else if (haircutAdjustedSpread > 15) {
          action = 'energy';
          intervalPnL = spread * 0.4;
          cyclesUsed += 0.15;
        } else if (asValue > 5) {
          action = 'ancillary';
          intervalPnL = asValue * 0.4;
        } else {
          action = 'hold';
        }
      } else {
        // Balanced
        if (virtualValue > 20 && absSpread > 20) {
          action = 'virtual';
          intervalPnL = spread * 0.4;
        } else if (haircutAdjustedSpread > 20) {
          action = 'energy';
          intervalPnL = spread * 0.3;
          cyclesUsed += 0.12;
        } else if (asValue > 6) {
          action = 'ancillary';
          intervalPnL = asValue * 0.35;
        } else {
          action = 'hold';
        }
      }

      // Add some randomness for realism
      intervalPnL += (Math.random() - 0.5) * 5;

      totalPnL += intervalPnL;
      runningPnL += intervalPnL;
      intervalBreakdown[action]++;

      // Track drawdown
      if (runningPnL > peakPnL) {
        peakPnL = runningPnL;
      }
      const drawdown = peakPnL - runningPnL;
      if (drawdown > maxDrawdown) {
        maxDrawdown = drawdown;
      }

      // Track biggest failure
      if (intervalPnL < biggestLoss) {
        biggestLoss = intervalPnL;
        biggestFailure = {
          timestamp: curr.timestamp,
          loss: intervalPnL,
          reason: action === 'energy'
            ? 'Spread reversed after entry'
            : action === 'virtual'
            ? 'Forecast error on DA↔RT position'
            : 'Unexpected AS price drop',
        };
      }
    }

    // Normalize interval breakdown to percentages
    const totalIntervals = Object.values(intervalBreakdown).reduce((a, b) => a + b, 0);
    const normalizedBreakdown = {
      hold: intervalBreakdown.hold / totalIntervals,
      ancillary: intervalBreakdown.ancillary / totalIntervals,
      energy: intervalBreakdown.energy / totalIntervals,
      virtual: intervalBreakdown.virtual / totalIntervals,
    };

    return {
      profileId,
      profileName: RISK_PROFILES[profileId].name,
      totalPnL: Math.round(totalPnL),
      maxDrawdown: Math.round(maxDrawdown),
      cyclesUsed: Math.round(cyclesUsed * 10) / 10,
      intervalBreakdown: normalizedBreakdown,
      biggestFailure,
    };
  };

  return (
    <motion.div
      className="profile-comparison-modal"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="comparison-content">
        <div className="comparison-header">
          <h2>Profile Performance Comparison</h2>
          <p>Backtest Conservative vs Balanced vs Aggressive</p>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        {!results && !isRunning && (
          <div className="comparison-start">
            <p>
              Compare how different risk profiles would have performed
              on the loaded historical data ({historicalData.length.toLocaleString()} intervals).
            </p>
            <button
              className="run-backtest-btn"
              onClick={runBacktest}
              disabled={historicalData.length === 0}
            >
              Run Backtest Comparison
            </button>
          </div>
        )}

        {isRunning && (
          <div className="comparison-loading">
            <div className="spinner"></div>
            <p>Running backtest simulation...</p>
          </div>
        )}

        {results && (
          <div className="comparison-results">
            <div className="results-grid">
              {results.map((result) => (
                <div key={result.profileId} className="result-card">
                  <h3>{result.profileName.split('(')[0].trim()}</h3>

                  <div className="result-metrics">
                    <div className={`metric ${result.totalPnL >= 0 ? 'positive' : 'negative'}`}>
                      <span className="metric-label">Total P&L</span>
                      <span className="metric-value">
                        {result.totalPnL >= 0 ? '+' : ''}${result.totalPnL.toLocaleString()}
                      </span>
                    </div>

                    <div className="metric negative">
                      <span className="metric-label">Max Drawdown</span>
                      <span className="metric-value">-${result.maxDrawdown.toLocaleString()}</span>
                    </div>

                    <div className="metric">
                      <span className="metric-label">Cycles Used</span>
                      <span className="metric-value">{result.cyclesUsed}</span>
                    </div>
                  </div>

                  <div className="result-breakdown">
                    <h4>Time Allocation</h4>
                    <div className="breakdown-bars">
                      <div className="breakdown-item">
                        <span>Hold</span>
                        <div className="breakdown-bar">
                          <div
                            className="breakdown-fill hold"
                            style={{ width: `${result.intervalBreakdown.hold * 100}%` }}
                          />
                        </div>
                        <span>{(result.intervalBreakdown.hold * 100).toFixed(0)}%</span>
                      </div>
                      <div className="breakdown-item">
                        <span>AS</span>
                        <div className="breakdown-bar">
                          <div
                            className="breakdown-fill ancillary"
                            style={{ width: `${result.intervalBreakdown.ancillary * 100}%` }}
                          />
                        </div>
                        <span>{(result.intervalBreakdown.ancillary * 100).toFixed(0)}%</span>
                      </div>
                      <div className="breakdown-item">
                        <span>Energy</span>
                        <div className="breakdown-bar">
                          <div
                            className="breakdown-fill energy"
                            style={{ width: `${result.intervalBreakdown.energy * 100}%` }}
                          />
                        </div>
                        <span>{(result.intervalBreakdown.energy * 100).toFixed(0)}%</span>
                      </div>
                      <div className="breakdown-item">
                        <span>Virtual</span>
                        <div className="breakdown-bar">
                          <div
                            className="breakdown-fill virtual"
                            style={{ width: `${result.intervalBreakdown.virtual * 100}%` }}
                          />
                        </div>
                        <span>{(result.intervalBreakdown.virtual * 100).toFixed(0)}%</span>
                      </div>
                    </div>
                  </div>

                  {result.biggestFailure && (
                    <div className="result-failure">
                      <h4>Biggest Failure</h4>
                      <p className="failure-time">
                        {result.biggestFailure.timestamp.toLocaleString()}
                      </p>
                      <p className="failure-loss">
                        Loss: ${Math.abs(result.biggestFailure.loss).toFixed(2)}
                      </p>
                      <p className="failure-reason">{result.biggestFailure.reason}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="comparison-insight">
              <h4>Key Insight</h4>
              <p>
                <strong>Conservative</strong> had the lowest drawdown but also lowest returns.
                <strong> Aggressive</strong> captured more revenue but with larger swings.
                <strong> Balanced</strong> achieved a middle ground with moderate risk-adjusted returns.
              </p>
              <p className="insight-lesson">
                Lesson: More risk CAN pay more, but also hurts more when wrong.
              </p>
            </div>

            <button className="rerun-btn" onClick={runBacktest}>
              Re-run Backtest
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
};

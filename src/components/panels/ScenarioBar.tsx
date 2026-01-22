import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ScenarioPresetExtended } from '../../types';
import { ScenarioWindow } from '../../utils/scenarioWindowFinder';

interface ScenarioBarProps {
  scenarios: ScenarioPresetExtended[];
  scenarioWindows: Map<string, ScenarioWindow>;
  activeScenarioId: string | null;
  onSelectScenario: (scenario: ScenarioPresetExtended) => void;
  onReset: () => void;
}

const ScenarioBar: React.FC<ScenarioBarProps> = ({
  scenarios,
  scenarioWindows,
  activeScenarioId,
  onSelectScenario,
  onReset,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const getActionIcon = (action: string): string => {
    switch (action) {
      case 'charge': return '⚡';
      case 'discharge': return '🔋';
      case 'hold': return '⏸️';
      case 'ancillary': return '⚙️';
      case 'virtual': return '📊';
      default: return '•';
    }
  };

  const getMatchQualityColor = (quality: string): string => {
    switch (quality) {
      case 'exact': return '#22c55e';
      case 'good': return '#eab308';
      case 'closest': return '#ef4444';
      default: return '#6b7280';
    }
  };

  const handleScenarioClick = (scenario: ScenarioPresetExtended) => {
    if (expandedId === scenario.id) {
      // Clicking expanded scenario selects it
      onSelectScenario(scenario);
      setExpandedId(null);
    } else {
      // First click expands
      setExpandedId(scenario.id);
    }
  };

  const handleApply = (e: React.MouseEvent, scenario: ScenarioPresetExtended) => {
    e.stopPropagation();
    onSelectScenario(scenario);
    setExpandedId(null);
  };

  return (
    <div className="scenario-bar">
      <div className="scenario-bar-header">
        <h2>Select a Scenario</h2>
        <button className="reset-button" onClick={onReset}>
          Reset to Defaults
        </button>
      </div>

      <div className="scenario-cards-container">
        {scenarios.map((scenario) => {
          const window = scenarioWindows.get(scenario.id);
          const isExpanded = expandedId === scenario.id;
          const isActive = activeScenarioId === scenario.id;

          return (
            <motion.div
              key={scenario.id}
              className={`scenario-card ${isExpanded ? 'expanded' : ''} ${isActive ? 'active' : ''}`}
              onClick={() => handleScenarioClick(scenario)}
              layout
              initial={false}
              animate={{
                width: isExpanded ? 340 : 160,
                height: isExpanded ? 'auto' : 100,
              }}
              transition={{ duration: 0.2 }}
            >
              <div className="scenario-card-header">
                <span className="scenario-icon">{getActionIcon(scenario.expectedAction)}</span>
                <span className="scenario-name">{scenario.name}</span>
              </div>

              {window && (
                <div className="scenario-date-badge">
                  <span
                    className="match-quality-dot"
                    style={{ backgroundColor: getMatchQualityColor(window.matchQuality) }}
                  />
                  <span className="date-label">{window.dateLabel}</span>
                </div>
              )}

              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    className="scenario-expanded-content"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.15 }}
                  >
                    {/* SELECTIONS */}
                    <div className="scenario-section">
                      <div className="section-header">SELECTIONS</div>
                      <ul className="section-list">
                        <li><span className="label">DA Spread:</span> {scenario.content.selections.daSpread}</li>
                        <li><span className="label">RT Vol:</span> {scenario.content.selections.rtVolatility}</li>
                        <li><span className="label">AS Prices:</span> {scenario.content.selections.ancillaryPrices}</li>
                        <li><span className="label">Scarcity:</span> {scenario.content.selections.scarcityRisk}</li>
                        <li><span className="label">Confidence:</span> {scenario.content.selections.confidence}</li>
                        {scenario.content.selections.cycleBudget && (
                          <li><span className="label">Cycles:</span> {scenario.content.selections.cycleBudget}</li>
                        )}
                      </ul>
                    </div>

                    {/* ACTIONS */}
                    <div className="scenario-section">
                      <div className="section-header">ACTIONS</div>
                      <div className="action-primary">{scenario.content.actions.primaryAction}</div>
                      <div className="action-posture">{scenario.content.actions.posture}</div>
                      <div className="action-reason">{scenario.content.actions.keyReason}</div>
                    </div>

                    {/* RESULTS */}
                    <div className="scenario-section">
                      <div className="section-header">RESULTS</div>
                      <div className="result-outcome">{scenario.content.results.expectedOutcome}</div>
                      <div className="result-risk">{scenario.content.results.riskNote}</div>
                    </div>

                    {/* Match info */}
                    {window && (
                      <div className="scenario-match-info">
                        <div className="match-range">{window.dateRange}</div>
                        <div className="match-reason">{window.matchReason}</div>
                      </div>
                    )}

                    <button
                      className="apply-scenario-btn"
                      onClick={(e) => handleApply(e, scenario)}
                    >
                      Apply Scenario
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default ScenarioBar;

import React from 'react';
import { motion } from 'framer-motion';
import { SCENARIO_PRESETS } from '../../utils/scenarioPresets';
import { ScenarioPresetExtended } from '../../types';

interface ScenarioPresetsProps {
  onSelectScenario: (scenario: ScenarioPresetExtended) => void;
}

export const ScenarioPresets: React.FC<ScenarioPresetsProps> = ({ onSelectScenario }) => {
  const getActionIcon = (action: string) => {
    switch (action) {
      case 'charge':
        return '🔋';
      case 'discharge':
        return '⚡';
      case 'ancillary':
        return '🛡️';
      case 'virtual':
        return '📈';
      case 'hold':
        return '⏸';
      default:
        return '•';
    }
  };

  return (
    <div className="scenario-presets">
      <h3>Scenario Playbooks</h3>
      <p className="scenario-subtitle">
        Click to load ERCOT-specific market scenarios
      </p>

      <div className="scenarios-grid">
        {SCENARIO_PRESETS.map((scenario, index) => (
          <motion.button
            key={scenario.id}
            className="scenario-card"
            onClick={() => onSelectScenario(scenario)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <div className="scenario-header">
              <span className="scenario-icon">
                {getActionIcon(scenario.expectedAction)}
              </span>
              <h4>{scenario.name}</h4>
            </div>

            <p className="scenario-description">{scenario.description}</p>

            <div className="scenario-expected">
              <span className="label">Expected:</span>
              <span className="action">{scenario.expectedAction.toUpperCase()}</span>
            </div>

            <div className="scenario-rationale">
              <p>{scenario.rationale}</p>
            </div>

            <div className="scenario-risk-posture">
              <span className="posture-label">Recommended:</span>
              <div className="posture-value">
                <span className="posture-profile">{scenario.recommendedProfile}</span>
                <span className="posture-rung">Rung {scenario.recommendedRung}</span>
              </div>
            </div>
          </motion.button>
        ))}
      </div>
    </div>
  );
};

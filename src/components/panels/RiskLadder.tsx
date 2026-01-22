import React from 'react';
import { motion } from 'framer-motion';
import { RiskLadderRung } from '../../types';
import { RISK_LADDER, getRungExplainer } from '../../utils/riskLadder';

interface RiskLadderProps {
  currentRung: RiskLadderRung;
  onRungChange: (rung: RiskLadderRung) => void;
}

export const RiskLadder: React.FC<RiskLadderProps> = ({
  currentRung,
  onRungChange,
}) => {
  const rungs: RiskLadderRung[] = [6, 5, 4, 3, 2, 1];

  const getHeatDisplay = (heatLevel: number) => {
    return '🔥'.repeat(heatLevel);
  };

  const getModuleIcons = (modules: string[]) => {
    const icons: Record<string, string> = {
      energy: '⚡',
      ancillary: '🛡️',
      virtual: '📈',
      hold: '⏸',
    };
    return modules.map(m => icons[m] || '').join(' ');
  };

  return (
    <div className="risk-ladder">
      <div className="risk-ladder-header">
        <h3>Risk Ladder</h3>
        <p className="risk-ladder-subtitle">How Merchant Batteries Earn More</p>
      </div>

      <div className="ladder-rungs">
        {rungs.map((rungNum) => {
          const config = RISK_LADDER[rungNum];
          const explainer = getRungExplainer(rungNum);
          const isSelected = currentRung === rungNum;

          return (
            <motion.div
              key={rungNum}
              className={`ladder-rung ${isSelected ? 'selected' : ''}`}
              onClick={() => onRungChange(rungNum)}
              whileHover={{ scale: 1.02, x: 4 }}
              whileTap={{ scale: 0.98 }}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: (6 - rungNum) * 0.05 }}
            >
              <div className="rung-header">
                <div className="rung-number">{rungNum}</div>
                <div className="rung-title">
                  <h4>{config.name}</h4>
                  <span className="rung-heat">{getHeatDisplay(config.heatLevel)}</span>
                </div>
              </div>

              <p className="rung-description">{config.description}</p>

              <div className="rung-details">
                <div className="rung-detail">
                  <span className="detail-label">Selling:</span>
                  <span className="detail-value">{config.optionalitySold}</span>
                </div>
                <div className="rung-detail">
                  <span className="detail-label">Risk:</span>
                  <span className="detail-value risk">{config.risk}</span>
                </div>
                <div className="rung-detail">
                  <span className="detail-label">Revenue:</span>
                  <span className="detail-value revenue">{config.revenueLever}</span>
                </div>
              </div>

              <div className="rung-footer">
                <div className="rung-modules">
                  <span className="modules-label">Active:</span>
                  <span className="modules-icons">{getModuleIcons(config.activeModules)}</span>
                </div>
                <div className="rung-drawdown">
                  <span className="drawdown-label">Drawdown:</span>
                  <div className="drawdown-bar">
                    <motion.div
                      className="drawdown-fill"
                      initial={{ width: 0 }}
                      animate={{ width: `${config.expectedDrawdown * 100}%` }}
                    />
                  </div>
                </div>
              </div>

              {isSelected && (
                <div className="rung-tooltip">
                  <div className="tooltip-point">• {explainer.point1}</div>
                  <div className="tooltip-point">• {explainer.point2}</div>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      <div className="ladder-legend">
        <div className="legend-item">
          <span className="legend-icon">⚡</span> Energy
        </div>
        <div className="legend-item">
          <span className="legend-icon">🛡️</span> Ancillary
        </div>
        <div className="legend-item">
          <span className="legend-icon">📈</span> DA↔RT Financial
        </div>
        <div className="legend-item">
          <span className="legend-icon">⏸</span> Hold
        </div>
      </div>
    </div>
  );
};

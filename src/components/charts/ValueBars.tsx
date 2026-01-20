import React from 'react';
import { motion } from 'framer-motion';
import { StrategyValue } from '../../types';

interface ValueBarsProps {
  strategies: StrategyValue[];
}

export const ValueBars: React.FC<ValueBarsProps> = ({ strategies }) => {
  const maxValue = Math.max(...strategies.map((s) => s.riskAdjustedValue), 1);

  const getBarColor = (index: number) => {
    const colors = ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6'];
    return colors[index % colors.length];
  };

  return (
    <div className="value-bars">
      <h3>Competing Value Bars</h3>
      <p className="value-bars-subtitle">Risk-Adjusted Expected Value ($/interval)</p>

      <div className="bars-container">
        {strategies.map((strategy, index) => {
          const percentage = (strategy.riskAdjustedValue / maxValue) * 100;
          const isWinner = index === 0;

          return (
            <div key={strategy.strategy} className="bar-item">
              <div className="bar-header">
                <span className={`bar-label ${isWinner ? 'winner' : ''}`}>
                  {isWinner && '⭐ '}
                  {strategy.strategy}
                </span>
                <span className="bar-value">
                  ${strategy.riskAdjustedValue.toFixed(2)}
                </span>
              </div>

              <div className="bar-track">
                <motion.div
                  className="bar-fill"
                  style={{ backgroundColor: getBarColor(index) }}
                  initial={{ width: 0 }}
                  animate={{ width: `${percentage}%` }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                />
              </div>

              {strategy.constraints.length > 0 && (
                <div className="bar-constraints">
                  {strategy.constraints.slice(0, 2).map((constraint, i) => (
                    <span key={i} className="constraint-tag">
                      {constraint}
                    </span>
                  ))}
                </div>
              )}

              <div className="bar-details">
                <span className="raw-value">Raw: ${strategy.rawValue.toFixed(2)}</span>
                {strategy.rawValue > 0 && (
                  <span className="haircut">
                    Haircut: {((1 - strategy.riskAdjustedValue / strategy.rawValue) * 100).toFixed(0)}%
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="value-bars-legend">
        <p>
          The optimizer selects the strategy with the highest risk-adjusted value
          after accounting for confidence, constraints, and degradation.
        </p>
      </div>
    </div>
  );
};

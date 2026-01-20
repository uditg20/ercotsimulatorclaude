import React from 'react';
import { motion } from 'framer-motion';
import { PnLAttribution as PnLType } from '../../types';

interface PnLAttributionProps {
  pnl: PnLType;
}

export const PnLAttribution: React.FC<PnLAttributionProps> = ({ pnl }) => {
  const items = [
    { label: 'Energy P&L', value: pnl.energyPnL, color: '#3b82f6' },
    { label: 'Ancillary P&L', value: pnl.ancillaryPnL, color: '#f59e0b' },
    { label: 'Virtual P&L', value: pnl.virtualPnL, color: '#8b5cf6' },
    { label: 'Degradation Cost', value: -Math.abs(pnl.degradationCost), color: '#ef4444' },
    { label: 'Forecast Error', value: pnl.forecastErrorImpact, color: pnl.forecastErrorImpact >= 0 ? '#10b981' : '#f87171' },
  ];

  const maxAbsValue = Math.max(...items.map((i) => Math.abs(i.value)), 1);

  return (
    <div className="pnl-attribution">
      <h3>P&L Attribution</h3>
      <p className="pnl-subtitle">Executive-readable performance breakdown</p>

      <div className="pnl-items">
        {items.map((item, index) => {
          const percentage = (Math.abs(item.value) / maxAbsValue) * 100;
          const isPositive = item.value >= 0;

          return (
            <div key={index} className="pnl-item">
              <div className="pnl-header">
                <span className="pnl-label">{item.label}</span>
                <span className={`pnl-value ${isPositive ? 'positive' : 'negative'}`}>
                  {isPositive ? '+' : ''}${item.value.toFixed(2)}
                </span>
              </div>

              <div className="pnl-bar-container">
                <motion.div
                  className="pnl-bar"
                  style={{
                    backgroundColor: item.color,
                    width: `${percentage}%`,
                  }}
                  initial={{ width: 0 }}
                  animate={{ width: `${percentage}%` }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="pnl-total">
        <div className="pnl-total-header">
          <span className="pnl-total-label">Total P&L</span>
          <motion.span
            className={`pnl-total-value ${pnl.totalPnL >= 0 ? 'positive' : 'negative'}`}
            initial={{ scale: 1 }}
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 0.5 }}
          >
            {pnl.totalPnL >= 0 ? '+' : ''}${pnl.totalPnL.toFixed(2)}
          </motion.span>
        </div>
      </div>

      <div className="pnl-insights">
        <h4>Insights</h4>
        <ul>
          {pnl.degradationCost < -10 && (
            <li>High degradation cost - consider cycle budget management</li>
          )}
          {pnl.virtualPnL > pnl.energyPnL && pnl.virtualPnL > 0 && (
            <li>Virtuals outperforming physical arbitrage - high forecast confidence paying off</li>
          )}
          {pnl.ancillaryPnL > pnl.energyPnL && pnl.ancillaryPnL > 0 && (
            <li>Ancillaries dominating - earning revenue with minimal throughput</li>
          )}
          {Math.abs(pnl.forecastErrorImpact) > pnl.totalPnL * 0.3 && (
            <li>Forecast error significant - review confidence settings</li>
          )}
        </ul>
      </div>
    </div>
  );
};

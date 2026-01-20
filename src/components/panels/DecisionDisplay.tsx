import React from 'react';
import { motion } from 'framer-motion';
import { Decision } from '../../types';

interface DecisionDisplayProps {
  decision: Decision;
}

export const DecisionDisplay: React.FC<DecisionDisplayProps> = ({ decision }) => {
  const getActionIcon = () => {
    switch (decision.action) {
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

  const getActionLabel = () => {
    switch (decision.action) {
      case 'charge':
        return 'Charge Battery';
      case 'discharge':
        return 'Discharge Battery';
      case 'ancillary':
        return `Provide ${getAncillaryLabel(decision.ancillaryProduct)}`;
      case 'virtual':
        return `DA Virtual ${decision.virtualType?.toUpperCase()}`;
      case 'hold':
        return 'Hold SOC';
      default:
        return 'No Action';
    }
  };

  const getAncillaryLabel = (product?: string) => {
    switch (product) {
      case 'reg-up':
        return 'Regulation Up';
      case 'reg-down':
        return 'Regulation Down';
      case 'rrs':
        return 'RRS';
      case 'ecrs':
        return 'ECRS';
      case 'non-spin':
        return 'Non-Spin';
      default:
        return 'Ancillary Services';
    }
  };

  const getActionColor = () => {
    switch (decision.action) {
      case 'charge':
        return '#3b82f6';
      case 'discharge':
        return '#10b981';
      case 'ancillary':
        return '#f59e0b';
      case 'virtual':
        return '#8b5cf6';
      case 'hold':
        return '#6b7280';
      default:
        return '#6b7280';
    }
  };

  return (
    <div className="decision-display">
      <h2>Best Risk-Adjusted Action Right Now</h2>

      <motion.div
        className="decision-card"
        style={{ borderColor: getActionColor() }}
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.4 }}
      >
        <motion.div
          className="decision-icon"
          animate={{
            scale: [1, 1.2, 1],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          {getActionIcon()}
        </motion.div>

        <div className="decision-action">
          <h3 style={{ color: getActionColor() }}>{getActionLabel()}</h3>
          {decision.powerMW && (
            <p className="decision-power">{decision.powerMW} MW</p>
          )}
        </div>

        <div className="decision-value">
          <div className="value-item">
            <span className="value-label">Expected Value</span>
            <span className="value-number">${decision.expectedValue.toFixed(2)}</span>
          </div>
          <div className="value-item">
            <span className="value-label">Risk-Adjusted</span>
            <span className="value-number primary">
              ${decision.riskAdjustedValue.toFixed(2)}
            </span>
          </div>
        </div>
      </motion.div>

      <div className="decision-details">
        {decision.action === 'virtual' && (
          <div className="virtual-explainer">
            <h4>DA Virtuals</h4>
            <p>
              Virtuals monetize DA↔RT mispricing without cycling the battery.
              {decision.virtualType === 'inc'
                ? ' Taking INC position: benefit from RT > DA spread.'
                : ' Taking DEC position: benefit from DA > RT spread.'}
            </p>
          </div>
        )}

        {decision.action === 'ancillary' && (
          <div className="ancillary-explainer">
            <h4>{getAncillaryLabel(decision.ancillaryProduct)}</h4>
            <p>
              Ancillaries pay for speed and availability with minimal throughput.
              Revenue earned while preserving cycle budget.
            </p>
          </div>
        )}

        {decision.action === 'hold' && (
          <div className="hold-explainer">
            <h4>Hold for Optionality</h4>
            <p>
              Preserving SOC maintains optionality for higher-value opportunities.
              SOC is the option value that justifies holding.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

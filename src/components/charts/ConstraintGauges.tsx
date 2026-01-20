import React from 'react';
import { motion } from 'framer-motion';
import { BatteryConfig, RiskControls } from '../../types';

interface ConstraintGaugesProps {
  battery: BatteryConfig;
  risks: RiskControls;
  virtualExposureMW: number;
  asCommitmentMW: number;
}

export const ConstraintGauges: React.FC<ConstraintGaugesProps> = ({
  battery,
  risks,
  virtualExposureMW,
  asCommitmentMW,
}) => {
  const gauges = [
    {
      label: 'State of Charge',
      value: battery.soc,
      max: battery.maxSOC,
      min: battery.minSOC,
      unit: '%',
      color: '#3b82f6',
      reservedValue: risks.protectScarcity ? risks.minSOCReservedForScarcity : 0,
    },
    {
      label: 'Daily Cycle Budget',
      value: battery.dailyCycleBudget * 100,
      max: 200,
      min: 0,
      unit: '%',
      color: '#10b981',
      warning: battery.dailyCycleBudget < 0.3,
    },
    {
      label: 'AS Commitment',
      value: asCommitmentMW,
      max: battery.powerMW,
      min: 0,
      unit: ' MW',
      color: '#f59e0b',
    },
    {
      label: 'Virtual Exposure',
      value: virtualExposureMW,
      max: risks.maxVirtualMWExposure,
      min: 0,
      unit: ' MW',
      color: '#8b5cf6',
    },
  ];

  return (
    <div className="constraint-gauges">
      <h3>Constraint Gauges</h3>

      <div className="gauges-grid">
        {gauges.map((gauge, index) => {
          const percentage = ((gauge.value - gauge.min) / (gauge.max - gauge.min)) * 100;
          const reservedPercentage = gauge.reservedValue
            ? ((gauge.reservedValue - gauge.min) / (gauge.max - gauge.min)) * 100
            : 0;

          return (
            <div key={index} className="gauge-item">
              <div className="gauge-header">
                <span className="gauge-label">{gauge.label}</span>
                <span className={`gauge-value ${gauge.warning ? 'warning' : ''}`}>
                  {gauge.value.toFixed(0)}
                  {gauge.unit}
                </span>
              </div>

              <div className="gauge-bar">
                <div className="gauge-track">
                  {gauge.reservedValue && gauge.reservedValue > 0 && (
                    <div
                      className="gauge-reserved"
                      style={{
                        width: `${reservedPercentage}%`,
                      }}
                    />
                  )}
                  <motion.div
                    className="gauge-fill"
                    style={{ backgroundColor: gauge.color }}
                    initial={{ width: 0 }}
                    animate={{ width: `${percentage}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
              </div>

              <div className="gauge-footer">
                <span className="gauge-min">{gauge.min.toFixed(0)}{gauge.unit}</span>
                <span className="gauge-max">{gauge.max.toFixed(0)}{gauge.unit}</span>
              </div>

              {gauge.reservedValue && gauge.reservedValue > 0 && (
                <div className="gauge-reserved-label">
                  Reserved for scarcity: {gauge.reservedValue.toFixed(0)}{gauge.unit}
                </div>
              )}

              {gauge.warning && (
                <div className="gauge-warning">
                  ⚠️ Low - approaching limit
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

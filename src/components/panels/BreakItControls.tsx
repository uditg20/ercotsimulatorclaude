import React from 'react';
import { Toggle } from '../ui/Toggle';
import { BreakItMode } from '../../types';

interface BreakItControlsProps {
  breakItMode: BreakItMode;
  onChange: (mode: Partial<BreakItMode>) => void;
}

export const BreakItControls: React.FC<BreakItControlsProps> = ({
  breakItMode,
  onChange,
}) => {
  const isAnyEnabled =
    breakItMode.ignoreConfidence ||
    breakItMode.alwaysChaseSpread ||
    breakItMode.neverHoldForScarcity;

  return (
    <div className={`break-it-controls ${isAnyEnabled ? 'active' : ''}`}>
      <h3>🔥 "Break It" Mode</h3>
      <p className="break-it-subtitle">
        Intentionally worsen outcomes to teach by failure
      </p>

      {isAnyEnabled && (
        <div className="break-it-warning">
          ⚠️ Warning: One or more failure modes enabled. Performance degraded intentionally.
        </div>
      )}

      <div className="break-it-toggles">
        <Toggle
          label="Ignore Confidence (chase every spread)"
          checked={breakItMode.ignoreConfidence}
          onChange={(checked) => onChange({ ignoreConfidence: checked })}
        />

        <Toggle
          label="Always Chase Spread (over-cycle)"
          checked={breakItMode.alwaysChaseSpread}
          onChange={(checked) => onChange({ alwaysChaseSpread: checked })}
        />

        <Toggle
          label="Never Hold for Scarcity"
          checked={breakItMode.neverHoldForScarcity}
          onChange={(checked) => onChange({ neverHoldForScarcity: checked })}
        />
      </div>

      {isAnyEnabled && (
        <div className="break-it-impact">
          <h4>Expected Negative Impacts:</h4>
          <ul>
            {breakItMode.ignoreConfidence && (
              <li>Higher forecast error losses and regret</li>
            )}
            {breakItMode.alwaysChaseSpread && (
              <li>Faster cycle depletion and degradation costs</li>
            )}
            {breakItMode.neverHoldForScarcity && (
              <li>Missed high-value scarcity opportunities</li>
            )}
          </ul>
          <p className="break-it-lesson">
            <strong>Lesson:</strong> This demonstrates how merchant batteries get
            destroyed by ignoring risk controls and forecast quality.
          </p>
        </div>
      )}
    </div>
  );
};

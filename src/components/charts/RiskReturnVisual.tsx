import React from 'react';
import { motion } from 'framer-motion';
import { RiskLadderRung } from '../../types';

interface RiskReturnVisualProps {
  currentRung: RiskLadderRung;
}

export const RiskReturnVisual: React.FC<RiskReturnVisualProps> = ({ currentRung }) => {
  // Map rungs to visual metrics
  const rungMetrics: Record<RiskLadderRung, {
    cyclingIntensity: number;
    forecastExposure: number;
    scarcityReliance: number;
    virtualPosition: number;
    expectedRevenue: number;
    expectedDrawdown: number;
  }> = {
    1: { cyclingIntensity: 0.15, forecastExposure: 0.1, scarcityReliance: 0.3, virtualPosition: 0.1, expectedRevenue: 0.3, expectedDrawdown: 0.05 },
    2: { cyclingIntensity: 0.25, forecastExposure: 0.2, scarcityReliance: 0.2, virtualPosition: 0.15, expectedRevenue: 0.45, expectedDrawdown: 0.10 },
    3: { cyclingIntensity: 0.50, forecastExposure: 0.4, scarcityReliance: 0.25, virtualPosition: 0.25, expectedRevenue: 0.55, expectedDrawdown: 0.18 },
    4: { cyclingIntensity: 0.35, forecastExposure: 0.7, scarcityReliance: 0.2, virtualPosition: 0.75, expectedRevenue: 0.60, expectedDrawdown: 0.22 },
    5: { cyclingIntensity: 0.30, forecastExposure: 0.35, scarcityReliance: 0.85, virtualPosition: 0.2, expectedRevenue: 0.55, expectedDrawdown: 0.28 },
    6: { cyclingIntensity: 0.80, forecastExposure: 0.75, scarcityReliance: 0.4, virtualPosition: 0.70, expectedRevenue: 0.85, expectedDrawdown: 0.35 },
  };

  const metrics = rungMetrics[currentRung];

  const MetricBar: React.FC<{ label: string; icon: string; value: number; color: string }> = ({
    label,
    icon,
    value,
    color,
  }) => (
    <div className="metric-bar-item">
      <div className="metric-label">
        <span className="metric-icon">{icon}</span>
        <span>{label}</span>
      </div>
      <div className="metric-bar-track">
        <motion.div
          className="metric-bar-fill"
          style={{ backgroundColor: color }}
          initial={{ width: 0 }}
          animate={{ width: `${value * 100}%` }}
          transition={{ duration: 0.5 }}
        />
      </div>
    </div>
  );

  return (
    <div className="risk-return-visual">
      <div className="visual-header">
        <h3>Risk ↔ Return Trade-off</h3>
        <p className="visual-subtitle">More Risk → More Optionality Sold → Higher Revenue (and bigger drawdowns)</p>
      </div>

      <div className="visual-equation">
        <div className="equation-item">
          <span className="equation-icon">🔋</span>
          <span className="equation-label">Optionality<br/>Inventory</span>
        </div>
        <span className="equation-arrow">→</span>
        <div className="equation-item sold">
          <span className="equation-icon">📤</span>
          <span className="equation-label">Sold for<br/>Revenue</span>
        </div>
        <span className="equation-arrow">→</span>
        <div className="equation-item revenue">
          <span className="equation-icon">💰</span>
          <span className="equation-label">Higher<br/>Returns</span>
        </div>
        <span className="equation-plus">+</span>
        <div className="equation-item risk">
          <span className="equation-icon">📉</span>
          <span className="equation-label">Bigger<br/>Drawdowns</span>
        </div>
      </div>

      <div className="exposure-metrics">
        <h4>What Increases as You Move Up the Ladder (Rung {currentRung})</h4>

        <MetricBar
          label="Cycling Intensity"
          icon="🔄"
          value={metrics.cyclingIntensity}
          color="#3b82f6"
        />

        <MetricBar
          label="Forecast Error Exposure"
          icon="🎯"
          value={metrics.forecastExposure}
          color="#8b5cf6"
        />

        <MetricBar
          label="Scarcity Timing Reliance"
          icon="⏰"
          value={metrics.scarcityReliance}
          color="#f59e0b"
        />

        <MetricBar
          label="DA↔RT Position Size"
          icon="📈"
          value={metrics.virtualPosition}
          color="#10b981"
        />
      </div>

      <div className="outcome-metrics">
        <div className="outcome-item revenue">
          <div className="outcome-icon">💰</div>
          <div className="outcome-content">
            <span className="outcome-label">Expected Revenue</span>
            <div className="outcome-bar">
              <motion.div
                className="outcome-fill"
                animate={{ width: `${metrics.expectedRevenue * 100}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
            <span className="outcome-value">{(metrics.expectedRevenue * 100).toFixed(0)}%</span>
          </div>
        </div>

        <div className="outcome-item drawdown">
          <div className="outcome-icon">📉</div>
          <div className="outcome-content">
            <span className="outcome-label">Expected Drawdown</span>
            <div className="outcome-bar">
              <motion.div
                className="outcome-fill risk"
                animate={{ width: `${metrics.expectedDrawdown * 100 * 2}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
            <span className="outcome-value">{(metrics.expectedDrawdown * 100).toFixed(0)}%</span>
          </div>
        </div>
      </div>

      <div className="visual-insight">
        <p>
          <strong>Key Insight:</strong> Moving up the ladder doesn't just add risk —
          it changes <em>which</em> optionality you're selling. Higher rungs expose
          you to forecast errors, scarcity timing, and correlated losses.
        </p>
      </div>
    </div>
  );
};

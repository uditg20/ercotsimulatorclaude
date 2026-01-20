import React from 'react';
import { Slider } from '../ui/Slider';
import { Toggle } from '../ui/Toggle';
import { Select } from '../ui/Select';
import {
  BatteryConfig,
  MarketConditions,
  ForecastConfig,
  RiskControls,
  ConfidenceLevel,
  MarketRegime,
} from '../../types';

interface ControlPanelProps {
  battery: BatteryConfig;
  market: MarketConditions;
  forecast: ForecastConfig;
  risks: RiskControls;
  regime: MarketRegime;
  onBatteryChange: (battery: Partial<BatteryConfig>) => void;
  onMarketChange: (market: Partial<MarketConditions>) => void;
  onForecastChange: (forecast: Partial<ForecastConfig>) => void;
  onRisksChange: (risks: Partial<RiskControls>) => void;
  onRegimeChange: (regime: MarketRegime) => void;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  battery,
  market,
  forecast,
  risks,
  regime,
  onBatteryChange,
  onMarketChange,
  onForecastChange,
  onRisksChange,
  onRegimeChange,
}) => {
  return (
    <div className="control-panel">
      <h2>Controls</h2>

      <section className="control-section">
        <h3>Market Regime</h3>
        <Select
          label="Operating Regime"
          value={regime}
          options={[
            { value: 'pre-rtc-b', label: 'Pre-RTC+B (Simplified)' },
            { value: 'rtc-b', label: 'RTC+B (Co-optimized)' },
          ]}
          onChange={(value) => onRegimeChange(value as MarketRegime)}
        />
      </section>

      <section className="control-section">
        <h3>Market</h3>
        <Slider
          label="Expected DA Spread"
          value={market.daSpread}
          min={0}
          max={1}
          step={0.1}
          onChange={(value) => onMarketChange({ daSpread: value })}
          formatValue={(v) => v < 0.3 ? 'Low' : v < 0.7 ? 'Medium' : 'High'}
        />
        <Slider
          label="Expected RT Volatility"
          value={market.rtVolatility}
          min={0}
          max={1}
          step={0.1}
          onChange={(value) => onMarketChange({ rtVolatility: value })}
          formatValue={(v) => v < 0.3 ? 'Low' : v < 0.7 ? 'Medium' : 'High'}
        />
        <Slider
          label="Ancillary Price Level"
          value={market.ancillaryPriceLevel}
          min={0}
          max={1}
          step={0.1}
          onChange={(value) => onMarketChange({ ancillaryPriceLevel: value })}
          formatValue={(v) => v < 0.3 ? 'Low' : v < 0.7 ? 'Medium' : 'High'}
        />
        <Slider
          label="Scarcity Likelihood"
          value={market.scarcityLikelihood}
          min={0}
          max={1}
          step={0.05}
          onChange={(value) => onMarketChange({ scarcityLikelihood: value })}
          unit="%"
          formatValue={(v) => (v * 100).toFixed(0)}
        />
      </section>

      <section className="control-section">
        <h3>Forecast Confidence</h3>
        <Select
          label="Confidence Level"
          value={forecast.confidence}
          options={[
            { value: 'low', label: 'Low' },
            { value: 'medium', label: 'Medium' },
            { value: 'high', label: 'High' },
          ]}
          onChange={(value) => onForecastChange({ confidence: value as ConfidenceLevel })}
        />
        <Slider
          label="Band Width"
          value={forecast.bandWidth}
          min={5}
          max={80}
          step={5}
          onChange={(value) => onForecastChange({ bandWidth: value })}
          unit="%"
        />
        <Toggle
          label="Forecast Fragile (Regime Shift)"
          checked={forecast.isFragile}
          onChange={(checked) => onForecastChange({ isFragile: checked })}
        />
      </section>

      <section className="control-section">
        <h3>Battery</h3>
        <Slider
          label="State of Charge (SOC)"
          value={battery.soc}
          min={battery.minSOC}
          max={battery.maxSOC}
          step={1}
          onChange={(value) => onBatteryChange({ soc: value })}
          unit="%"
        />
        <Slider
          label="Power Capacity"
          value={battery.powerMW}
          min={10}
          max={200}
          step={10}
          onChange={(value) => onBatteryChange({ powerMW: value })}
          unit=" MW"
        />
        <Select
          label="Duration"
          value={battery.durationHours.toString()}
          options={[
            { value: '2', label: '2 hours' },
            { value: '4', label: '4 hours' },
          ]}
          onChange={(value) => onBatteryChange({ durationHours: parseFloat(value) })}
        />
        <Slider
          label="Round-Trip Efficiency"
          value={battery.chargeEfficiency}
          min={0.8}
          max={0.95}
          step={0.01}
          onChange={(value) => onBatteryChange({ chargeEfficiency: value, dischargeEfficiency: value })}
          unit="%"
          formatValue={(v) => (v * 100).toFixed(0)}
        />
        <Slider
          label="Daily Cycle Budget Remaining"
          value={battery.dailyCycleBudget}
          min={0}
          max={2}
          step={0.1}
          onChange={(value) => onBatteryChange({ dailyCycleBudget: value })}
          formatValue={(v) => (v * 100).toFixed(0)}
          unit="%"
        />
        <Slider
          label="Degradation Sensitivity"
          value={battery.degradationSensitivity}
          min={0}
          max={1}
          step={0.1}
          onChange={(value) => onBatteryChange({ degradationSensitivity: value })}
          formatValue={(v) => v < 0.4 ? 'Conservative' : v < 0.7 ? 'Moderate' : 'Aggressive'}
        />
      </section>

      <section className="control-section">
        <h3>Risk Controls</h3>
        <Slider
          label="Max Daily Cycles"
          value={risks.maxDailyCycles}
          min={0.5}
          max={3}
          step={0.25}
          onChange={(value) => onRisksChange({ maxDailyCycles: value })}
        />
        <Slider
          label="Max Virtual MW Exposure"
          value={risks.maxVirtualMWExposure}
          min={50}
          max={500}
          step={50}
          onChange={(value) => onRisksChange({ maxVirtualMWExposure: value })}
          unit=" MW"
        />
        <Toggle
          label="Enable Loss Limit / Stop-Out"
          checked={risks.enableLossLimit}
          onChange={(checked) => onRisksChange({ enableLossLimit: checked })}
        />
        <Toggle
          label="Protect Scarcity Window"
          checked={risks.protectScarcity}
          onChange={(checked) => onRisksChange({ protectScarcity: checked })}
        />
        {risks.protectScarcity && (
          <Slider
            label="Min SOC Reserved for Scarcity"
            value={risks.minSOCReservedForScarcity}
            min={10}
            max={50}
            step={5}
            onChange={(value) => onRisksChange({ minSOCReservedForScarcity: value })}
            unit="%"
          />
        )}
      </section>
    </div>
  );
};

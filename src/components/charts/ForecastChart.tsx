import React from 'react';
import {
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Area,
  ComposedChart,
  ResponsiveContainer,
} from 'recharts';
import { ForecastPoint } from '../../types';

interface ForecastChartProps {
  forecast: ForecastPoint[];
  showScarcityWindow?: boolean;
}

export const ForecastChart: React.FC<ForecastChartProps> = ({
  forecast,
  showScarcityWindow = true,
}) => {
  const chartData = forecast.map((point) => {
    const hour = point.timestamp.getHours();
    const isScarcityWindow = hour >= 17 && hour <= 21;

    return {
      time: point.timestamp.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      daMean: point.daPriceMean,
      daUpper: point.daPriceUpper,
      daLower: point.daPriceLower,
      rtMean: point.rtPriceMean,
      rtUpper: point.rtPriceUpper,
      rtLower: point.rtPriceLower,
      scarcityProb: point.scarcityProbability * 100,
      isScarcityWindow: showScarcityWindow && isScarcityWindow,
    };
  });

  return (
    <div className="forecast-chart">
      <h3>Price Forecast + Uncertainty</h3>
      <p className="chart-subtitle">
        Confidence bands show forecast uncertainty (wider = lower confidence)
      </p>

      <ResponsiveContainer width="100%" height={300}>
        <ComposedChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
          <XAxis
            dataKey="time"
            stroke="#9ca3af"
            tick={{ fill: '#9ca3af', fontSize: 11 }}
          />
          <YAxis
            stroke="#9ca3af"
            tick={{ fill: '#9ca3af', fontSize: 11 }}
            label={{ value: '$/MWh', angle: -90, position: 'insideLeft', fill: '#9ca3af' }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#1f2937',
              border: '1px solid #374151',
              borderRadius: '8px',
            }}
            labelStyle={{ color: '#f3f4f6' }}
          />
          <Legend wrapperStyle={{ color: '#9ca3af' }} />

          {/* Scarcity window background */}
          {showScarcityWindow && (
            <Area
              type="monotone"
              dataKey={(d) => (d.isScarcityWindow ? 300 : 0)}
              fill="#ef4444"
              fillOpacity={0.1}
              stroke="none"
              name="Scarcity Window"
            />
          )}

          {/* DA confidence band */}
          <Area
            type="monotone"
            dataKey="daUpper"
            fill="#3b82f6"
            fillOpacity={0.2}
            stroke="none"
          />
          <Area
            type="monotone"
            dataKey="daLower"
            fill="#3b82f6"
            fillOpacity={0.2}
            stroke="none"
          />

          {/* RT confidence band */}
          <Area
            type="monotone"
            dataKey="rtUpper"
            fill="#10b981"
            fillOpacity={0.2}
            stroke="none"
          />
          <Area
            type="monotone"
            dataKey="rtLower"
            fill="#10b981"
            fillOpacity={0.2}
            stroke="none"
          />

          {/* Mean lines */}
          <Line
            type="monotone"
            dataKey="daMean"
            stroke="#3b82f6"
            strokeWidth={2}
            dot={false}
            name="DA Price"
          />
          <Line
            type="monotone"
            dataKey="rtMean"
            stroke="#10b981"
            strokeWidth={2}
            dot={false}
            name="RT Price"
          />
        </ComposedChart>
      </ResponsiveContainer>

      {showScarcityWindow && (
        <div className="scarcity-indicator">
          <div className="scarcity-legend">
            <span className="scarcity-box"></span>
            <span>Scarcity Window (5pm-9pm)</span>
          </div>
        </div>
      )}
    </div>
  );
};

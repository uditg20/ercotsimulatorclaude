import React from 'react';
import { motion } from 'framer-motion';
import { HistoricalDataState } from '../../types';

interface HistoricalDataStatusProps {
  dataState: HistoricalDataState;
  onRetry?: () => void;
}

export const HistoricalDataStatus: React.FC<HistoricalDataStatusProps> = ({
  dataState,
  onRetry,
}) => {
  if (dataState.isLoading) {
    return (
      <div className="historical-status loading">
        <div className="status-indicator">
          <div className="loading-spinner"></div>
        </div>
        <span>Loading historical data...</span>
      </div>
    );
  }

  if (dataState.error) {
    return (
      <div className="historical-status error">
        <div className="status-indicator">
          <span className="status-icon">⚠️</span>
        </div>
        <div className="status-content">
          <span className="status-text">Historical Mode: Error</span>
          <span className="status-detail">{dataState.error}</span>
          <span className="status-fallback">Using Synthetic Mode</span>
        </div>
        {onRetry && (
          <button className="retry-btn" onClick={onRetry}>
            Retry
          </button>
        )}
      </div>
    );
  }

  if (dataState.isLoaded) {
    const formatDate = (date: Date | null) => {
      if (!date) return 'N/A';
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    };

    return (
      <motion.div
        className="historical-status ready"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="status-indicator">
          <span className="status-icon">✓</span>
        </div>
        <div className="status-content">
          <span className="status-text">Historical Mode: Ready</span>
          <span className="status-detail">
            Loaded: {dataState.fileName} ({dataState.dataPoints.length.toLocaleString()} intervals)
          </span>
          <span className="status-range">
            {formatDate(dataState.dateRange.start)} – {formatDate(dataState.dateRange.end)}
          </span>
        </div>
        <div className="status-series">
          <span className="series-label">Available:</span>
          <div className="series-tags">
            {dataState.availableSeries.slice(0, 4).map((series) => (
              <span key={series} className="series-tag">{series}</span>
            ))}
            {dataState.availableSeries.length > 4 && (
              <span className="series-tag more">+{dataState.availableSeries.length - 4}</span>
            )}
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="historical-status pending">
      <div className="status-indicator">
        <span className="status-icon">○</span>
      </div>
      <span>Historical data not loaded</span>
    </div>
  );
};

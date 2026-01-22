import React from 'react';
import { motion } from 'framer-motion';
import { PlaybackState, HistoricalDataState } from '../../types';

interface PlaybackControlsProps {
  playbackState: PlaybackState;
  dataState: HistoricalDataState;
  onPlayPause: () => void;
  onStop: () => void;
  onSeek: (index: number) => void;
  onSpeedChange: (speed: number) => void;
  onRangeChange: (start: number, end: number) => void;
}

export const PlaybackControls: React.FC<PlaybackControlsProps> = ({
  playbackState,
  dataState,
  onPlayPause,
  onStop,
  onSeek,
  onSpeedChange,
  onRangeChange,
}) => {
  if (!dataState.isLoaded) {
    return null;
  }

  const formatTimestamp = (index: number): string => {
    if (index < 0 || index >= dataState.dataPoints.length) return 'N/A';
    const point = dataState.dataPoints[index];
    return point.timestamp.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const progress = dataState.dataPoints.length > 0
    ? ((playbackState.currentIndex - playbackState.startIndex) /
       (playbackState.endIndex - playbackState.startIndex)) * 100
    : 0;

  return (
    <div className="playback-controls">
      <div className="playback-header">
        <h4>Historical Playback</h4>
        <div className="playback-timestamp">
          {formatTimestamp(playbackState.currentIndex)}
        </div>
      </div>

      <div className="playback-progress">
        <div className="progress-track">
          <motion.div
            className="progress-fill"
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.1 }}
          />
          <input
            type="range"
            className="progress-slider"
            min={playbackState.startIndex}
            max={playbackState.endIndex}
            value={playbackState.currentIndex}
            onChange={(e) => onSeek(parseInt(e.target.value))}
          />
        </div>
        <div className="progress-labels">
          <span>{formatTimestamp(playbackState.startIndex)}</span>
          <span>{formatTimestamp(playbackState.endIndex)}</span>
        </div>
      </div>

      <div className="playback-buttons">
        <button
          className={`playback-btn ${playbackState.isPlaying ? 'playing' : ''}`}
          onClick={onPlayPause}
        >
          {playbackState.isPlaying ? '⏸ Pause' : '▶ Play'}
        </button>
        <button className="playback-btn" onClick={onStop}>
          ⏹ Stop
        </button>

        <div className="speed-selector">
          <span className="speed-label">Speed:</span>
          {[1, 2, 4, 8].map((speed) => (
            <button
              key={speed}
              className={`speed-btn ${playbackState.speed === speed ? 'active' : ''}`}
              onClick={() => onSpeedChange(speed)}
            >
              {speed}x
            </button>
          ))}
        </div>
      </div>

      <div className="playback-range">
        <span className="range-label">Window:</span>
        <select
          className="range-select"
          value={`${playbackState.endIndex - playbackState.startIndex}`}
          onChange={(e) => {
            const windowSize = parseInt(e.target.value);
            const newEnd = Math.min(playbackState.startIndex + windowSize, dataState.dataPoints.length - 1);
            onRangeChange(playbackState.startIndex, newEnd);
          }}
        >
          <option value="24">24 hours</option>
          <option value="48">48 hours</option>
          <option value="168">1 week</option>
          <option value="720">1 month</option>
          <option value={dataState.dataPoints.length}>Full range</option>
        </select>
      </div>

      <div className="playback-stats">
        <div className="stat-item">
          <span className="stat-label">Interval</span>
          <span className="stat-value">
            {playbackState.currentIndex - playbackState.startIndex + 1} / {playbackState.endIndex - playbackState.startIndex + 1}
          </span>
        </div>
      </div>
    </div>
  );
};

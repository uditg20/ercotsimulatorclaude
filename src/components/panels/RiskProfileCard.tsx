import React from 'react';
import { motion } from 'framer-motion';
import { RiskProfileType, RiskLadderRung } from '../../types';
import { RISK_PROFILES } from '../../utils/riskProfiles';
import { RISK_LADDER } from '../../utils/riskLadder';

interface RiskProfileCardProps {
  profile: RiskProfileType;
  rung: RiskLadderRung;
}

export const RiskProfileCard: React.FC<RiskProfileCardProps> = ({ profile, rung }) => {
  const profileConfig = RISK_PROFILES[profile];
  const rungConfig = RISK_LADDER[rung];

  const getProfileIcon = (profileId: RiskProfileType): string => {
    const icons: Record<RiskProfileType, string> = {
      conservative: '🛡️',
      balanced: '⚖️',
      aggressive: '🚀',
      opportunistic: '🎯',
      defensive: '🏰',
    };
    return icons[profileId];
  };

  return (
    <motion.div
      className="risk-profile-card"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      key={`${profile}-${rung}`}
    >
      <div className="profile-card-header">
        <div className="profile-badge">
          <span className="badge-icon">{getProfileIcon(profile)}</span>
          <span className="badge-profile">{profileConfig.name.split('(')[0].trim()}</span>
          <span className="badge-divider">+</span>
          <span className="badge-rung">Rung {rung}</span>
        </div>
      </div>

      <div className="profile-card-content">
        <div className="profile-row">
          <span className="row-icon">🎯</span>
          <div className="row-content">
            <span className="row-label">Objective</span>
            <span className="row-value">{profileConfig.objective}</span>
          </div>
        </div>

        <div className="profile-row">
          <span className="row-icon">🚫</span>
          <div className="row-content">
            <span className="row-label">Avoids</span>
            <span className="row-value">{profileConfig.avoids}</span>
          </div>
        </div>

        <div className="profile-row">
          <span className="row-icon">💰</span>
          <div className="row-content">
            <span className="row-label">Earns by</span>
            <span className="row-value">{profileConfig.makesMoney}</span>
          </div>
        </div>

        <div className="profile-row failure">
          <span className="row-icon">⚠️</span>
          <div className="row-content">
            <span className="row-label">Failure mode</span>
            <span className="row-value">{profileConfig.failureMode}</span>
          </div>
        </div>
      </div>

      <div className="profile-card-haircuts">
        <h5>Strategy Adjustments</h5>
        <div className="haircut-bars">
          {Object.entries(profileConfig.haircuts).map(([strategy, haircut]) => {
            const labels: Record<string, string> = {
              energy: 'Energy',
              ancillary: 'Ancillary',
              virtual: 'DA↔RT Financial',
              hold: 'Hold',
            };
            const percentage = haircut * 100;
            const isBoost = haircut > 1;
            const isPenalty = haircut < 1;

            return (
              <div key={strategy} className="haircut-item">
                <span className="haircut-label">{labels[strategy]}</span>
                <div className="haircut-bar-container">
                  <div
                    className={`haircut-bar ${isBoost ? 'boost' : isPenalty ? 'penalty' : ''}`}
                    style={{ width: `${Math.min(percentage, 150)}%` }}
                  />
                  <span className="haircut-value">
                    {isBoost ? '+' : ''}{((haircut - 1) * 100).toFixed(0)}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="profile-card-rung">
        <h5>Current Rung: {rungConfig.name}</h5>
        <p>{rungConfig.description}</p>
        <div className="rung-active-modules">
          Active: {rungConfig.activeModules.map(m => {
            const icons: Record<string, string> = {
              energy: '⚡',
              ancillary: '🛡️',
              virtual: '📈',
              hold: '⏸',
            };
            return icons[m];
          }).join(' ')}
        </div>
      </div>
    </motion.div>
  );
};

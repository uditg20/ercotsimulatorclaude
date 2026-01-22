import React from 'react';
import { motion } from 'framer-motion';
import { RiskProfileType } from '../../types';
import { RISK_PROFILES, getProfileExplainer } from '../../utils/riskProfiles';

interface RiskProfileSelectorProps {
  currentProfile: RiskProfileType;
  onProfileChange: (profile: RiskProfileType) => void;
}

export const RiskProfileSelector: React.FC<RiskProfileSelectorProps> = ({
  currentProfile,
  onProfileChange,
}) => {
  const profiles: RiskProfileType[] = [
    'conservative',
    'balanced',
    'aggressive',
    'opportunistic',
    'defensive',
  ];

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
    <div className="risk-profile-selector">
      <div className="profile-selector-header">
        <h3>Risk Profile</h3>
        <p className="profile-selector-subtitle">This Battery's Personality</p>
      </div>

      <div className="profile-buttons">
        {profiles.map((profileId) => {
          const profile = RISK_PROFILES[profileId];
          const explainer = getProfileExplainer(profileId);
          const isSelected = currentProfile === profileId;

          return (
            <motion.button
              key={profileId}
              className={`profile-button ${isSelected ? 'selected' : ''}`}
              onClick={() => onProfileChange(profileId)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <span className="profile-icon">{getProfileIcon(profileId)}</span>
              <span className="profile-name">{profile.name.split('(')[0].trim()}</span>

              {isSelected && (
                <motion.div
                  className="profile-tooltip"
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <div className="tooltip-point">• {explainer.point1}</div>
                  <div className="tooltip-point">• {explainer.point2}</div>
                </motion.div>
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};

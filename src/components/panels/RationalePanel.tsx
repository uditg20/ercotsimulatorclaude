import React from 'react';
import { Decision } from '../../types';

interface RationalePanelProps {
  decision: Decision;
}

export const RationalePanel: React.FC<RationalePanelProps> = ({ decision }) => {
  const rationaleItems = [
    {
      icon: '📡',
      title: 'What signal drove it?',
      content: decision.rationale.signal,
    },
    {
      icon: '⚙️',
      title: 'What constraint mattered?',
      content: decision.rationale.constraint,
    },
    {
      icon: '🛡️',
      title: 'What risk was avoided?',
      content: decision.rationale.riskAvoided,
    },
    {
      icon: '❌',
      title: 'What alternative was rejected and why?',
      content: decision.rationale.alternativeRejected,
    },
  ];

  return (
    <div className="rationale-panel">
      <h2>Why This Decision?</h2>
      <p className="rationale-subtitle">
        Understanding the optimizer's logic in plain English
      </p>

      <div className="rationale-items">
        {rationaleItems.map((item, index) => (
          <div key={index} className="rationale-item">
            <div className="rationale-icon">{item.icon}</div>
            <div className="rationale-content">
              <h4>{item.title}</h4>
              <p>{item.content}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="rationale-footer">
        <h4>Key Takeaways</h4>
        <ul>
          {decision.action === 'virtual' && (
            <>
              <li>Virtuals monetize DA-RT basis without battery throughput</li>
              <li>Forecast confidence is critical for virtual positions</li>
              <li>Zero degradation cost preserves cycle budget</li>
            </>
          )}
          {decision.action === 'ancillary' && (
            <>
              <li>Ancillaries pay for speed with minimal energy throughput</li>
              <li>Low degradation compared to physical arbitrage</li>
              <li>Revenue earned while preserving optionality</li>
            </>
          )}
          {decision.action === 'hold' && (
            <>
              <li>SOC is optionality for high-value scarcity events</li>
              <li>Holding avoids regret in uncertain conditions</li>
              <li>Cycle budget preservation for better opportunities</li>
            </>
          )}
          {(decision.action === 'charge' || decision.action === 'discharge') && (
            <>
              <li>Forecast confidence sufficient for physical cycling</li>
              <li>Spread value exceeds degradation cost</li>
              <li>Cycle budget and SOC constraints satisfied</li>
            </>
          )}
        </ul>
      </div>
    </div>
  );
};

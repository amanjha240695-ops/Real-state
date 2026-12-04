import React from 'react';
import { Building2 } from 'lucide-react';
import './Loader.css';

export const Loader = ({
  text = 'Loading Properties...',
  subtext = 'Securing verified listings & escrow data',
  fullScreen = false,
}) => {
  return (
    <div
      className={`re-loader-wrapper ${fullScreen ? 'is-fullscreen' : ''}`}
      role="status"
      aria-live="polite"
    >
      <div className="re-loader-card">
        <div className="re-logo-orbit">
          <span className="re-orbit-ring" />
          <div className="re-logo-badge">
            <Building2 size={30} strokeWidth={2.1} className="re-brand-icon" />
          </div>
        </div>

        <div className="re-brand-wordmark">
          Real<span>Estate</span>
        </div>

        {text && <p className="re-loader-title">{text}</p>}
        {subtext && <span className="re-loader-subtext">{subtext}</span>}
      </div>
    </div>
  );
};

export default Loader;
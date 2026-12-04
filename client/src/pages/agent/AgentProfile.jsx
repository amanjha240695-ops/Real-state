import React from 'react';
import { useAuth } from '../../hooks/useAuth';
import './AgentWorkspace.css';

export const AgentProfile = () => {
  const { user } = useAuth();

  return (
    <div className="agent-module-page">
      <div className="agent-module-header">
        <div>
          <h1 className="agent-module-title">Field Agent Profile</h1>
          <p className="agent-module-subtitle">
            Registered coordinator details and verification credentials.
          </p>
        </div>
      </div>

      <div className="agent-panel-card">
        <div className="agent-profile-grid">
          <div className="agent-profile-field">
            <span>Agent Name</span>
            <strong>{user?.name || 'N/A'}</strong>
          </div>
          <div className="agent-profile-field">
            <span>Email Address</span>
            <strong>{user?.email || 'N/A'}</strong>
          </div>
          <div className="agent-profile-field">
            <span>Phone Number</span>
            <strong>{user?.phone || 'Not Provided'}</strong>
          </div>
          <div className="agent-profile-field">
            <span>Role</span>
            <strong>{user?.role || 'AGENT'}</strong>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AgentProfile;
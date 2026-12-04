import React from 'react';
import { useAuth } from '../../hooks/useAuth';
import './BuyerWorkspace.css';

export const BuyerProfile = () => {
  const { user } = useAuth();

  return (
    <div className="buyer-module-page">
      <div className="buyer-module-header">
        <div>
          <h1 className="buyer-module-title">Buyer Account Profile</h1>
          <p className="buyer-module-subtitle">
            Your registered identity details and KYC verification status.
          </p>
        </div>
      </div>

      <div className="buyer-panel-card">
        <div className="buyer-profile-grid">
          <div className="buyer-profile-field">
            <span>Full Name</span>
            <strong>{user?.name || 'N/A'}</strong>
          </div>
          <div className="buyer-profile-field">
            <span>Email Address</span>
            <strong>{user?.email || 'N/A'}</strong>
          </div>
          <div className="buyer-profile-field">
            <span>Phone Number</span>
            <strong>{user?.phone || 'Not Provided'}</strong>
          </div>
          <div className="buyer-profile-field">
            <span>KYC Verification</span>
            <strong>{user?.kyc?.isVerified ? 'VERIFIED' : 'PENDING'}</strong>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BuyerProfile;
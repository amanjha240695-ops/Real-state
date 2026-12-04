import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import './HostWorkspace.css';

export const HostProfile = () => {
  const { user } = useAuth();
  const isKycDone = Boolean(user?.kyc?.isVerified);

  return (
    <div className="host-module-page">
      <div className="host-module-header">
        <div>
          <h1 className="host-module-title">Host Profile & KYC Compliance</h1>
          <p className="host-module-subtitle">
            Verify your identity status, listing slot allowance, and account credentials.
          </p>
        </div>
      </div>

      <div className={`host-banner ${isKycDone ? 'is-success' : 'is-warning'}`}>
        <span>
          {isKycDone ? (
            <>
              <CheckCircle2 size={16} /> Aadhaar KYC Verified — Eligible for up to 2 active property
              listings.
            </>
          ) : (
            <>
              <AlertCircle size={16} /> Aadhaar KYC Pending — Complete verification to publish
              listings.
            </>
          )}
        </span>
        {!isKycDone && (
          <Link to="/kyc-verification?redirect=/host/profile" className="host-btn-primary">
            <ShieldCheck size={15} />
            <span>Complete KYC</span>
          </Link>
        )}
      </div>

      <div className="host-panel-card">
        <div className="host-profile-grid">
          <div className="host-profile-field">
            <span>Full Name</span>
            <strong>{user?.name || 'N/A'}</strong>
          </div>
          <div className="host-profile-field">
            <span>Registered Email</span>
            <strong>{user?.email || 'N/A'}</strong>
          </div>
          <div className="host-profile-field">
            <span>Phone Number</span>
            <strong>{user?.phone || 'Not Added'}</strong>
          </div>
          <div className="host-profile-field">
            <span>Account Role</span>
            <strong>{user?.role || 'HOST'}</strong>
          </div>
          <div className="host-profile-field">
            <span>Active Property Limit</span>
            <strong>Maximum 2 Properties</strong>
          </div>
          <div className="host-profile-field">
            <span>KYC Verification Status</span>
            <strong>{isKycDone ? 'VERIFIED' : 'PENDING'}</strong>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HostProfile;
import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  ShieldCheck,
  CreditCard,
  UploadCloud,
  Camera,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Building2,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import api from '../../services/api';
import './Register.css';

export const KycVerification = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();

  const rawRedirect = searchParams.get('redirect') || '/';
  const safeRedirectPath = rawRedirect.startsWith('/') ? rawRedirect : '/';
  const savedDate = searchParams.get('date') || '';
  const savedSlot = searchParams.get('slot') || '';

  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [aadhaarFile, setAadhaarFile] = useState(null);
  const [aadhaarPreview, setAadhaarPreview] = useState('');
  const [livePhotoFile, setLivePhotoFile] = useState(null);
  const [livePhotoPreview, setLivePhotoPreview] = useState('');

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleFileChange = (e, type) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const previewUrl = URL.createObjectURL(file);
    if (type === 'AADHAAR') {
      setAadhaarFile(file);
      setAadhaarPreview(previewUrl);
    } else {
      setLivePhotoFile(file);
      setLivePhotoPreview(previewUrl);
    }
  };

  const handleKycSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanAadhaar = aadhaarNumber.trim();
    if (!/^[2-9][0-9]{11}$/.test(cleanAadhaar)) {
      setError('Please enter a valid 12-digit Aadhaar Number (cannot start with 0 or 1).');
      return;
    }

    setSubmitting(true);

    try {
      const res = await api.post('/kyc/verify-aadhaar', {
        aadhaarNumber: cleanAadhaar,
      });

      const kycResult = res?.data?.data || res?.data || {};

      // Update the user if it is stored in local storage
      ['user', 'auth_user', 'userInfo'].forEach((storageKey) => {
        try {
          const raw = localStorage.getItem(storageKey);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object') {
              parsed.kyc = {
                ...(parsed.kyc || {}),
                ...(kycResult.kyc || kycResult),
                isVerified: true,
                aadhaarLastFour: cleanAadhaar.slice(-4),
              };
              localStorage.setItem(storageKey, JSON.stringify(parsed));
            }
          }
        } catch (_) {}
      });

      // Safe query string construction (never throws Invalid URL)
      const [basePath, existingQuery] = safeRedirectPath.split('?');
      const params = new URLSearchParams(existingQuery || '');
      if (savedDate) params.set('date', savedDate);
      if (savedSlot) params.set('slot', savedSlot);
      params.set('kycDone', '1');

      navigate(`${basePath}?${params.toString()}`, { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          'KYC verification failed. Please check your Aadhaar number and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page-wrapper">
      <div className="auth-card register-card host-expanded-card">
        <div className="auth-brand-header">
          <Link to={safeRedirectPath} className="auth-logo">
            <div className="auth-logo-icon">
              <Building2 size={22} color="#174EA6" />
            </div>
            <span>RealEstate</span>
          </Link>
          <h1 className="auth-title">Complete Aadhaar KYC</h1>
          <p className="auth-subtitle">
            {user?.name ? `Hi ${user.name}, one-time ` : 'One-time '}
            identity verification is required before locking your 5% escrow site visit. You will be
            redirected straight back to your property after completion.
          </p>
        </div>

        {error && (
          <div className="auth-error-banner">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form className="auth-form" onSubmit={handleKycSubmit}>
          <div className="host-kyc-section" style={{ marginTop: 0 }}>
            <div className="kyc-section-header">
              <ShieldCheck size={18} color="#15966A" />
              <div>
                <h4>RBI & Escrow Identity Verification</h4>
                <p>Protects both Buyer and Property Owner against fake bookings</p>
              </div>
            </div>

            <div className="auth-input-group">
              <label htmlFor="kyc-aadhaar">12-Digit Aadhaar Number</label>
              <div className="input-with-icon">
                <CreditCard size={16} className="field-icon" />
                <input
                  id="kyc-aadhaar"
                  type="text"
                  required
                  maxLength={12}
                  placeholder="2345 6789 1234 (12 digits)"
                  value={aadhaarNumber}
                  onChange={(e) => setAadhaarNumber(e.target.value.replace(/\D/g, ''))}
                />
              </div>
            </div>

            <div className="kyc-uploads-grid">
              <label className={`upload-drop-box ${aadhaarFile ? 'has-file' : ''}`}>
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => handleFileChange(e, 'AADHAAR')}
                />
                {aadhaarPreview ? (
                  <div className="upload-preview-wrap">
                    <img src={aadhaarPreview} alt="Aadhaar Preview" />
                    <span className="file-ready-badge">
                      <CheckCircle2 size={13} /> Aadhaar Attached
                    </span>
                  </div>
                ) : (
                  <div className="upload-placeholder">
                    <UploadCloud size={22} color="#174EA6" />
                    <strong>Aadhaar Front (Optional)</strong>
                    <span>JPG or PNG preview</span>
                  </div>
                )}
              </label>

              <label className={`upload-drop-box ${livePhotoFile ? 'has-file' : ''}`}>
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => handleFileChange(e, 'PHOTO')}
                />
                {livePhotoPreview ? (
                  <div className="upload-preview-wrap">
                    <img src={livePhotoPreview} alt="Live Photo Preview" />
                    <span className="file-ready-badge">
                      <CheckCircle2 size={13} /> Photo Attached
                    </span>
                  </div>
                ) : (
                  <div className="upload-placeholder">
                    <Camera size={22} color="#15966A" />
                    <strong>Selfie Photo (Optional)</strong>
                    <span>Clear face preview</span>
                  </div>
                )}
              </label>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
            <button
              type="button"
              className="btn-outline"
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
              onClick={() => navigate(safeRedirectPath)}
            >
              <ArrowLeft size={16} />
              <span>Back to Property</span>
            </button>

            <button
              type="submit"
              className="btn-primary auth-submit-btn"
              style={{ flex: 2, marginTop: 0 }}
              disabled={submitting}
            >
              <span>{submitting ? 'Verifying Aadhaar...' : 'Verify & Return to Property'}</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </form>

        <div className="auth-trust-note">
          <ShieldCheck size={15} color="#15966A" />
          <span>256-bit encrypted • Only last 4 digits stored for compliance</span>
        </div>
      </div>
    </div>
  );
};

export default KycVerification;
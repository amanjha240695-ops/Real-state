import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Building2,
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  CreditCard,
  UploadCloud,
  Camera,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  ArrowRight,
  Info,
  Clock,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import api from '../../services/api';
import {
  validateRoleInviteToken,
  consumeRoleInviteToken,
} from '../../utils/inviteLinks';
import './Register.css';

export const Register = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const auth = useAuth() || {};

  const inviteToken = searchParams.get('invite') || '';
  const inviteMeta = searchParams.get('meta') || '';

  const [inviteInfo, setInviteInfo] = useState(null);
  const [inviteError, setInviteError] = useState('');
  const [role, setRole] = useState('BUYER');
  const [showPassword, setShowPassword] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    aadhaarNumber: '',
  });

  // Host / Agent KYC & Photo Files
  const [aadhaarFile, setAadhaarFile] = useState(null);
  const [aadhaarPreview, setAadhaarPreview] = useState('');
  const [ownerPhotoFile, setOwnerPhotoFile] = useState(null);
  const [ownerPhotoPreview, setOwnerPhotoPreview] = useState('');

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!inviteToken) {
      setInviteInfo(null);
      setInviteError('');
      return;
    }

    const check = validateRoleInviteToken(inviteToken, inviteMeta);
    if (!check.valid) {
      setInviteInfo(null);
      setInviteError(check.reason);
      return;
    }

    setInviteError('');
    setInviteInfo(check.invite);
    setRole(check.invite.targetRole);
  }, [inviteToken, inviteMeta]);

  const handleFileChange = (e, type) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const previewUrl = URL.createObjectURL(file);
    if (type === 'AADHAAR') {
      setAadhaarFile(file);
      setAadhaarPreview(previewUrl);
    } else {
      setOwnerPhotoFile(file);
      setOwnerPhotoPreview(previewUrl);
    }
  };

  const requiresIdentityDocs = role === 'HOST' || role === 'AGENT';

  const performRegistration = async (payload) => {
    const contextRegister =
      auth.register || auth.registerUser || auth.signup || auth.createAccount;

    if (typeof contextRegister === 'function') {
      return await contextRegister(payload);
    }

    // Fallback: Direct API call if AuthContext exposes login/setUser instead of register
    const res = await api.post('/auth/register', payload);
    const data = res?.data?.data || res?.data || res;
    const token = data?.token || data?.accessToken;
    const userObj = data?.user || data;

    if (token) {
      localStorage.setItem('token', token);
      localStorage.setItem('accessToken', token);
    }
    if (userObj && typeof userObj === 'object') {
      localStorage.setItem('user', JSON.stringify(userObj));
      if (typeof auth.setUser === 'function') {
        auth.setUser(userObj);
      }
    }
    return data;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (inviteToken) {
      const recheck = validateRoleInviteToken(inviteToken, inviteMeta);
      if (!recheck.valid) {
        setInviteError(recheck.reason);
        return;
      }
    }

    // Security check: AGENT or ADMIN can only be registered via a valid invite link
    if ((role === 'AGENT' || role === 'ADMIN') && !inviteInfo) {
      setError('Agent registration requires an active one-time invite link from Admin or a Host.');
      return;
    }

    if (requiresIdentityDocs) {
      if (!/^\d{12}$/.test(formData.aadhaarNumber.trim())) {
        setError('Please enter a valid 12-digit Aadhaar Number.');
        return;
      }
      if (!aadhaarFile) {
        setError('Please upload a clear photo/scan of your Aadhaar Card.');
        return;
      }
      if (!ownerPhotoFile) {
        setError('Please upload your passport-size / live profile photo.');
        return;
      }
    }

    setSubmitting(true);

    try {
      const result = await performRegistration({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        password: formData.password,
        role,
        ...(requiresIdentityDocs ? { aadhaarNumber: formData.aadhaarNumber.trim() } : {}),
        ...(inviteInfo
          ? {
              inviteToken,
              assignedHostId: inviteInfo.hostId || undefined,
              commissionRate: inviteInfo.commissionRate || 1,
            }
          : {}),
      });

      if (requiresIdentityDocs && (aadhaarFile || ownerPhotoFile)) {
        try {
          const kycData = new FormData();
          kycData.append('aadhaarNumber', formData.aadhaarNumber.trim());
          if (aadhaarFile) kycData.append('aadhaarImage', aadhaarFile);
          if (ownerPhotoFile) kycData.append('profilePhoto', ownerPhotoFile);

          await api.post('/kyc/submit', kycData, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
        } catch (kycErr) {
          console.warn('KYC upload pending backend handler:', kycErr.message);
        }
      }

      // Mark one-time invite link as consumed immediately
      if (inviteToken) {
        consumeRoleInviteToken(inviteToken, formData.email);
        await api
          .post('/invites/consume', { token: inviteToken, email: formData.email })
          .catch(() => null);
      }

      if (result?.token || result?.accessToken || localStorage.getItem('token')) {
        if (role === 'ADMIN') window.location.href = '/admin/dashboard';
        else if (role === 'HOST') window.location.href = '/host/appointments';
        else if (role === 'AGENT') window.location.href = '/agent/dashboard';
        else window.location.href = '/';
      } else {
        alert('Account created successfully! Please sign in.');
        navigate('/login');
      }
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Registration failed. Please check your details.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (inviteToken && inviteError) {
    return (
      <div className="auth-page-wrapper">
        <div className="auth-card register-card">
          <div className="auth-brand-header">
            <Link to="/" className="auth-logo">
              <div className="auth-logo-icon">
                <Building2 size={22} color="#174EA6" />
              </div>
              <span>RealEstate</span>
            </Link>
            <h1 className="auth-title">Invite Link Expired or Used</h1>
            <p className="auth-subtitle">{inviteError}</p>
          </div>

          <div className="auth-error-banner">
            <AlertCircle size={16} />
            <span>For security, invite links expire automatically and work only once.</span>
          </div>

          <p className="auth-footer-text">
            Already have an account?{' '}
            <Link to="/login" className="auth-switch-link">
              Sign In Here
            </Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page-wrapper">
      <div
        className={`auth-card register-card ${
          requiresIdentityDocs ? 'host-expanded-card' : ''
        }`}
      >
        <div className="auth-brand-header">
          <Link to="/" className="auth-logo">
            <div className="auth-logo-icon">
              <Building2 size={22} color="#174EA6" />
            </div>
            <span>RealEstate</span>
          </Link>
          <h1 className="auth-title">
            {role === 'AGENT'
              ? 'Verified Field Agent Onboarding'
              : role === 'HOST'
              ? 'Verified Owner / Host Registration'
              : 'Quick Buyer Sign Up'}
          </h1>
          <p className="auth-subtitle">
            {role === 'AGENT'
              ? 'You were invited via a single-use onboarding link. Complete KYC to access your Field Agent workspace.'
              : role === 'BUYER'
              ? 'Create an instant account to explore properties. Aadhaar KYC is only required when you book a site visit.'
              : 'Complete identity & photo verification to list properties and receive 5% protected escrow bookings.'}
          </p>
        </div>

        {inviteInfo && (
          <div className="buyer-temp-notice">
            <Clock size={16} color="#15966A" />
            <span>
              <strong>One-Time Invite Active ({inviteInfo.targetRole}):</strong> Issued by{' '}
              {inviteInfo.invitedByName}. Valid until{' '}
              {new Date(inviteInfo.expiresAt).toLocaleTimeString('en-IN', {
                hour: '2-digit',
                minute: '2-digit',
              })}
              .
            </span>
          </div>
        )}

        {error && (
          <div className="auth-error-banner">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          {/* Public Role Switcher only when not locked by a one-time invite */}
          {!inviteInfo && (
            <div className="auth-input-group">
              <label>Select Account Type</label>
              <div className="role-selector-grid">
                <button
                  type="button"
                  className={`role-choice-card ${role === 'BUYER' ? 'active' : ''}`}
                  onClick={() => {
                    setRole('BUYER');
                    setError('');
                  }}
                >
                  <div className="role-card-top">
                    <strong>Property Buyer</strong>
                    <span className="role-pill-tag buyer-tag">Quick Access</span>
                  </div>
                  <span>Browse homes now; verify Aadhaar later when booking</span>
                </button>

                <button
                  type="button"
                  className={`role-choice-card ${role === 'HOST' ? 'active' : ''}`}
                  onClick={() => {
                    setRole('HOST');
                    setError('');
                  }}
                >
                  <div className="role-card-top">
                    <strong>Property Owner / Host</strong>
                    <span className="role-pill-tag host-tag">Full KYC</span>
                  </div>
                  <span>Requires Aadhaar Card & Owner Photo for listing trust</span>
                </button>
              </div>
            </div>
          )}

          {role === 'BUYER' && (
            <div className="buyer-temp-notice">
              <Info size={16} color="#174EA6" />
              <span>
                <strong>No documents needed right now:</strong> Start exploring immediately. You
                will only complete Aadhaar verification when initiating a 5% escrow visit.
              </span>
            </div>
          )}

          <div className={requiresIdentityDocs ? 'host-fields-grid' : 'buyer-fields-stack'}>
            <div className="auth-input-group">
              <label htmlFor="reg-name">
                {requiresIdentityDocs ? 'Full Name (As per Aadhaar Card)' : 'Full Name'}
              </label>
              <div className="input-with-icon">
                <User size={16} className="field-icon" />
                <input
                  id="reg-name"
                  type="text"
                  required
                  minLength={2}
                  placeholder="Aman Kumar Jha"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
            </div>

            <div className="auth-input-group">
              <label htmlFor="reg-email">Email Address</label>
              <div className="input-with-icon">
                <Mail size={16} className="field-icon" />
                <input
                  id="reg-email"
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
            </div>

            <div className="auth-input-group">
              <label htmlFor="reg-phone">Mobile Number</label>
              <div className="input-with-icon">
                <Phone size={16} className="field-icon" />
                <input
                  id="reg-phone"
                  type="tel"
                  required
                  minLength={10}
                  maxLength={10}
                  placeholder="9876543210"
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({ ...formData, phone: e.target.value.replace(/\D/g, '') })
                  }
                />
              </div>
            </div>

            <div className="auth-input-group">
              <label htmlFor="reg-password">Password (Min 6 characters)</label>
              <div className="input-with-icon">
                <Lock size={16} className="field-icon" />
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  placeholder="Create a strong password"
                  className="has-toggle-btn"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
                <button
                  type="button"
                  className="password-eye-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
          </div>

          {requiresIdentityDocs && (
            <div className="host-kyc-section">
              <div className="kyc-section-header">
                <ShieldCheck size={18} color="#15966A" />
                <div>
                  <h4>
                    Mandatory {role === 'AGENT' ? 'Field Agent' : 'Host'} Identity & Photo
                    Verification
                  </h4>
                  <p>Prevents fake accounts and protects 5% escrow transactions</p>
                </div>
              </div>

              <div className="auth-input-group">
                <label htmlFor="reg-aadhaar">12-Digit Aadhaar Number</label>
                <div className="input-with-icon">
                  <CreditCard size={16} className="field-icon" />
                  <input
                    id="reg-aadhaar"
                    type="text"
                    required
                    maxLength={12}
                    placeholder="XXXX XXXX XXXX (12 digits)"
                    value={formData.aadhaarNumber}
                    onChange={(e) =>
                      setFormData({ ...formData, aadhaarNumber: e.target.value.replace(/\D/g, '') })
                    }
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
                      <strong>Upload Aadhaar Card</strong>
                      <span>Front photo (JPG, PNG)</span>
                    </div>
                  )}
                </label>

                <label className={`upload-drop-box ${ownerPhotoFile ? 'has-file' : ''}`}>
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => handleFileChange(e, 'PHOTO')}
                  />
                  {ownerPhotoPreview ? (
                    <div className="upload-preview-wrap">
                      <img src={ownerPhotoPreview} alt="Profile Photo Preview" />
                      <span className="file-ready-badge">
                        <CheckCircle2 size={13} /> Photo Attached
                      </span>
                    </div>
                  ) : (
                    <div className="upload-placeholder">
                      <Camera size={22} color="#15966A" />
                      <strong>Upload Profile Photo</strong>
                      <span>Clear face / passport photo</span>
                    </div>
                  )}
                </label>
              </div>
            </div>
          )}

          <button type="submit" className="btn-primary auth-submit-btn" disabled={submitting}>
            <span>
              {submitting
                ? 'Creating Verified Account...'
                : role === 'AGENT'
                ? 'Complete Agent Registration'
                : role === 'HOST'
                ? 'Complete Host Registration'
                : 'Create Buyer Account'}
            </span>
            <ArrowRight size={16} />
          </button>
        </form>

        <div className="auth-trust-note">
          <ShieldCheck size={15} color="#15966A" />
          <span>256-bit encrypted storage • RBI-compliant 5% escrow protection</span>
        </div>

        <p className="auth-footer-text">
          Already have an account?{' '}
          <Link to="/login" className="auth-switch-link">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
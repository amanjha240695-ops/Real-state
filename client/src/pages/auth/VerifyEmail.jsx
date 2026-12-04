import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Building2,
  MailCheck,
  KeyRound,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import api from '../../services/api';
import './AuthPages.css';

export const VerifyEmail = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [otp, setOtp] = useState(searchParams.get('token') || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      await api.post('/auth/verify-email', {
        email: email.trim(),
        otp: otp.trim(),
        token: otp.trim(),
      });
      setSuccess('Email verified successfully! Redirecting...');
      setTimeout(() => navigate('/login', { replace: true }), 1400);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Verification failed. Check OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-flow-wrapper">
      <div className="auth-flow-card">
        <div className="auth-flow-header">
          <Link to="/" className="auth-flow-brand">
            <Building2 size={22} />
            <span>RealEstate</span>
          </Link>
          <div className="auth-flow-icon-badge">
            <MailCheck size={22} />
          </div>
          <h1 className="auth-flow-title">Verify Your Email</h1>
          <p className="auth-flow-subtitle">
            Enter the verification code sent to your inbox to activate your account.
          </p>
        </div>

        {error && (
          <div className="auth-flow-alert is-error">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="auth-flow-alert is-success">
            <CheckCircle2 size={16} />
            <span>{success}</span>
          </div>
        )}

        <form className="auth-flow-form" onSubmit={handleVerify}>
          <div className="auth-field-group">
            <label htmlFor="ve-email">Email Address</label>
            <div className="auth-input-box">
              <MailCheck size={16} className="auth-input-icon" />
              <input
                id="ve-email"
                type="email"
                required
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="auth-field-group">
            <label htmlFor="ve-otp">Verification OTP / Token</label>
            <div className="auth-input-box">
              <KeyRound size={16} className="auth-input-icon" />
              <input
                id="ve-otp"
                type="text"
                required
                placeholder="Enter 6-digit OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
              />
            </div>
          </div>

          <button type="submit" className="auth-submit-action" disabled={submitting}>
            <span>{submitting ? 'Verifying...' : 'Verify Email'}</span>
            <ArrowRight size={16} />
          </button>
        </form>

        <div className="auth-flow-footer">
          <Link to="/login" className="auth-flow-link">
            Return to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};

export default VerifyEmail;
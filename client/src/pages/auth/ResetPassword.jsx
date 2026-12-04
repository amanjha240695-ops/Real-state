import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Building2,
  Lock,
  KeyRound,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import api from '../../services/api';
import './AuthPages.css';

export const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [token, setToken] = useState(searchParams.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/auth/reset-password', {
        token: token.trim(),
        password: newPassword,
      });
      setSuccess('Password updated successfully! Redirecting to login...');
      setTimeout(() => navigate('/login', { replace: true }), 1500);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Invalid or expired reset token.');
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
          <h1 className="auth-flow-title">Create New Password</h1>
          <p className="auth-flow-subtitle">
            Enter the reset token/OTP sent to your email along with your new password.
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

        <form className="auth-flow-form" onSubmit={handleSubmit}>
          <div className="auth-field-group">
            <label htmlFor="rp-token">Reset Token / OTP</label>
            <div className="auth-input-box">
              <KeyRound size={16} className="auth-input-icon" />
              <input
                id="rp-token"
                type="text"
                required
                placeholder="Paste reset token or OTP"
                value={token}
                onChange={(e) => setToken(e.target.value)}
              />
            </div>
          </div>

          <div className="auth-field-group">
            <label htmlFor="rp-pass">New Password</label>
            <div className="auth-input-box">
              <Lock size={16} className="auth-input-icon" />
              <input
                id="rp-pass"
                type={showPass ? 'text' : 'password'}
                required
                placeholder="Minimum 6 characters"
                className="has-right-btn"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <button
                type="button"
                className="auth-eye-toggle"
                onClick={() => setShowPass((prev) => !prev)}
              >
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="auth-field-group">
            <label htmlFor="rp-confirm">Confirm New Password</label>
            <div className="auth-input-box">
              <Lock size={16} className="auth-input-icon" />
              <input
                id="rp-confirm"
                type={showPass ? 'text' : 'password'}
                required
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
          </div>

          <button type="submit" className="auth-submit-action" disabled={submitting}>
            <span>{submitting ? 'Updating Password...' : 'Reset Password'}</span>
            <ArrowRight size={16} />
          </button>
        </form>
      </div>
    </div>
  );
};

export default ResetPassword;
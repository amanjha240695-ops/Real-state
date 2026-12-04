import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Mail, ArrowRight, ArrowLeft, AlertCircle, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import './AuthPages.css';

export const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      const res = await api.post('/auth/forgot-password', { email: email.trim() });
      setSuccess(
        res?.data?.message ||
          'Password reset instructions and OTP have been sent to your email address.'
      );
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to process reset request.');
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
          <h1 className="auth-flow-title">Forgot Password?</h1>
          <p className="auth-flow-subtitle">
            Enter your registered email address and we will send you a reset link / OTP.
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
            <label htmlFor="fp-email">Registered Email</label>
            <div className="auth-input-box">
              <Mail size={16} className="auth-input-icon" />
              <input
                id="fp-email"
                type="email"
                required
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <button type="submit" className="auth-submit-action" disabled={submitting}>
            <span>{submitting ? 'Sending Reset Link...' : 'Send Reset Instructions'}</span>
            <ArrowRight size={16} />
          </button>
        </form>

        <div className="auth-flow-footer">
          <Link to="/login" className="auth-flow-link">
            <ArrowLeft size={15} />
            <span>Back to Sign In</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
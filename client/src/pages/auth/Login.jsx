import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Building2,
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import './Login.css';

export const Login = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, user } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const redirectPath = searchParams.get('redirect');

  const getDashboardRouteByRole = (role) => {
    const normalizedRole = String(role || '').toUpperCase();
    if (normalizedRole === 'ADMIN') return '/admin/dashboard';
    if (normalizedRole === 'HOST') return '/host/dashboard';
    return '/';
  };

  // Redirect automatically if user is already logged in
  useEffect(() => {
    if (user?.role) {
      navigate(redirectPath || getDashboardRouteByRole(user.role), { replace: true });
    }
  }, [user, navigate, redirectPath]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const res = await login(email, password);
      const role = res?.role || res?.user?.role || res?.data?.user?.role;

      if (redirectPath) {
        navigate(redirectPath, { replace: true });
      } else {
        navigate(getDashboardRouteByRole(role), { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Invalid email or password');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page-wrapper">
      <div className="auth-card">
        <div className="auth-brand-header">
          <Link to="/" className="auth-logo">
            <div className="auth-logo-icon">
              <Building2 size={22} color="#174EA6" />
            </div>
            <span>RealEstate</span>
          </Link>
          <h1 className="auth-title">Welcome Back</h1>
          <p className="auth-subtitle">
            Sign in to manage your 5% escrow site visits, verified listings, and property deals.
          </p>
        </div>

        {error && (
          <div className="auth-error-banner">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="auth-input-group">
            <label htmlFor="login-email">Email Address</label>
            <div className="input-with-icon">
              <Mail size={16} className="field-icon" />
              <input
                id="login-email"
                type="email"
                required
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="auth-input-group">
            <div className="label-row">
              <label htmlFor="login-password">Password</label>
              <Link to="/forgot-password" className="forgot-link">
                Forgot password?
              </Link>
            </div>
            <div className="input-with-icon">
              <Lock size={16} className="field-icon" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="Enter your password"
                className="has-toggle-btn"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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

          <button type="submit" className="btn-primary auth-submit-btn" disabled={submitting}>
            <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
            <ArrowRight size={16} />
          </button>
        </form>

        <div className="auth-trust-note">
          <ShieldCheck size={15} color="#15966A" />
          <span>Protected by 256-bit encryption & Aadhaar KYC compliance</span>
        </div>

        <p className="auth-footer-text">
          Don't have an account?{' '}
          <Link to="/register" className="auth-switch-link">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
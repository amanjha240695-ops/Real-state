import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Building2,
  Sun,
  Moon,
  User,
  Menu,
  X,
  ShieldCheck,
  LayoutDashboard,
  CalendarCheck,
  FileCheck2,
  FileText,
  Heart,
  UserCheck,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../context/ThemeContext';
import './Navbar.css';

export const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const profileRef = useRef(null);

  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const role = String(user?.role || '').toUpperCase();
  const isHomePage = location.pathname === '/';

  // Only hide public Navbar on Admin, Host, and Agent side-panel workspaces (Keep visible on /buyer!)
  const isStaffWorkspace =
    location.pathname.startsWith('/admin') ||
    location.pathname.startsWith('/host') ||
    location.pathname.startsWith('/agent');

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const activeTheme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', activeTheme);
    document.body.classList.toggle('dark', activeTheme === 'dark');
    document.body.classList.toggle('dark-theme', activeTheme === 'dark');
  }, [theme]);

  // Close dropdown when clicking outside or changing routes
  useEffect(() => {
    setShowProfileMenu(false);
    setIsMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (isStaffWorkspace) {
    return null;
  }

  const handleThemeToggle = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', nextTheme);
    document.body.classList.toggle('dark', nextTheme === 'dark');
    document.body.classList.toggle('dark-theme', nextTheme === 'dark');
    if (typeof toggleTheme === 'function') {
      toggleTheme();
    }
  };

  const handleBecomeHost = () => {
    if (!user) {
      navigate('/login?redirect=/host/dashboard');
      return;
    }
    if (role === 'HOST' || role === 'ADMIN') {
      navigate('/host/dashboard');
    } else {
      navigate('/kyc-verification?redirect=/host/dashboard');
    }
  };

  const handleLogout = () => {
    setShowProfileMenu(false);
    try {
      if (typeof logout === 'function') logout();
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('accessToken');
      localStorage.removeItem('user');
      navigate('/login', { replace: true });
    }
  };

  return (
    <nav
      className={`app-navbar ${
        isScrolled || !isHomePage ? 'navbar-solid' : 'navbar-hero-top'
      }`}
    >
      <div className="navbar-container">
        {/* Brand Logo */}
        <Link to="/" className="navbar-logo">
          <div className="logo-icon-wrap">
            <Building2 size={24} className="brand-logo-icon" />
          </div>
          <span className="logo-text">RealEstate</span>
        </Link>

        {/* Center Links */}
        <div className={`nav-center-links ${isMenuOpen ? 'is-mobile-open' : ''}`}>
          <Link to="/" className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}>
            Home
          </Link>
          <Link
            to="/properties"
            className={`nav-link ${location.pathname.startsWith('/properties') ? 'active' : ''}`}
          >
            Properties
          </Link>
          {user && (
            <Link
              to="/buyer/my-appointments"
              className={`nav-link ${
                location.pathname === '/buyer/my-appointments' ? 'active' : ''
              }`}
            >
              My Visits
            </Link>
          )}
          <Link to="/about" className={`nav-link ${location.pathname === '/about' ? 'active' : ''}`}>
            About
          </Link>
          <Link
            to="/contact"
            className={`nav-link ${location.pathname === '/contact' ? 'active' : ''}`}
          >
            Contact
          </Link>
        </div>

        {/* Right Side Actions */}
        <div className="nav-actions">
          {/* Global Theme Toggle */}
          <button
            type="button"
            className="theme-toggle-btn"
            onClick={handleThemeToggle}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {/* Role-Based Dashboard Switcher */}
          {role === 'ADMIN' ? (
            <button
              type="button"
              className="btn-primary"
              onClick={() => navigate('/admin/dashboard')}
            >
              <LayoutDashboard size={16} />
              <span>Admin Console</span>
            </button>
          ) : role === 'HOST' ? (
            <button
              type="button"
              className="btn-primary"
              onClick={() => navigate('/host/dashboard')}
            >
              <LayoutDashboard size={16} />
              <span>Host Workspace</span>
            </button>
          ) : role === 'AGENT' ? (
            <button
              type="button"
              className="btn-primary"
              onClick={() => navigate('/agent/dashboard')}
            >
              <LayoutDashboard size={16} />
              <span>Agent Portal</span>
            </button>
          ) : (
            <button type="button" className="btn-become-host" onClick={handleBecomeHost}>
              <ShieldCheck size={16} />
              <span>Become a Host</span>
            </button>
          )}

          {/* User Account / Auth Actions */}
          {user ? (
            <div className="profile-wrapper" ref={profileRef}>
              <button
                type="button"
                className="profile-btn"
                onClick={() => setShowProfileMenu((prev) => !prev)}
                aria-expanded={showProfileMenu}
              >
                <div className="avatar-placeholder">
                  {user.name ? user.name.charAt(0).toUpperCase() : <User size={18} />}
                </div>
                <span className="profile-name">{user.name?.split(' ')[0] || 'User'}</span>
              </button>

              {showProfileMenu && (
                <div className="profile-dropdown">
                  <div className="dropdown-user-info">
                    <p className="dd-name">{user.name}</p>
                    <p className="dd-email">{user.email}</p>
                    <span className="role-tag">{role || 'BUYER'}</span>
                  </div>

                  <hr className="dropdown-divider" />

                  {/* Buyer Hub Items directly inside Profile Dropdown */}
                  <Link
                    to="/buyer/dashboard"
                    className="dropdown-item"
                    onClick={() => setShowProfileMenu(false)}
                  >
                    <LayoutDashboard size={15} className="dropdown-item-icon" />
                    <span>Buyer Overview</span>
                  </Link>
                  <Link
                    to="/buyer/my-appointments"
                    className="dropdown-item"
                    onClick={() => setShowProfileMenu(false)}
                  >
                    <CalendarCheck size={15} className="dropdown-item-icon" />
                    <span>My Site Visits</span>
                  </Link>
                  <Link
                    to="/buyer/my-deals"
                    className="dropdown-item"
                    onClick={() => setShowProfileMenu(false)}
                  >
                    <FileCheck2 size={15} className="dropdown-item-icon" />
                    <span>Locked Deals</span>
                  </Link>
                  <Link
                    to="/buyer/my-agreements"
                    className="dropdown-item"
                    onClick={() => setShowProfileMenu(false)}
                  >
                    <FileText size={15} className="dropdown-item-icon" />
                    <span>Legal Agreements</span>
                  </Link>
                  <Link
                    to="/buyer/saved-properties"
                    className="dropdown-item"
                    onClick={() => setShowProfileMenu(false)}
                  >
                    <Heart size={15} className="dropdown-item-icon" />
                    <span>Saved Properties</span>
                  </Link>
                  <Link
                    to="/buyer/profile"
                    className="dropdown-item"
                    onClick={() => setShowProfileMenu(false)}
                  >
                    <UserCheck size={15} className="dropdown-item-icon" />
                    <span>My Profile &amp; KYC</span>
                  </Link>

                  {(role === 'HOST' || role === 'ADMIN') && (
                    <>
                      <hr className="dropdown-divider" />
                      <Link
                        to="/host/dashboard"
                        className="dropdown-item"
                        onClick={() => setShowProfileMenu(false)}
                      >
                        <Building2 size={15} className="dropdown-item-icon" />
                        <span>Host Dashboard</span>
                      </Link>
                    </>
                  )}
                  {(role === 'AGENT' || role === 'ADMIN') && (
                    <Link
                      to="/agent/dashboard"
                      className="dropdown-item"
                      onClick={() => setShowProfileMenu(false)}
                    >
                      <ShieldCheck size={15} className="dropdown-item-icon" />
                      <span>Agent Portal</span>
                    </Link>
                  )}
                  {role === 'ADMIN' && (
                    <Link
                      to="/admin/dashboard"
                      className="dropdown-item"
                      onClick={() => setShowProfileMenu(false)}
                    >
                      <LayoutDashboard size={15} className="dropdown-item-icon" />
                      <span>Admin Dashboard</span>
                    </Link>
                  )}

                  <hr className="dropdown-divider" />
                  <button
                    type="button"
                    className="dropdown-item logout-btn"
                    onClick={handleLogout}
                  >
                    <LogOut size={16} />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="auth-btns">
              <Link to="/login" className="btn-link">
                Sign In
              </Link>
              <Link to="/register" className="btn-primary">
                Register
              </Link>
            </div>
          )}

          {/* Mobile Menu Button */}
          <button
            type="button"
            className="mobile-menu-trigger"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
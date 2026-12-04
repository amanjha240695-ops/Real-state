import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Sun, Moon, Calculator, ShieldCheck, User, Globe } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../context/ThemeContext';
import './Topbar.css';

export const Topbar = ({ isAccountraOpen, onToggleAccountra }) => {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const role = String(user?.role || 'BUYER').toUpperCase();

  useEffect(() => {
    const activeTheme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', activeTheme);
    document.body.classList.toggle('dark', activeTheme === 'dark');
    document.body.classList.toggle('dark-theme', activeTheme === 'dark');
  }, [theme]);

  const handleThemeSwitch = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', nextTheme);
    document.body.classList.toggle('dark', nextTheme === 'dark');
    document.body.classList.toggle('dark-theme', nextTheme === 'dark');
    if (typeof toggleTheme === 'function') {
      toggleTheme();
    }
  };

  return (
    <header className="workspace-topbar">
      <div className="topbar-left">
        <span className="topbar-role-pill">
          <ShieldCheck size={14} />
          <span>{role} WORKSPACE</span>
        </span>
        <span className="topbar-greeting">
          Welcome back, <strong>{user?.name || 'Member'}</strong>
        </span>
      </div>

      <div className="topbar-right">
        <Link to="/properties" className="topbar-action-btn" title="Browse Public Website">
          <Globe size={15} />
          <span>Website</span>
        </Link>

        {(role === 'HOST' || role === 'ADMIN') && (
          <button
            type="button"
            className={`topbar-action-btn ${isAccountraOpen ? 'is-active' : ''}`}
            onClick={onToggleAccountra}
          >
            <Calculator size={16} />
            <span>{isAccountraOpen ? 'Close Accountra' : 'TDS / GST Calculator'}</span>
          </button>
        )}

        <button
          type="button"
          className="topbar-icon-btn"
          onClick={handleThemeSwitch}
          title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
        >
          {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        </button>

        <div className="topbar-user-chip">
          <div className="topbar-avatar">
            {user?.name ? user.name.charAt(0).toUpperCase() : <User size={16} />}
          </div>
          <div className="topbar-user-meta">
            <span className="topbar-user-name">{user?.name || 'User'}</span>
            <span className="topbar-user-role">{role}</span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Topbar;
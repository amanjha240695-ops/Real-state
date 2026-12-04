import React, { useState, useEffect } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  PlusCircle,
  CalendarCheck,
  IndianRupee,
  Users,
  UserCheck,
  ShieldCheck,
  FileCheck2,
  Star,
  MessageSquareWarning,
  Archive,
  Settings,
  Calculator,
  Briefcase,
  Handshake,
  Heart,
  FileText,
  Link2,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import api from '../../services/api';
import './Sidebar.css';

const MENU_CONFIG = {
  HOST: [
    { to: '/host/dashboard', label: 'Overview & Funnel', icon: LayoutDashboard },
    { to: '/host/my-properties', label: 'My Properties (8 Max)', icon: Building2 },
    { to: '/host/add-property', label: 'Add New Property', icon: PlusCircle },
    { to: '/host/appointments', label: 'Site Visits & Escrow', icon: CalendarCheck },
    { to: '/host/earnings', label: 'Field Agents & Payouts', icon: Briefcase, badgeKey: 'HOST_AGENTS' },
    { to: '/host/leads', label: 'Buyer Leads', icon: Users },
    { to: '/host/profile', label: 'Host Profile & KYC', icon: UserCheck },
  ],
  ADMIN: [
    { to: '/admin/dashboard', label: 'Sales & Accounts Chart', icon: LayoutDashboard },
    { to: '/admin/properties', label: 'Properties & Approvals', icon: Building2 },
    { to: '/admin/deals', label: 'Deal Vault & Legal PDFs', icon: FileCheck2 },
    { to: '/admin/disputes', label: 'Chat Privacy & Disputes', icon: MessageSquareWarning },
    { to: '/admin/reviews', label: 'Host & Buyer Reviews', icon: Star },
    { to: '/admin/agents', label: 'Field Agents & Payouts', icon: Briefcase, badgeKey: 'ADMIN_AGENTS' },
    { to: '/admin/commissions', label: 'Escrow & Commissions', icon: IndianRupee },
    { to: '/admin/audit-logs', label: 'Deleted History & Logs', icon: Archive },
    { to: '/admin/settings', label: 'Invites & Settings', icon: Settings },
  ],
  AGENT: [
    { to: '/agent/dashboard', label: 'Agent Overview & Host', icon: LayoutDashboard },
    { to: '/agent/leads', label: 'Assigned Leads', icon: Users },
    { to: '/agent/appointments', label: 'Site Visits', icon: CalendarCheck },
    { to: '/agent/negotiations', label: 'Negotiations', icon: Handshake },
    { to: '/agent/deals', label: 'Closed Deals & Payouts', icon: IndianRupee },
    { to: '/agent/profile', label: 'Agent Profile', icon: UserCheck },
  ],
  BUYER: [
    { to: '/buyer/dashboard', label: 'Buyer Overview', icon: LayoutDashboard },
    { to: '/buyer/my-appointments', label: 'My Site Visits', icon: CalendarCheck },
    { to: '/buyer/my-deals', label: 'Locked Deals', icon: FileCheck2 },
    { to: '/buyer/my-agreements', label: 'Legal Agreements', icon: FileText },
    { to: '/buyer/saved-properties', label: 'Saved Properties', icon: Heart },
    { to: '/buyer/profile', label: 'My Profile & KYC', icon: UserCheck },
  ],
};

export const Sidebar = ({
  isCollapsed,
  onToggleCollapse,
  isAccountraOpen,
  onToggleAccountra,
}) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [agentCount, setAgentCount] = useState(0);

  const role = String(user?.role || 'BUYER').toUpperCase();
  const navItems = MENU_CONFIG[role] || MENU_CONFIG.BUYER;

  useEffect(() => {
    if (role !== 'HOST' && role !== 'ADMIN') return;
    let active = true;

    api
      .get('/invites/team-agents')
      .then((res) => {
        if (!active) return;
        const payload = res?.data?.data || res?.data || res || {};
        const list = Array.isArray(payload?.agents)
          ? payload.agents
          : Array.isArray(payload)
          ? payload
          : [];
        setAgentCount(list.length);
      })
      .catch(() => null);

    return () => {
      active = false;
    };
  }, [role]);

  const handleSignOut = () => {
    try {
      if (typeof logout === 'function') {
        logout();
      }
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('accessToken');
      localStorage.removeItem('user');
      navigate('/login', { replace: true });
    }
  };

  return (
    <aside className={`workspace-sidebar ${isCollapsed ? 'is-collapsed' : ''}`}>
      <div className="sidebar-header">
        {!isCollapsed && (
          <Link to="/" className="sidebar-brand" style={{ color: 'var(--brand-primary, #174EA6)' }}>
            <ShieldCheck size={20} />
            <span>
              {role === 'ADMIN'
                ? 'Admin Governance'
                : role === 'HOST'
                ? 'Host Console'
                : role === 'AGENT'
                ? 'Agent Portal'
                : 'Buyer Hub'}
            </span>
          </Link>
        )}

        <button
          type="button"
          className="sidebar-toggle-btn"
          onClick={onToggleCollapse}
          title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          {isCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>
      </div>

      <nav className="sidebar-menu">
        {navItems.map((item) => {
          const IconComponent = item.icon;
          const badgeText =
            item.badgeKey === 'HOST_AGENTS'
              ? `${agentCount}/5`
              : item.badgeKey === 'ADMIN_AGENTS'
              ? `${agentCount}`
              : '';

          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? 'is-active' : ''}`
              }
              title={isCollapsed ? item.label : ''}
            >
              <IconComponent size={18} className="sidebar-link-icon" />
              {!isCollapsed && (
                <span
                  className="sidebar-link-text"
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}
                >
                  <span>{item.label}</span>
                  {badgeText && (
                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        padding: '0.1rem 0.45rem',
                        borderRadius: '999px',
                        background: 'rgba(21, 150, 106, 0.14)',
                        color: '#15966A',
                      }}
                    >
                      {badgeText}
                    </span>
                  )}
                </span>
              )}
            </NavLink>
          );
        })}

        {(role === 'HOST' || role === 'ADMIN') && (
          <>
            <div className="sidebar-divider" />
            <button
              type="button"
              className={`sidebar-link sidebar-calc-btn ${
                isAccountraOpen ? 'is-calc-active' : ''
              }`}
              onClick={onToggleAccountra}
              title={isCollapsed ? 'Accountra Calculators' : ''}
            >
              <Calculator size={18} className="sidebar-link-icon" />
              {!isCollapsed && (
                <span className="sidebar-link-text">Accountra Calculators</span>
              )}
            </button>
          </>
        )}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-divider" />

        {(role === 'ADMIN' || role === 'HOST') && (
          <Link
            to={role === 'ADMIN' ? '/admin/settings' : '/host/earnings'}
            className="sidebar-link"
            title={isCollapsed ? 'Share Invite Link' : ''}
          >
            <Link2 size={18} className="sidebar-link-icon" />
            {!isCollapsed && (
              <span className="sidebar-link-text">
                {role === 'ADMIN'
                  ? `Share Role Invite (${agentCount} Agents)`
                  : `Invite Agent (${agentCount}/5)`}
              </span>
            )}
          </Link>
        )}

        <button
          type="button"
          className="sidebar-link sidebar-logout-btn"
          onClick={handleSignOut}
          title={isCollapsed ? 'Sign Out' : ''}
        >
          <LogOut size={18} className="sidebar-link-icon" />
          {!isCollapsed && <span className="sidebar-link-text">Sign Out</span>}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
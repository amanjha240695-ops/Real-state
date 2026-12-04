import React, { useState, useEffect } from 'react';
import {
  Save,
  RotateCcw,
  Link2,
  Copy,
  Check,
  Share2,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { createRoleInviteLink } from '../../utils/inviteLinks';
import './AdminWorkspace.css';

const STORAGE_KEY = 'platform_governance_settings';

const DEFAULT_SETTINGS = {
  escrowPercent: '5',
  agentCommissionPercent: '1',
  slaHours: '48',
  maxHostListings: '2',
  legalDeedFee: '2499',
  stage1MaxTranche: '50000',
};

export const AdminSettings = () => {
  const { user } = useAuth();
  const [settings, setSettings] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      return saved ? { ...DEFAULT_SETTINGS, ...saved } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState('');

  // One-Time Role Invite Link Generator State
  const [inviteRole, setInviteRole] = useState('AGENT'); // 'BUYER' | 'HOST' | 'AGENT'
  const [inviteMinutes, setInviteMinutes] = useState('30');
  const [generatedInvite, setGeneratedInvite] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api
      .get('/admin/settings')
      .then((res) => {
        const remote = res?.data?.data || res?.data;
        if (remote && typeof remote === 'object') {
          setSettings((prev) => ({ ...prev, ...remote }));
        }
      })
      .catch(() => null);
  }, []);

  const handleChange = (field, value) => {
    setSettings((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      localStorage.setItem(
        'platform_agent_commission_rate',
        String(settings.agentCommissionPercent || '1')
      );

      await api.put('/admin/settings', settings).catch(() => null);
      setSavedBanner(
        `Governance rules saved! (${settings.escrowPercent}% Escrow • ${settings.agentCommissionPercent}% Agent Slab • ${settings.slaHours}h SLA)`
      );
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    setSettings(DEFAULT_SETTINGS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_SETTINGS));
    localStorage.setItem('platform_agent_commission_rate', DEFAULT_SETTINGS.agentCommissionPercent);
    setSavedBanner('Governance rules restored to platform defaults.');
  };

  const handleGenerateInvite = async () => {
    const invite = createRoleInviteLink({
      targetRole: inviteRole,
      invitedById: user?._id || user?.id || 'ADMIN',
      invitedByName: user?.name || 'Platform Admin',
      commissionRate: Number(settings.agentCommissionPercent) || 1,
      expiresInMinutes: Number(inviteMinutes) || 30,
    });

    await api
      .post('/invites/create', {
        token: invite.token,
        targetRole: invite.targetRole,
        expiresAt: invite.expiresAt,
        commissionRate: invite.commissionRate,
      })
      .catch(() => null);

    setGeneratedInvite(invite);
    setCopied(false);
    setSavedBanner(
      `One-time ${invite.targetRole} invite link generated (valid for ${inviteMinutes} mins, single-use only).`
    );
  };

  const handleCopyInvite = async () => {
    if (!generatedInvite?.url) return;
    try {
      await navigator.clipboard.writeText(generatedInvite.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      alert(generatedInvite.url);
    }
  };

  const handleShareWhatsApp = () => {
    if (!generatedInvite?.url) return;
    const msg = encodeURIComponent(
      `You are invited to join RealEstate as a verified ${generatedInvite.targetRole}. This one-time onboarding link expires in ${inviteMinutes} minutes:\n${generatedInvite.url}`
    );
    window.open(`https://wa.me/?text=${msg}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="admin-module-page">
      <div className="admin-module-header">
        <div>
          <h1 className="admin-module-title">Platform Governance & Role Invites</h1>
          <p className="admin-module-subtitle">
            Generate single-use, time-limited onboarding links for User, Host, or Agent roles and
            manage platform escrow rules.
          </p>
        </div>

        <button
          type="button"
          className="admin-btn-outline"
          onClick={handleResetDefaults}
          disabled={saving}
        >
          <RotateCcw size={15} />
          <span>Reset Defaults</span>
        </button>
      </div>

      {savedBanner && <div className="admin-banner is-success">{savedBanner}</div>}

      {/* SECTION 1: ONE-TIME SHAREABLE ROLE INVITE LINKS */}
      <div className="admin-panel-card" style={{ marginBottom: '1.25rem' }}>
        <div className="admin-item-badges" style={{ marginBottom: '0.75rem' }}>
          <span className="admin-pill is-blue">
            <Link2 size={12} /> SINGLE-USE ONBOARDING INVITES
          </span>
          <span className="admin-pill is-amber">
            <Clock size={12} /> AUTO-EXPIRES & ONE-TIME ONLY
          </span>
        </div>

        <h3 className="admin-item-title">Generate Shareable Role Onboarding Link</h3>
        <p className="admin-module-subtitle" style={{ marginBottom: '1rem' }}>
          Select the target role and expiry window. Once opened and registered by one user, the
          link permanently invalidates.
        </p>

        <div className="admin-settings-grid">
          <div className="admin-setting-field">
            <label htmlFor="invite-role-select">Target Account Role</label>
            <select
              id="invite-role-select"
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value)}
            >
              <option value="AGENT">Field Agent (AGENT — Invite Only)</option>
              <option value="HOST">Property Owner / Host (HOST)</option>
              <option value="BUYER">Property Buyer / User (BUYER)</option>
            </select>
          </div>

          <div className="admin-setting-field">
            <label htmlFor="invite-expiry-select">Link Validity Window</label>
            <select
              id="invite-expiry-select"
              value={inviteMinutes}
              onChange={(e) => setInviteMinutes(e.target.value)}
            >
              <option value="15">15 Minutes (Strict)</option>
              <option value="20">20 Minutes</option>
              <option value="30">30 Minutes</option>
              <option value="60">1 Hour (60 Minutes)</option>
            </select>
          </div>
        </div>

        <div className="admin-inline-actions" style={{ marginTop: '1rem' }}>
          <button type="button" className="admin-btn-primary" onClick={handleGenerateInvite}>
            <ShieldCheck size={15} />
            <span>Generate One-Time {inviteRole} Link</span>
          </button>
        </div>

        {generatedInvite && (
          <div className="admin-secret-box" style={{ marginTop: '1rem' }}>
            <div style={{ flex: 1, minWidth: '220px' }}>
              <div className="admin-item-badges">
                <span className="admin-pill is-green">
                  Role: {generatedInvite.targetRole}
                </span>
                <span>
                  Expires at{' '}
                  {new Date(generatedInvite.expiresAt).toLocaleTimeString('en-IN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
              <input
                type="text"
                readOnly
                value={generatedInvite.url}
                style={{ width: '100%', marginTop: '0.4rem' }}
                onFocus={(e) => e.target.select()}
              />
            </div>

            <div className="admin-inline-actions">
              <button type="button" className="admin-btn-outline" onClick={handleCopyInvite}>
                {copied ? <Check size={14} /> : <Copy size={14} />}
                <span>{copied ? 'Copied!' : 'Copy Link'}</span>
              </button>

              <button type="button" className="admin-btn-success" onClick={handleShareWhatsApp}>
                <Share2 size={14} />
                <span>Share on WhatsApp</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* SECTION 2: PLATFORM GOVERNANCE PARAMETERS */}
      <form className="admin-panel-card" onSubmit={handleSave}>
        <h3 className="admin-item-title" style={{ marginBottom: '0.9rem' }}>
          Escrow, Commission & SLA Rules
        </h3>

        <div className="admin-settings-grid">
          <div className="admin-setting-field">
            <label htmlFor="set-escrow">Escrow Token Commitment (% Each Party)</label>
            <input
              id="set-escrow"
              type="number"
              min="1"
              max="20"
              step="0.5"
              value={settings.escrowPercent}
              onChange={(e) => handleChange('escrowPercent', e.target.value)}
            />
          </div>

          <div className="admin-setting-field">
            <label htmlFor="set-agent-rate">Default Field Agent Commission (%)</label>
            <input
              id="set-agent-rate"
              type="number"
              min="0.5"
              max="10"
              step="0.25"
              value={settings.agentCommissionPercent}
              onChange={(e) => handleChange('agentCommissionPercent', e.target.value)}
            />
          </div>

          <div className="admin-setting-field">
            <label htmlFor="set-sla">Approval & Legal Deed SLA (Hours)</label>
            <input
              id="set-sla"
              type="number"
              min="12"
              max="168"
              value={settings.slaHours}
              onChange={(e) => handleChange('slaHours', e.target.value)}
            />
          </div>

          <div className="admin-setting-field">
            <label htmlFor="set-cap">Max Active Listings per Host</label>
            <input
              id="set-cap"
              type="number"
              min="1"
              max="25"
              value={settings.maxHostListings}
              onChange={(e) => handleChange('maxHostListings', e.target.value)}
            />
          </div>

          <div className="admin-setting-field">
            <label htmlFor="set-fee">Legal Paperwork Service Fee (INR)</label>
            <input
              id="set-fee"
              type="number"
              min="0"
              value={settings.legalDeedFee}
              onChange={(e) => handleChange('legalDeedFee', e.target.value)}
            />
          </div>

          <div className="admin-setting-field">
            <label htmlFor="set-tranche">Stage-1 Site Visit Max Cap (INR)</label>
            <input
              id="set-tranche"
              type="number"
              min="5000"
              step="1000"
              value={settings.stage1MaxTranche}
              onChange={(e) => handleChange('stage1MaxTranche', e.target.value)}
            />
          </div>
        </div>

        <div className="admin-item-actions" style={{ marginTop: '1.25rem' }}>
          <button type="submit" className="admin-btn-primary" disabled={saving}>
            <Save size={15} />
            <span>{saving ? 'Saving...' : 'Save Governance Rules'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default AdminSettings;
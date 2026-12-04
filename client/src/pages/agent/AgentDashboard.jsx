import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  CalendarCheck,
  Handshake,
  FileCheck2,
  IndianRupee,
  ArrowRight,
  RefreshCw,
  Globe,
  ShieldCheck,
  UserCheck,
  Phone,
  Mail,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import api from '../../services/api';
import './AgentWorkspace.css';

const HOST_SETTLEMENT_KEY = 'host_agent_settlements_v1';

export const AgentDashboard = () => {
  const { user } = useAuth();
  const [leads, setLeads] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [deals, setDeals] = useState([]);
  const [hiringHost, setHiringHost] = useState(null);
  const [syncedRate, setSyncedRate] = useState(null);
  const [loading, setLoading] = useState(true);

  const commissionRate = useMemo(() => {
    if (Number(syncedRate) > 0) return Number(syncedRate);
    const profileRate = Number(user?.commissionRate || user?.agentProfile?.commissionRate);
    if (profileRate > 0) return profileRate;

    const savedGlobal = Number(localStorage.getItem('platform_agent_commission_rate'));
    return savedGlobal > 0 ? savedGlobal : 1;
  }, [user, syncedRate]);

  const loadAgentSummary = useCallback(async () => {
    try {
      setLoading(true);
      const [hostRes, leadsRes, aptRes, dealsRes] = await Promise.all([
        api.get('/invites/my-host').catch(() => ({ data: null })),
        api.get('/leads').catch(() => ({ data: [] })),
        api.get('/appointments').catch(() => ({ data: [] })),
        api.get('/deals').catch(() => ({ data: [] })),
      ]);

      const hostPayload = hostRes?.data?.data || hostRes?.data || hostRes;
      if (hostPayload?.hiringHost) {
        setHiringHost(hostPayload.hiringHost);
      } else if (user?.assignedHostId && typeof user.assignedHostId === 'object') {
        setHiringHost(user.assignedHostId);
      }
      if (Number(hostPayload?.commissionRate) > 0) {
        setSyncedRate(Number(hostPayload.commissionRate));
      }

      const lData = leadsRes?.data?.data || leadsRes?.data || leadsRes || [];
      const aData =
        aptRes?.data?.data?.appointments ||
        aptRes?.data?.appointments ||
        aptRes?.data?.data ||
        aptRes?.data ||
        aptRes ||
        [];
      const dData = dealsRes?.data?.data || dealsRes?.data || dealsRes || [];

      const safeAppointments = Array.isArray(aData) ? aData : [];
      const safeDeals = Array.isArray(dData) ? dData : [];

      setLeads(Array.isArray(lData) ? lData : []);
      setAppointments(safeAppointments);

      if (safeDeals.length > 0) {
        setDeals(safeDeals);
      } else {
        setDeals(
          safeAppointments.filter((a) =>
            ['DEAL_LOCKED', 'COMPLETED', 'SOLD'].includes(String(a.status || '').toUpperCase())
          )
        );
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadAgentSummary();
  }, [loadAgentSummary]);

  const formatINR = (val) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);

  const commissionStats = useMemo(() => {
    let totalEarned = 0;
    let settledAmount = 0;
    let settlementMap = {};

    try {
      settlementMap = JSON.parse(localStorage.getItem(HOST_SETTLEMENT_KEY) || '{}');
    } catch {
      settlementMap = {};
    }

    deals.forEach((deal) => {
      const propPrice =
        Number(deal.property?.totalPrice || deal.totalPrice || deal.dealValue) || 0;
      const rate = Number(deal.agentCommissionRate) || commissionRate;
      const explicitCommission = Number(deal.agentCommissionEarned || deal.commissionAmount);
      const earned =
        explicitCommission > 0 ? explicitCommission : Math.round((propPrice * rate) / 100);

      totalEarned += earned;
      if (settlementMap[deal._id] || deal.agentSettlement) {
        settledAmount += earned;
      }
    });

    return {
      totalEarned,
      settledAmount,
      pendingAmount: Math.max(0, totalEarned - settledAmount),
    };
  }, [deals, commissionRate]);

  return (
    <div className="agent-module-page">
      <div className="agent-module-header">
        <div>
          <h1 className="agent-module-title">Field Agent Operations Overview</h1>
          <p className="agent-module-subtitle">
            <ShieldCheck size={14} style={{ verticalAlign: 'middle' }} /> Invite-Verified Agent •
            Commission Slab: <strong>{commissionRate}%</strong> per closed deal • Settled:{' '}
            <strong>{formatINR(commissionStats.settledAmount)}</strong> | Pending:{' '}
            <strong>{formatINR(commissionStats.pendingAmount)}</strong>
          </p>
        </div>

        <button
          type="button"
          className="agent-btn-outline"
          onClick={loadAgentSummary}
          disabled={loading}
        >
          <RefreshCw size={15} />
          <span>{loading ? 'Syncing...' : 'Refresh Data'}</span>
        </button>
      </div>

      {/* HIRING HOST & ASSIGNMENT CARD */}
      <div className="agent-panel-card" style={{ marginBottom: '1.25rem' }}>
        <div className="agent-panel-top" style={{ marginBottom: '0.45rem' }}>
          <h2>
            <UserCheck size={18} /> Hired & Assigned Property Host
          </h2>
        </div>

        {hiringHost ? (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '1.25rem',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <strong style={{ fontSize: '1.05rem' }}>{hiringHost.name}</strong>
              <div style={{ fontSize: '0.88rem', marginTop: '0.25rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                {hiringHost.phone && (
                  <span>
                    <Phone size={13} style={{ verticalAlign: 'middle' }} /> {hiringHost.phone}
                  </span>
                )}
                {hiringHost.email && (
                  <span>
                    <Mail size={13} style={{ verticalAlign: 'middle' }} /> {hiringHost.email}
                  </span>
                )}
              </div>
            </div>

            <div style={{ fontSize: '0.88rem' }}>
              Agreed Commission Rate: <strong>{commissionRate}%</strong> per closed deal
            </div>
          </div>
        ) : (
          <p className="agent-module-subtitle" style={{ margin: 0 }}>
            Platform Direct Field Coordinator • Commission Slab: <strong>{commissionRate}%</strong>
          </p>
        )}
      </div>

      <div className="agent-kpi-grid">
        <div className="agent-kpi-card">
          <div className="agent-kpi-icon is-blue">
            <Users size={20} />
          </div>
          <div>
            <span className="agent-kpi-label">Assigned Buyer Leads</span>
            <strong className="agent-kpi-value">{leads.length}</strong>
          </div>
        </div>

        <div className="agent-kpi-card">
          <div className="agent-kpi-icon is-amber">
            <CalendarCheck size={20} />
          </div>
          <div>
            <span className="agent-kpi-label">Coordinated Site Visits</span>
            <strong className="agent-kpi-value">{appointments.length}</strong>
          </div>
        </div>

        <div className="agent-kpi-card">
          <div className="agent-kpi-icon is-green">
            <FileCheck2 size={20} />
          </div>
          <div>
            <span className="agent-kpi-label">Closed Property Deals</span>
            <strong className="agent-kpi-value">{deals.length}</strong>
          </div>
        </div>

        <div className="agent-kpi-card">
          <div className="agent-kpi-icon is-green">
            <IndianRupee size={20} />
          </div>
          <div>
            <span className="agent-kpi-label">
              Total Commission ({commissionRate}% Slab)
            </span>
            <strong className="agent-kpi-value">
              {formatINR(commissionStats.totalEarned)}
            </strong>
          </div>
        </div>
      </div>

      <div className="agent-panel-card">
        <div className="agent-panel-top">
          <h2>
            <Handshake size={18} /> Quick Workspace & Marketplace Access
          </h2>
        </div>

        <div className="agent-item-actions">
          <Link to="/agent/leads" className="agent-btn-primary">
            <span>View Assigned Leads</span>
            <ArrowRight size={15} />
          </Link>
          <Link to="/agent/appointments" className="agent-btn-outline">
            <span>Manage Site Visits</span>
          </Link>
          <Link to="/agent/negotiations" className="agent-btn-outline">
            <span>Active Negotiations</span>
          </Link>
          <Link to="/agent/deals" className="agent-btn-outline">
            <span>Deal History & Payouts</span>
          </Link>
          <Link to="/properties" className="agent-btn-outline">
            <Globe size={15} />
            <span>Browse Live Website</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AgentDashboard;
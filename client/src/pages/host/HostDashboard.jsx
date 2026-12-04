import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee,
  Clock,
  Lock,
  TrendingUp,
  AlertCircle,
  PlusCircle,
  Building2,
  Users,
  Phone,
  Mail,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import propertyService from '../../features/properties/propertyService';
import appointmentService from '../../features/appointments/appointmentService';
import Loader from '../../components/common/Loader';
import api from '../../services/api';
import './HostWorkspace.css';

export const HostDashboard = () => {
  const { user } = useAuth();
  const [selectedPropertyId, setSelectedPropertyId] = useState('ALL');
  const [myProperties, setMyProperties] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [myAgents, setMyAgents] = useState([]);
  const [loading, setLoading] = useState(true);

  const currentUserId = String(user?._id || user?.id || '');

  const loadOverview = useCallback(async () => {
    try {
      setLoading(true);
      const [propRes, aptRes, teamRes] = await Promise.all([
        propertyService.getAllProperties({ status: '', limit: 100 }),
        appointmentService.getHostRequests().catch(() => ({ data: [] })),
        api.get('/invites/team-agents').catch(() => ({ data: { agents: [] } })),
      ]);

      const allProps = propRes?.data?.properties || propRes?.properties || [];
      const hostProps = currentUserId
        ? allProps.filter((p) => String(p.host?._id || p.host || '') === currentUserId)
        : allProps;
      setMyProperties(hostProps);

      const aptList = aptRes?.data?.appointments || aptRes?.appointments || aptRes?.data || [];
      setAppointments(Array.isArray(aptList) ? aptList : []);

      const payload = teamRes?.data?.data || teamRes?.data || teamRes || {};
      const agentsList = Array.isArray(payload?.agents)
        ? payload.agents
        : Array.isArray(payload)
        ? payload
        : [];
      setMyAgents(agentsList.slice(0, 5));
    } finally {
      setLoading(false);
    }
  }, [currentUserId]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const formatINR = (val) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);

  const activePropertiesCount = myProperties.filter(
    (p) => !['SOLD', 'DELISTED', 'ARCHIVED'].includes(String(p.status || '').toUpperCase())
  ).length;

  const scopedProperties =
    selectedPropertyId === 'ALL'
      ? myProperties
      : myProperties.filter((p) => String(p._id) === String(selectedPropertyId));

  const scopedAppointments =
    selectedPropertyId === 'ALL'
      ? appointments
      : appointments.filter(
          (a) => String(a.property?._id || a.property || '') === String(selectedPropertyId)
        );

  const pendingApprovals = scopedAppointments.filter(
    (a) => a.status === 'PENDING_HOST_APPROVAL'
  );

  const urgentSlaCount = useMemo(() => {
    const now = Date.now();
    return pendingApprovals.filter((a) => {
      if (!a.hostApprovalDeadline) return false;
      const msLeft = new Date(a.hostApprovalDeadline).getTime() - now;
      return msLeft > 0 && msLeft <= 12 * 60 * 60 * 1000;
    }).length;
  }, [pendingApprovals]);

  const confirmedCount = scopedAppointments.filter((a) =>
    ['CONFIRMED', 'DEAL_LOCK_PENDING_BUYER', 'DEAL_LOCKED'].includes(a.status)
  ).length;

  const lockedCount = scopedAppointments.filter((a) => a.status === 'DEAL_LOCKED').length;

  const totalValuation = scopedProperties.reduce(
    (sum, p) => sum + (Number(p.totalPrice) || 0),
    0
  );

  const totalEscrow = scopedAppointments.reduce((sum, a) => {
    if (['CONFIRMED', 'DEAL_LOCK_PENDING_BUYER', 'DEAL_LOCKED'].includes(a.status)) {
      return sum + (a.hostPayment?.paidAmount || 0);
    }
    return sum;
  }, 0);

  const totalReq = scopedAppointments.length;
  const confirmedPct = totalReq > 0 ? Math.round((confirmedCount / totalReq) * 100) : 0;
  const lockedPct = totalReq > 0 ? Math.round((lockedCount / totalReq) * 100) : 0;

  if (loading) {
    return (
      <div className="host-module-page">
        <Loader
          text="Loading Owner Control Overview..."
          subtext="Syncing portfolio valuation, escrow & field agents"
        />
      </div>
    );
  }

  return (
    <div className="host-module-page">
      <div className="host-module-header">
        <div>
          <h1 className="host-module-title">Owner Control Overview</h1>
          <p className="host-module-subtitle">
            Track combined valuation, 48-hour visit SLA alerts, and your assigned Field Agents.
          </p>
        </div>

        <div className="host-scope-selector">
          <label htmlFor="overview-scope-select">Property Scope:</label>
          <select
            id="overview-scope-select"
            value={selectedPropertyId}
            onChange={(e) => setSelectedPropertyId(e.target.value)}
          >
            <option value="ALL">All Properties ({activePropertiesCount}/8 Active)</option>
            {myProperties.map((prop, idx) => (
              <option key={prop._id} value={prop._id}>
                Property {idx + 1}: {prop.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {urgentSlaCount > 0 && (
        <div className="host-banner is-danger">
          <span>
            <Clock size={16} /> Urgent: {urgentSlaCount} visit request(s) expire in under 12 hours!
          </span>
          <Link to="/host/appointments" className="host-btn-primary">
            Respond Now
          </Link>
        </div>
      )}

      {user && !user.kyc?.isVerified && (
        <div className="host-banner is-warning">
          <span>
            <AlertCircle size={16} /> Identity KYC pending — required before publishing listings.
          </span>
          <Link to="/kyc-verification?redirect=/host/dashboard" className="host-btn-outline">
            Verify KYC
          </Link>
        </div>
      )}

      <div className="host-kpi-grid">
        <div className="host-kpi-card">
          <div className="host-kpi-icon is-blue">
            <IndianRupee size={20} />
          </div>
          <div>
            <span className="host-kpi-label">Portfolio Valuation</span>
            <strong className="host-kpi-value">{formatINR(totalValuation)}</strong>
          </div>
        </div>

        <div className="host-kpi-card">
          <div className="host-kpi-icon is-amber">
            <Clock size={20} />
          </div>
          <div>
            <span className="host-kpi-label">Pending Visit Approvals</span>
            <strong className="host-kpi-value">{pendingApprovals.length}</strong>
          </div>
        </div>

        <div className="host-kpi-card">
          <div className="host-kpi-icon is-green">
            <Lock size={20} />
          </div>
          <div>
            <span className="host-kpi-label">Closed & Locked Deals</span>
            <strong className="host-kpi-value">{lockedCount}</strong>
          </div>
        </div>

        <div className="host-kpi-card">
          <div className="host-kpi-icon is-green">
            <Users size={20} />
          </div>
          <div>
            <span className="host-kpi-label">My Field Agents</span>
            <strong className="host-kpi-value">{myAgents.length} / 5 Hired</strong>
          </div>
        </div>
      </div>

      {/* HIRED & ASSIGNED FIELD AGENTS OVERVIEW */}
      <div className="host-panel-card" style={{ marginBottom: '1.25rem' }}>
        <div className="host-panel-top">
          <h3>
            <Users size={18} /> My Field Agents Team ({myAgents.length}/5 Slots)
          </h3>
          <Link to="/host/earnings" className="host-btn-primary">
            <span>Manage Agents & Payouts</span>
            <ArrowRight size={15} />
          </Link>
        </div>

        {myAgents.length === 0 ? (
          <p className="host-module-subtitle" style={{ margin: 0 }}>
            No Field Agents hired yet. Generate a single-use invite link from{' '}
            <Link to="/host/earnings">Earnings & Agent Team</Link> to onboard up to 5 agents.
          </p>
        ) : (
          <div className="host-table-scroll">
            <table className="host-data-table">
              <thead>
                <tr>
                  <th>Agent Name</th>
                  <th>Phone & Email</th>
                  <th>Commission Slab</th>
                  <th>Verification</th>
                </tr>
              </thead>
              <tbody>
                {myAgents.map((ag) => (
                  <tr key={ag._id}>
                    <td>
                      <strong>{ag.name}</strong>
                    </td>
                    <td>
                      <div>
                        <Phone size={12} style={{ verticalAlign: 'middle' }} />{' '}
                        {ag.phone || 'N/A'}
                      </div>
                      <small style={{ opacity: 0.8 }}>
                        <Mail size={11} style={{ verticalAlign: 'middle' }} /> {ag.email}
                      </small>
                    </td>
                    <td>
                      <strong>{ag.commissionRate || 1}%</strong> per closed deal
                    </td>
                    <td>
                      <span style={{ color: '#15966A', fontWeight: 600, fontSize: '0.84rem' }}>
                        Active Field Agent
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="host-panel-card">
        <div className="host-panel-top">
          <h3>
            <TrendingUp size={18} /> Buyer Conversion Funnel (Escrow: {formatINR(totalEscrow)})
          </h3>
          <Link to="/host/my-properties" className="host-btn-outline">
            <Building2 size={15} />
            <span>Manage Properties ({activePropertiesCount}/8)</span>
          </Link>
        </div>

        <div className="host-funnel-grid">
          <div>
            <div className="host-funnel-meta">
              <span>1. Visit Requests</span>
              <strong>{totalReq} Buyers</strong>
            </div>
            <div className="host-funnel-track">
              <div
                className="host-funnel-bar is-blue"
                style={{ width: totalReq > 0 ? '100%' : '6%' }}
              />
            </div>
          </div>

          <div>
            <div className="host-funnel-meta">
              <span>2. Confirmed Site Visits</span>
              <strong>
                {confirmedCount} ({confirmedPct}%)
              </strong>
            </div>
            <div className="host-funnel-track">
              <div
                className="host-funnel-bar is-amber"
                style={{ width: `${Math.max(confirmedPct, 6)}%` }}
              />
            </div>
          </div>

          <div>
            <div className="host-funnel-meta">
              <span>3. Deal-Locked</span>
              <strong>
                {lockedCount} ({lockedPct}%)
              </strong>
            </div>
            <div className="host-funnel-track">
              <div
                className="host-funnel-bar is-green"
                style={{ width: `${Math.max(lockedPct, 6)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {myProperties.length === 0 && (
        <div className="host-panel-card host-empty-state">
          <Building2 size={42} />
          <h3>No properties listed yet</h3>
          <p>Create your first listing with Sq. Ft. area and 5% double-escrow protection.</p>
          <Link to="/host/add-property" className="host-btn-primary">
            <PlusCircle size={16} />
            <span>Add First Property</span>
          </Link>
        </div>
      )}
    </div>
  );
};

export default HostDashboard;
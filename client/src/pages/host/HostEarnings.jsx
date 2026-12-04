import React, { useState, useEffect, useCallback } from 'react';
import {
  FileCheck2,
  IndianRupee,
  ExternalLink,
  ShieldCheck,
  Users,
  Link2,
  Copy,
  Check,
  Share2,
  CheckCircle2,
  Clock,
  Phone,
  Mail,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import appointmentService from '../../features/appointments/appointmentService';
import api from '../../services/api';
import { createRoleInviteLink } from '../../utils/inviteLinks';
import './HostWorkspace.css';

const MAX_AGENTS_PER_HOST = 5;
const HOST_SETTLEMENT_KEY = 'host_agent_settlements_v1';
const ADMIN_AGENT_PAYOUT_KEY = 'admin_agent_direct_payouts_v1';

export const HostEarnings = () => {
  const { user } = useAuth();
  const [deals, setDeals] = useState([]);
  const [myAgents, setMyAgents] = useState([]);
  const [loading, setLoading] = useState(true);

  // Host Agent-Only Invite Generator (Max 5 Agents, 1% - 2% Commission)
  const [commissionRate, setCommissionRate] = useState('1');
  const [expiryMinutes, setExpiryMinutes] = useState('20');
  const [agentInvite, setAgentInvite] = useState(null);
  const [copied, setCopied] = useState(false);
  const [banner, setBanner] = useState({ type: '', text: '' });

  // Local + Backend Settlement status map { [dealId]: { settledAt, amount, agentName } }
  const [settlementMap, setSettlementMap] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(HOST_SETTLEMENT_KEY) || '{}');
    } catch {
      return {};
    }
  });

  const [directPayouts, setDirectPayouts] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(ADMIN_AGENT_PAYOUT_KEY) || '{}');
    } catch {
      return {};
    }
  });

  const currentHostId = String(user?._id || user?.id || '');

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [reqRes, teamRes] = await Promise.all([
        appointmentService.getHostRequests().catch(() => ({ data: [] })),
        api.get('/invites/team-agents').catch(() => ({ data: { agents: [] } })),
      ]);

      const dList = reqRes?.data?.appointments || reqRes?.appointments || reqRes?.data || [];
      setDeals(Array.isArray(dList) ? dList : []);

      const payload = teamRes?.data?.data || teamRes?.data || teamRes || {};
      const agentsList = Array.isArray(payload?.agents)
        ? payload.agents
        : Array.isArray(payload)
        ? payload
        : [];

      setMyAgents(agentsList.slice(0, MAX_AGENTS_PER_HOST));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const formatINR = (val) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);

  const lockedDeals = deals.filter((d) =>
    ['DEAL_LOCKED', 'COMPLETED', 'SOLD'].includes(String(d.status || '').toUpperCase())
  );
  const activeEscrowDeals = deals.filter((d) =>
    ['CONFIRMED', 'DEAL_LOCK_PENDING_BUYER', 'DEAL_LOCKED'].includes(d.status)
  );

  const totalClosedSaleValue = lockedDeals.reduce(
    (sum, d) => sum + (Number(d.property?.totalPrice) || 0),
    0
  );
  const totalEscrowDeposited = activeEscrowDeals.reduce(
    (sum, d) => sum + (Number(d.hostPayment?.paidAmount) || 0),
    0
  );

  const handleGenerateAgentInvite = async () => {
    if (myAgents.length >= MAX_AGENTS_PER_HOST) {
      setBanner({
        type: 'is-danger',
        text: `Maximum limit reached: A Host can onboard up to ${MAX_AGENTS_PER_HOST} Field Agents.`,
      });
      return;
    }

    const rateNum = Math.min(2, Math.max(1, Number(commissionRate) || 1));

    const invite = createRoleInviteLink({
      targetRole: 'AGENT',
      invitedById: currentHostId,
      invitedByName: user?.name || 'Verified Host',
      hostId: currentHostId,
      commissionRate: rateNum,
      expiresInMinutes: Number(expiryMinutes) || 20,
    });

    await api
      .post('/invites/create', {
        token: invite.token,
        targetRole: 'AGENT',
        hostId: currentHostId,
        commissionRate: rateNum,
        expiresAt: invite.expiresAt,
      })
      .catch(() => null);

    setAgentInvite(invite);
    setCopied(false);
    setBanner({
      type: 'is-success',
      text: `One-time Agent invite created (${rateNum}% commission • expires in ${expiryMinutes} mins).`,
    });
  };

  const handleCopyInvite = async () => {
    if (!agentInvite?.url) return;
    try {
      await navigator.clipboard.writeText(agentInvite.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      alert(agentInvite.url);
    }
  };

  const handleShareWhatsApp = () => {
    if (!agentInvite?.url) return;
    const msg = encodeURIComponent(
      `Hi! ${user?.name || 'A Verified Host'} invited you to join RealEstate as a Field Agent (${agentInvite.commissionRate}% deal commission). This single-use link expires in ${expiryMinutes} minutes:\n${agentInvite.url}`
    );
    window.open(`https://wa.me/?text=${msg}`, '_blank', 'noopener,noreferrer');
  };

  const handleSettleAgentDeal = async (deal, agentObj, commissionAmt) => {
    const agentName = agentObj?.name || deal.agent?.name || 'Assigned Field Agent';
    const agentId = agentObj?._id || deal.agent?._id;
    if (
      !window.confirm(
        `Confirm commission settlement of ${formatINR(commissionAmt)} to ${agentName}?`
      )
    ) {
      return;
    }

    const record = {
      settledAt: new Date().toISOString(),
      amount: commissionAmt,
      agentName,
    };

    const nextMap = { ...settlementMap, [deal._id]: record };
    setSettlementMap(nextMap);
    localStorage.setItem(HOST_SETTLEMENT_KEY, JSON.stringify(nextMap));

    await Promise.all([
      api
        .patch(`/appointments/${deal._id}/settle-agent`, {
          commissionAmount: commissionAmt,
          agentId,
        })
        .catch(() => null),
      agentId
        ? api
            .post('/invites/agent-payout', {
              agentId,
              amount: commissionAmt,
              note: `Deal settlement by Host (${user?.name || 'Host'})`,
            })
            .catch(() => null)
        : Promise.resolve(),
    ]);

    setBanner({
      type: 'is-success',
      text: `Agent commission of ${formatINR(commissionAmt)} marked as settled for ${agentName}.`,
    });
  };

  const handleSettleAgentRemaining = async (agentObj, remainingDue) => {
    if (remainingDue <= 0) return;
    if (
      !window.confirm(
        `Mark remaining balance of ${formatINR(remainingDue)} as PAID to ${agentObj.name} (${agentObj.phone || 'Agent'})?`
      )
    ) {
      return;
    }

    const id = String(agentObj._id);
    const prevExtra = Number(directPayouts[id]?.paidAmount) || 0;
    const nextPayouts = {
      ...directPayouts,
      [id]: {
        paidAmount: prevExtra + remainingDue,
        settledAt: new Date().toISOString(),
      },
    };

    setDirectPayouts(nextPayouts);
    localStorage.setItem(ADMIN_AGENT_PAYOUT_KEY, JSON.stringify(nextPayouts));

    await api
      .post('/invites/agent-payout', {
        agentId: id,
        amount: remainingDue,
        note: `Settled by Host (${user?.name || 'Host'})`,
      })
      .catch(() => null);

    setBanner({
      type: 'is-success',
      text: `Settled remaining ${formatINR(remainingDue)} payout for ${agentObj.name} (${agentObj.phone || 'Agent'}) and synced to Agent Portal.`,
    });
  };

  const activeRate = Math.min(2, Math.max(1, Number(commissionRate) || 1));

  return (
    <div className="host-module-page">
      <div className="host-module-header">
        <div>
          <h1 className="host-module-title">Field Agents, Earnings & Payout Settlement</h1>
          <p className="host-module-subtitle">
            Manage up to 5 Field Agents (1%–2% commission), track paid & remaining balances, and
            download official Legal Deeds.
          </p>
        </div>

        <button
          type="button"
          className="host-btn-outline"
          onClick={loadData}
          disabled={loading}
        >
          <RefreshCw size={15} />
          <span>{loading ? 'Syncing...' : 'Refresh Team'}</span>
        </button>
      </div>

      {banner.text && <div className={`host-banner ${banner.type}`}>{banner.text}</div>}

      <div className="host-kpi-grid">
        <div className="host-kpi-card">
          <div className="host-kpi-icon is-green">
            <IndianRupee size={20} />
          </div>
          <div>
            <span className="host-kpi-label">Closed Property Sales</span>
            <strong className="host-kpi-value">{formatINR(totalClosedSaleValue)}</strong>
          </div>
        </div>

        <div className="host-kpi-card">
          <div className="host-kpi-icon is-blue">
            <ShieldCheck size={20} />
          </div>
          <div>
            <span className="host-kpi-label">Your 5% Escrow Locked</span>
            <strong className="host-kpi-value">{formatINR(totalEscrowDeposited)}</strong>
          </div>
        </div>

        <div className="host-kpi-card">
          <div className="host-kpi-icon is-green">
            <Users size={20} />
          </div>
          <div>
            <span className="host-kpi-label">Assigned Field Agents</span>
            <strong className="host-kpi-value">
              {myAgents.length} / {MAX_AGENTS_PER_HOST} Slots
            </strong>
          </div>
        </div>
      </div>

      {/* SECTION 1: HOST AGENT-ONLY ONE-TIME INVITE GENERATOR & FULL AGENT PAYOUT LEDGER */}
      <div className="host-panel-card" style={{ marginBottom: '1.25rem' }}>
        <div className="host-panel-top">
          <h2>
            <Link2 size={18} /> Hired Field Agents & Payout Ledger ({myAgents.length}/
            {MAX_AGENTS_PER_HOST} Slots)
          </h2>
        </div>

        <p className="host-module-subtitle" style={{ marginBottom: '0.9rem' }}>
          Hosts can only invite <strong>Field Agents</strong> (1%–2% commission per closed deal).
          Each link works once and expires automatically.
        </p>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.85rem',
            alignItems: 'flex-end',
            marginBottom: '0.9rem',
          }}
        >
          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', marginBottom: '0.3rem' }}>
              Agent Commission Slab
            </label>
            <select
              value={commissionRate}
              onChange={(e) => setCommissionRate(e.target.value)}
              style={{ padding: '0.55rem 0.75rem', borderRadius: '8px' }}
            >
              <option value="1">1% of Property Sale Value</option>
              <option value="1.5">1.5% of Property Sale Value</option>
              <option value="2">2% of Property Sale Value</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', marginBottom: '0.3rem' }}>
              One-Time Link Expiry
            </label>
            <select
              value={expiryMinutes}
              onChange={(e) => setExpiryMinutes(e.target.value)}
              style={{ padding: '0.55rem 0.75rem', borderRadius: '8px' }}
            >
              <option value="15">15 Minutes</option>
              <option value="20">20 Minutes</option>
              <option value="30">30 Minutes</option>
              <option value="60">1 Hour</option>
            </select>
          </div>

          <button
            type="button"
            className="host-btn-primary"
            disabled={myAgents.length >= MAX_AGENTS_PER_HOST}
            onClick={handleGenerateAgentInvite}
          >
            <Users size={15} />
            <span>
              {myAgents.length >= MAX_AGENTS_PER_HOST
                ? '5/5 Agent Slots Full'
                : 'Generate One-Time Agent Link'}
            </span>
          </button>
        </div>

        {agentInvite && (
          <div
            style={{
              padding: '0.85rem',
              borderRadius: '10px',
              background: 'var(--bg-subtle, #f1f5f9)',
              border: '1px solid var(--border-light, #e2e8f0)',
              marginBottom: '0.9rem',
            }}
          >
            <div style={{ fontSize: '0.82rem', marginBottom: '0.4rem' }}>
              <Clock size={13} /> Single-use <strong>AGENT</strong> link ({agentInvite.commissionRate}%
              commission) • Valid until{' '}
              <strong>
                {new Date(agentInvite.expiresAt).toLocaleTimeString('en-IN', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </strong>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <input
                type="text"
                readOnly
                value={agentInvite.url}
                style={{ flex: 1, minWidth: '220px', padding: '0.45rem 0.65rem' }}
                onFocus={(e) => e.target.select()}
              />
              <button type="button" className="host-btn-outline" onClick={handleCopyInvite}>
                {copied ? <Check size={14} /> : <Copy size={14} />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
              <button type="button" className="host-btn-primary" onClick={handleShareWhatsApp}>
                <Share2 size={14} />
                <span>WhatsApp</span>
              </button>
            </div>
          </div>
        )}

        {myAgents.length === 0 ? (
          <div
            style={{
              padding: '1rem',
              borderRadius: '8px',
              border: '1px dashed var(--border-light, #cbd5e1)',
              fontSize: '0.88rem',
            }}
          >
            No Field Agents hired yet. Generate a one-time invite link above to onboard your first
            agent.
          </div>
        ) : (
          <div className="host-table-scroll">
            <table className="host-data-table">
              <thead>
                <tr>
                  <th>Agent Name</th>
                  <th>Mobile & Email</th>
                  <th>Commission Slab</th>
                  <th>Total Earned</th>
                  <th>Paid Amount</th>
                  <th>Remaining Due</th>
                  <th>Payout Action</th>
                </tr>
              </thead>
              <tbody>
                {myAgents.map((ag) => {
                  const id = String(ag._id || '');
                  const rateUsed = Number(ag.commissionRate) || activeRate;
                  const agentDeals = lockedDeals.filter((d) => {
                    const dAgent = String(d.agent?._id || d.agent || '');
                    return !dAgent || dAgent === id;
                  });

                  const totalEarned = agentDeals.reduce(
                    (sum, d) =>
                      sum + Math.round(((Number(d.property?.totalPrice) || 0) * rateUsed) / 100),
                    0
                  );
                  const dealPaid = agentDeals.reduce((sum, d) => {
                    if (settlementMap[d._id] || d.agentSettlement) {
                      return (
                        sum +
                        Math.round(((Number(d.property?.totalPrice) || 0) * rateUsed) / 100)
                      );
                    }
                    return sum;
                  }, 0);

                  const dbPaid = Number(ag.totalAgentPaid) || 0;
                  const extraPaid = Number(directPayouts[id]?.paidAmount) || 0;
                  const totalPaid = Math.min(totalEarned, Math.max(dbPaid, dealPaid + extraPaid));
                  const remainingDue = Math.max(0, totalEarned - totalPaid);

                  return (
                    <tr key={id}>
                      <td>
                        <strong style={{ fontSize: '0.95rem' }}>{ag.name}</strong>
                        <div style={{ fontSize: '0.76rem', color: '#15966A', fontWeight: 600 }}>
                          {ag.kyc?.isVerified ? 'KYC Verified' : 'Active Field Agent'}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>
                          <Phone size={12} style={{ verticalAlign: 'middle' }} />{' '}
                          {ag.phone || 'N/A'}
                        </div>
                        <small style={{ opacity: 0.8 }}>
                          <Mail size={11} style={{ verticalAlign: 'middle' }} /> {ag.email}
                        </small>
                      </td>
                      <td>
                        <strong>{rateUsed}%</strong>
                      </td>
                      <td>
                        <strong>{formatINR(totalEarned)}</strong>
                      </td>
                      <td style={{ color: '#15966A', fontWeight: 600 }}>
                        {formatINR(totalPaid)}
                      </td>
                      <td>
                        <strong style={{ color: remainingDue > 0 ? '#D97706' : '#15966A' }}>
                          {formatINR(remainingDue)}
                        </strong>
                      </td>
                      <td>
                        {remainingDue > 0 ? (
                          <button
                            type="button"
                            className="host-btn-primary"
                            onClick={() => handleSettleAgentRemaining(ag, remainingDue)}
                          >
                            <span>Pay {formatINR(remainingDue)}</span>
                          </button>
                        ) : (
                          <span style={{ color: '#15966A', fontSize: '0.82rem', fontWeight: 600 }}>
                            <CheckCircle2 size={13} /> Cleared
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* SECTION 2: DEAL RECORDS, AGENT COMMISSION SETTLEMENT & LEGAL DEEDS */}
      <div className="host-panel-card">
        <div className="host-panel-top">
          <h2>
            <FileCheck2 size={18} /> Deal Records, Per-Deal Settlement & Legal Deeds (
            {lockedDeals.length})
          </h2>
        </div>

        {loading ? (
          <div className="host-empty-state">Loading financial ledger...</div>
        ) : lockedDeals.length === 0 ? (
          <div className="host-empty-state">
            <FileCheck2 size={40} />
            <h3>No locked property deals yet</h3>
            <p>Once a deal reaches DEAL_LOCKED status, settlement & deed PDFs appear here.</p>
          </div>
        ) : (
          <div className="host-table-scroll">
            <table className="host-data-table">
              <thead>
                <tr>
                  <th>Property</th>
                  <th>Buyer</th>
                  <th>Sale Value</th>
                  <th>Agent Commission ({activeRate}%)</th>
                  <th>Official Deed PDF</th>
                </tr>
              </thead>
              <tbody>
                {lockedDeals.map((deal) => {
                  const saleVal = Number(deal.property?.totalPrice) || 0;
                  const assignedAgent = deal.agent || myAgents[0] || null;
                  const rateUsed = Number(assignedAgent?.commissionRate) || activeRate;
                  const agentFee = Math.round((saleVal * rateUsed) / 100);
                  const settledInfo = settlementMap[deal._id] || deal.agentSettlement;

                  return (
                    <tr key={deal._id}>
                      <td>
                        <strong>{deal.property?.title || 'Property'}</strong>
                      </td>
                      <td>{deal.buyer?.name || 'Verified Buyer'}</td>
                      <td>{formatINR(saleVal)}</td>
                      <td>
                        <div>
                          <strong>{formatINR(agentFee)}</strong>{' '}
                          <span style={{ fontSize: '0.8rem' }}>
                            ({assignedAgent?.name || 'Agent'})
                          </span>
                        </div>
                        {settledInfo ? (
                          <span style={{ color: '#15966A', fontSize: '0.82rem', fontWeight: 600 }}>
                            <CheckCircle2 size={13} /> Settled
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="host-btn-outline"
                            style={{ marginTop: '0.35rem' }}
                            onClick={() =>
                              handleSettleAgentDeal(deal, assignedAgent, agentFee)
                            }
                          >
                            <span>Settle {formatINR(agentFee)}</span>
                          </button>
                        )}
                      </td>
                      <td>
                        {deal.paperworkService?.adminFinalDeedUrl ||
                        deal.dealRecordVault?.finalDeedPdfUrl ? (
                          <a
                            href={
                              deal.paperworkService?.adminFinalDeedUrl ||
                              deal.dealRecordVault?.finalDeedPdfUrl
                            }
                            target="_blank"
                            rel="noreferrer"
                            className="host-btn-primary"
                          >
                            <ExternalLink size={13} />
                            <span>Final Legal Deed PDF</span>
                          </a>
                        ) : (
                          <span>Pending Admin Deed Upload (48h SLA)</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default HostEarnings;
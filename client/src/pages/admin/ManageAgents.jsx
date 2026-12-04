import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Briefcase,
  ShieldCheck,
  RefreshCw,
  IndianRupee,
  Phone,
  Mail,
  CheckCircle2,
  UserCheck,
  MessageSquareWarning,
  CreditCard,
} from 'lucide-react';
import api from '../../services/api';
import { initiateAgentRazorpayPayout } from '../../utils/razorpayPayout';
import './AdminWorkspace.css';

const HOST_SETTLEMENT_KEY = 'host_agent_settlements_v1';
const ADMIN_AGENT_PAYOUT_KEY = 'admin_agent_direct_payouts_v1';

export const ManageAgents = () => {
  const [agents, setAgents] = useState([]);
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState('');
  const [banner, setBanner] = useState({ type: '', text: '' });

  const [agentRates, setAgentRates] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('agent_custom_rates') || '{}');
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

  const loadAgentsAndLedger = useCallback(async () => {
    try {
      setLoading(true);
      const [teamRes, dealsRes] = await Promise.all([
        api.get('/invites/team-agents').catch(() => ({ data: { agents: [] } })),
        api.get('/appointments').catch(() =>
          api.get('/admin/deals').catch(() => ({ data: [] }))
        ),
      ]);

      const payload = teamRes?.data?.data || teamRes?.data || teamRes || {};
      const agentsList = Array.isArray(payload?.agents)
        ? payload.agents
        : Array.isArray(payload)
        ? payload
        : [];

      const dRaw =
        dealsRes?.data?.appointments ||
        dealsRes?.data?.deals ||
        dealsRes?.data?.data ||
        dealsRes?.data ||
        [];

      setAgents(agentsList);
      setDeals(Array.isArray(dRaw) ? dRaw : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAgentsAndLedger();
  }, [loadAgentsAndLedger]);

  const formatINR = (val) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);

  const handleCommissionRateSave = async (agentId, newRate) => {
    const rate = Math.max(0.5, Math.min(10, Number(newRate) || 1));
    const updatedMap = { ...agentRates, [agentId]: rate };
    setAgentRates(updatedMap);
    localStorage.setItem('agent_custom_rates', JSON.stringify(updatedMap));

    try {
      setActionLoadingId(agentId);
      await api
        .patch(`/agents/${agentId}/commission`, { commissionRate: rate })
        .catch(() =>
          api.patch(`/users/${agentId}`, { commissionRate: rate }).catch(() => null)
        );
      setBanner({
        type: 'is-success',
        text: `Agent commission slab updated to ${rate}%.`,
      });
    } finally {
      setActionLoadingId('');
    }
  };

  const agentLedgerList = useMemo(() => {
    let dealSettlements = {};
    try {
      dealSettlements = JSON.parse(localStorage.getItem(HOST_SETTLEMENT_KEY) || '{}');
    } catch {
      dealSettlements = {};
    }

    const lockedDeals = deals.filter((d) =>
      ['DEAL_LOCKED', 'COMPLETED', 'SOLD'].includes(String(d.status || '').toUpperCase())
    );

    return agents.map((agent) => {
      const id = String(agent._id || '');
      const name = agent.name || 'Field Agent';
      const email = agent.email || 'N/A';
      const phone = agent.phone || 'N/A';
      const isKyc = Boolean(agent.kyc?.isVerified);

      const hostObj =
        agent.assignedHostId && typeof agent.assignedHostId === 'object'
          ? agent.assignedHostId
          : null;
      const hostId = String(hostObj?._id || agent.assignedHostId || '');

      const rate = agentRates[id] || Number(agent.commissionRate) || 1;

      const agentDeals = lockedDeals.filter((d) => {
        const dAgentId = String(d.agent?._id || d.agent || '');
        const dHostId = String(d.host?._id || d.host || d.property?.owner || '');
        if (dAgentId && dAgentId === id) return true;
        if (!dAgentId && hostId && dHostId === hostId) return true;
        return false;
      });

      let totalEarned = 0;
      let dealPaid = 0;

      agentDeals.forEach((d) => {
        const price = Number(d.property?.totalPrice || d.totalPrice) || 0;
        const fee = Math.round((price * rate) / 100);
        totalEarned += fee;
        if (dealSettlements[d._id] || d.agentSettlement) {
          dealPaid += fee;
        }
      });

      const dbPaid = Number(agent.totalAgentPaid) || 0;
      const extraPaid = Number(directPayouts[id]?.paidAmount) || 0;
      const totalPaid = Math.min(totalEarned, Math.max(dbPaid, dealPaid + extraPaid));
      const remainingDue = Math.max(0, totalEarned - totalPaid);

      return {
        id,
        name,
        email,
        phone,
        isKyc,
        hostName: hostObj?.name || 'Platform Direct',
        hostPhone: hostObj?.phone || '',
        rate,
        closedDealsCount: agentDeals.length,
        totalEarned,
        totalPaid,
        remainingDue,
        resignationStatus: agent.resignationStatus || '',
        tickets: Array.isArray(agent.agentTickets) ? agent.agentTickets : [],
      };
    });
  }, [agents, deals, agentRates, directPayouts]);

  const allAgentTickets = useMemo(() => {
    const items = [];
    agentLedgerList.forEach((ag) => {
      ag.tickets.forEach((t) => {
        items.push({
          ...t,
          agentId: ag.id,
          agentName: ag.name,
          agentPhone: ag.phone,
        });
      });
    });
    return items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [agentLedgerList]);

  const handleSettleAgentBalance = async (row) => {
    if (row.remainingDue <= 0) return;

    try {
      setActionLoadingId(row.id);
      const rzp = await initiateAgentRazorpayPayout({
        agentName: row.name,
        agentEmail: row.email,
        agentPhone: row.phone,
        amountINR: row.remainingDue,
        payerName: 'Platform Admin',
      });

      const prevExtra = Number(directPayouts[row.id]?.paidAmount) || 0;
      const nextPayouts = {
        ...directPayouts,
        [row.id]: {
          paidAmount: prevExtra + row.remainingDue,
          settledAt: new Date().toISOString(),
          paymentId: rzp.paymentId,
        },
      };

      setDirectPayouts(nextPayouts);
      localStorage.setItem(ADMIN_AGENT_PAYOUT_KEY, JSON.stringify(nextPayouts));

      await api
        .post('/invites/agent-payout', {
          agentId: row.id,
          amount: row.remainingDue,
          razorpayPaymentId: rzp.paymentId,
          note: `Settled by Admin via Razorpay (${rzp.paymentId})`,
        })
        .catch(() => null);

      setBanner({
        type: 'is-success',
        text: `Razorpay payout of ${formatINR(row.remainingDue)} (${rzp.paymentId}) cleared for ${row.name} and synced to Agent Portal!`,
      });
      loadAgentsAndLedger();
    } catch (err) {
      setBanner({
        type: 'is-danger',
        text: err?.message || 'Razorpay payout was not completed.',
      });
    } finally {
      setActionLoadingId('');
    }
  };

  const handleResolveTicket = async (ticket) => {
    const isResign = ticket.type === 'RESIGNATION';
    const reply = window.prompt(
      isResign
        ? `Reply note to approve ${ticket.agentName}'s resignation:`
        : `Reply to ${ticket.agentName}'s payment query (e.g., Expected payout date):`,
      isResign
        ? 'Resignation approved. Final payout cleared via Razorpay.'
        : 'Your commission payout is scheduled and will be cleared within 24 hours.'
    );
    if (reply === null) return;

    await api
      .patch(`/invites/agent-request/${ticket.agentId}/${ticket.ticketId}`, {
        status: 'RESOLVED',
        replyNote: reply,
        approveResignation: isResign,
      })
      .catch(() => null);

    setBanner({
      type: 'is-success',
      text: `${isResign ? 'Resignation approved' : 'Query resolved'} for ${ticket.agentName}.`,
    });
    loadAgentsAndLedger();
  };

  return (
    <div className="admin-module-page">
      <div className="admin-module-header">
        <div>
          <h1 className="admin-module-title">
            Field Agents Directory & Razorpay Payout Ledger ({agentLedgerList.length})
          </h1>
          <p className="admin-module-subtitle">
            View every Field Agent&apos;s name, mobile number, hiring Host, 1%–2% commission,
            Razorpay payout status, and active queries or exit requests.
          </p>
        </div>

        <button
          type="button"
          className="admin-btn-outline"
          onClick={loadAgentsAndLedger}
          disabled={loading}
        >
          <RefreshCw size={15} />
          <span>{loading ? 'Syncing...' : 'Refresh Agents'}</span>
        </button>
      </div>

      {banner.text && <div className={`admin-banner ${banner.type}`}>{banner.text}</div>}

      {loading ? (
        <div className="admin-panel-card admin-empty-box">Loading Field Agents...</div>
      ) : agentLedgerList.length === 0 ? (
        <div className="admin-panel-card admin-empty-box">
          <Briefcase size={40} />
          <h3>No Field Agents registered yet</h3>
          <p>
            Once an agent registers via an Admin or Host invite link, their name, mobile number,
            and commission ledger will appear here.
          </p>
        </div>
      ) : (
        <div className="admin-panel-card" style={{ marginBottom: '1.25rem' }}>
          <div className="admin-table-wrap">
            <table className="admin-data-table">
              <thead>
                <tr>
                  <th>Agent Name & Mobile</th>
                  <th>Assigned Host</th>
                  <th>Commission Rate</th>
                  <th>Total Earned</th>
                  <th>Paid Amount</th>
                  <th>Remaining Due</th>
                  <th>Razorpay Payout</th>
                </tr>
              </thead>
              <tbody>
                {agentLedgerList.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <strong style={{ fontSize: '0.96rem' }}>{row.name}</strong>
                      <div style={{ fontSize: '0.84rem', marginTop: '0.2rem', fontWeight: 600 }}>
                        <Phone size={12} style={{ verticalAlign: 'middle' }} /> {row.phone}
                      </div>
                      <div style={{ fontSize: '0.78rem', opacity: 0.8 }}>
                        <Mail size={11} style={{ verticalAlign: 'middle' }} /> {row.email}
                      </div>
                      <span
                        className={`admin-pill ${row.isKyc ? 'is-green' : 'is-amber'}`}
                        style={{ marginTop: '0.35rem', display: 'inline-flex' }}
                      >
                        <ShieldCheck size={12} />
                        <span>{row.isKyc ? 'KYC VERIFIED' : 'KYC PENDING'}</span>
                      </span>
                      {row.resignationStatus && (
                        <div style={{ fontSize: '0.75rem', color: '#DC2626', fontWeight: 700, marginTop: '0.25rem' }}>
                          {row.resignationStatus}
                        </div>
                      )}
                    </td>

                    <td>
                      <UserCheck size={14} style={{ verticalAlign: 'middle' }} />{' '}
                      <strong>{row.hostName}</strong>
                      {row.hostPhone && (
                        <div style={{ fontSize: '0.78rem' }}>{row.hostPhone}</div>
                      )}
                      <div style={{ fontSize: '0.78rem', opacity: 0.8 }}>
                        Closed Deals: {row.closedDealsCount}
                      </div>
                    </td>

                    <td>
                      <label className="admin-pill is-blue">
                        <IndianRupee size={12} />
                        <select
                          value={row.rate}
                          disabled={actionLoadingId === row.id}
                          onChange={(e) => handleCommissionRateSave(row.id, e.target.value)}
                        >
                          <option value="1">1.0%</option>
                          <option value="1.5">1.5%</option>
                          <option value="2">2.0%</option>
                        </select>
                      </label>
                    </td>

                    <td>
                      <strong>{formatINR(row.totalEarned)}</strong>
                    </td>

                    <td style={{ color: '#15966A', fontWeight: 600 }}>
                      {formatINR(row.totalPaid)}
                    </td>

                    <td>
                      <strong
                        style={{
                          color: row.remainingDue > 0 ? '#D97706' : '#15966A',
                        }}
                      >
                        {formatINR(row.remainingDue)}
                      </strong>
                    </td>

                    <td>
                      {row.remainingDue > 0 ? (
                        <button
                          type="button"
                          className="admin-btn-primary"
                          disabled={actionLoadingId === row.id}
                          onClick={() => handleSettleAgentBalance(row)}
                        >
                          <CreditCard size={14} />
                          <span>Pay {formatINR(row.remainingDue)} via Razorpay</span>
                        </button>
                      ) : (
                        <span style={{ color: '#15966A', fontSize: '0.82rem', fontWeight: 600 }}>
                          <CheckCircle2 size={14} style={{ verticalAlign: 'middle' }} /> Cleared
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* AGENT PAYMENT QUERIES & RESIGNATION REQUESTS */}
      {allAgentTickets.length > 0 && (
        <div className="admin-panel-card">
          <div className="admin-panel-top">
            <h2>
              <MessageSquareWarning size={18} /> Agent Payment Queries & Resignation Applications (
              {allAgentTickets.length})
            </h2>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-data-table">
              <thead>
                <tr>
                  <th>Agent</th>
                  <th>Request Type</th>
                  <th>Message</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {allAgentTickets.map((t) => (
                  <tr key={t.ticketId}>
                    <td>
                      <strong>{t.agentName}</strong>
                      <div style={{ fontSize: '0.78rem' }}>{t.agentPhone}</div>
                    </td>
                    <td>
                      <strong>
                        {t.type === 'RESIGNATION' ? 'Resignation / Exit' : 'Payment Query'}
                      </strong>
                    </td>
                    <td>
                      <div>{t.message}</div>
                      {t.replyNote && (
                        <small style={{ color: '#15966A' }}>Reply: {t.replyNote}</small>
                      )}
                    </td>
                    <td>
                      <strong>{t.status}</strong>
                    </td>
                    <td>
                      {t.status === 'OPEN' ? (
                        <button
                          type="button"
                          className="admin-btn-primary"
                          onClick={() => handleResolveTicket(t)}
                        >
                          <span>
                            {t.type === 'RESIGNATION' ? 'Approve Exit' : 'Reply & Resolve'}
                          </span>
                        </button>
                      ) : (
                        <span style={{ color: '#15966A', fontWeight: 600 }}>Resolved</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageAgents;
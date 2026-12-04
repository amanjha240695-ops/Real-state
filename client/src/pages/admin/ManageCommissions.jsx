import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  IndianRupee,
  ShieldCheck,
  Briefcase,
  Receipt,
  RefreshCw,
} from 'lucide-react';
import api from '../../services/api';
import './AdminWorkspace.css';

const DEFAULT_AGENT_RATE = 1; // 1% default agent commission on property price

export const ManageCommissions = () => {
  const [deals, setDeals] = useState([]);
  const [agentRatePercent, setAgentRatePercent] = useState(() => {
    const saved = Number(localStorage.getItem('platform_agent_commission_rate'));
    return saved > 0 ? saved : DEFAULT_AGENT_RATE;
  });
  const [loading, setLoading] = useState(true);

  const loadEscrowRecords = useCallback(async () => {
    try {
      setLoading(true);
      const [dealsRes, allAptsRes] = await Promise.all([
        api.get('/appointments/admin/deals').catch(() => ({ data: [] })),
        api.get('/appointments').catch(() => ({ data: [] })),
      ]);

      const primary = dealsRes?.data?.data || dealsRes?.data || dealsRes;
      const fallbackRaw =
        allAptsRes?.data?.data?.appointments ||
        allAptsRes?.data?.appointments ||
        allAptsRes?.data?.data ||
        allAptsRes?.data ||
        allAptsRes;

      const primaryList = Array.isArray(primary) ? primary : [];
      const fallbackList = Array.isArray(fallbackRaw)
        ? fallbackRaw.filter(
            (a) =>
              Number(a.buyerPayment?.paidAmount) > 0 ||
              Number(a.hostPayment?.paidAmount) > 0 ||
              ['DEAL_LOCKED', 'CONFIRMED', 'PENDING_HOST_APPROVAL'].includes(
                String(a.status || '').toUpperCase()
              )
          )
        : [];

      setDeals(primaryList.length > 0 ? primaryList : fallbackList);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEscrowRecords();
  }, [loadEscrowRecords]);

  const handleRateChange = (newRate) => {
    const parsed = Math.max(0.5, Math.min(10, Number(newRate) || DEFAULT_AGENT_RATE));
    setAgentRatePercent(parsed);
    localStorage.setItem('platform_agent_commission_rate', String(parsed));
  };

  const formatINR = (val) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);

  const enrichedRows = useMemo(() => {
    return deals.map((d) => {
      const propPrice = Number(d.property?.totalPrice) || 0;
      const buyerEscrow = Number(d.buyerPayment?.paidAmount) || 0;
      const hostEscrow = Number(d.hostPayment?.paidAmount) || 0;
      const legalFee = Number(d.paperworkService?.feePaid) || 0;
      const rate = Number(d.agentCommissionRate) || agentRatePercent;
      const agentCommission =
        Number(d.agentCommissionEarned) || Math.round((propPrice * rate) / 100);

      return {
        ...d,
        propPrice,
        buyerEscrow,
        hostEscrow,
        legalFee,
        rate,
        agentCommission,
      };
    });
  }, [deals, agentRatePercent]);

  const totals = useMemo(() => {
    return enrichedRows.reduce(
      (acc, r) => ({
        totalEscrow: acc.totalEscrow + r.buyerEscrow + r.hostEscrow,
        totalLegal: acc.totalLegal + r.legalFee,
        totalAgentCommission: acc.totalAgentCommission + r.agentCommission,
      }),
      { totalEscrow: 0, totalLegal: 0, totalAgentCommission: 0 }
    );
  }, [enrichedRows]);

  return (
    <div className="admin-module-page">
      <div className="admin-module-header">
        <div>
          <h1 className="admin-module-title">
            Escrow, Agent Commissions & Legal Ledger ({enrichedRows.length})
          </h1>
          <p className="admin-module-subtitle">
            5% Buyer + 5% Host double-escrow deposits, legal deed fees, and{' '}
            <strong>{agentRatePercent}%</strong> field agent commission payouts.
          </p>
        </div>

        <div className="admin-inline-actions">
          <label className="admin-pill is-blue">
            <span>Agent Rate (%):&nbsp;</span>
            <select
              value={agentRatePercent}
              onChange={(e) => handleRateChange(e.target.value)}
            >
              <option value="0.5">0.5%</option>
              <option value="1">1.0% (Standard)</option>
              <option value="1.5">1.5%</option>
              <option value="2">2.0%</option>
              <option value="2.5">2.5%</option>
            </select>
          </label>

          <button
            type="button"
            className="admin-btn-outline"
            onClick={loadEscrowRecords}
            disabled={loading}
          >
            <RefreshCw size={15} />
            <span>{loading ? 'Syncing...' : 'Refresh Ledger'}</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Row */}
      <div className="admin-kpi-grid">
        <div className="admin-kpi-card">
          <div className="admin-kpi-icon is-blue">
            <ShieldCheck size={20} />
          </div>
          <div>
            <span className="admin-kpi-label">Active Double-Escrow Pool</span>
            <strong className="admin-kpi-value">{formatINR(totals.totalEscrow)}</strong>
          </div>
        </div>

        <div className="admin-kpi-card">
          <div className="admin-kpi-icon is-amber">
            <Briefcase size={20} />
          </div>
          <div>
            <span className="admin-kpi-label">
              Agent Commissions ({agentRatePercent}% Slab)
            </span>
            <strong className="admin-kpi-value">
              {formatINR(totals.totalAgentCommission)}
            </strong>
          </div>
        </div>

        <div className="admin-kpi-card">
          <div className="admin-kpi-icon is-green">
            <Receipt size={20} />
          </div>
          <div>
            <span className="admin-kpi-label">Legal Paperwork Revenue</span>
            <strong className="admin-kpi-value">{formatINR(totals.totalLegal)}</strong>
          </div>
        </div>
      </div>

      <div className="admin-panel-card">
        {loading ? (
          <div className="admin-empty-box">Loading escrow & commission ledger...</div>
        ) : enrichedRows.length === 0 ? (
          <div className="admin-empty-box">
            <IndianRupee size={40} />
            <h3>No escrow or deal transactions recorded yet</h3>
            <p>
              Once a Buyer initiates a 5% site visit deposit or a deal locks, the escrow split and{' '}
              {agentRatePercent}% agent commission appear here automatically.
            </p>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-ledger-table">
              <thead>
                <tr>
                  <th>Property & Deal Value</th>
                  <th>Assigned Agent</th>
                  <th>Buyer Escrow (5%)</th>
                  <th>Host Escrow (5%)</th>
                  <th>Agent Payout ({agentRatePercent}%)</th>
                  <th>Legal Fee</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {enrichedRows.map((d) => (
                  <tr key={d._id}>
                    <td>
                      <strong>{d.property?.title || 'Verified Property Deal'}</strong>
                      <div className="admin-panel-sub">
                        Valuation: {formatINR(d.propPrice)}
                      </div>
                    </td>
                    <td>{d.assignedAgent?.name || d.agent?.name || 'Direct / Unassigned'}</td>
                    <td>{formatINR(d.buyerEscrow)}</td>
                    <td>{formatINR(d.hostEscrow)}</td>
                    <td>
                      <strong>{formatINR(d.agentCommission)}</strong>
                    </td>
                    <td className="admin-profit-text">{formatINR(d.legalFee)}</td>
                    <td>
                      <span className="admin-pill is-green">{d.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ManageCommissions;
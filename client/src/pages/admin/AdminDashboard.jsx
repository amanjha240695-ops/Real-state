import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  IndianRupee,
  TrendingUp,
  ShieldCheck,
  Receipt,
  BarChart3,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import propertyService from '../../features/properties/propertyService';
import api from '../../services/api';
import './AdminWorkspace.css';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const AdminDashboard = () => {
  const [properties, setProperties] = useState([]);
  const [lockedDeals, setLockedDeals] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      const [propRes, dealsRes] = await Promise.all([
        propertyService.getAllProperties({ status: '', limit: 250 }),
        api.get('/appointments/admin/deals').catch(() => ({ data: [] })),
      ]);
      const pData = propRes?.data || propRes;
      setProperties(Array.isArray(pData?.properties) ? pData.properties : []);

      const dData = dealsRes?.data?.data || dealsRes?.data || dealsRes;
      setLockedDeals(Array.isArray(dData) ? dData : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const formatINR = (val) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);

  const soldList = properties.filter((p) =>
    ['SOLD', 'DEAL_LOCKED', 'DELISTED'].includes(p.status)
  );

  const monthlyLedger = useMemo(() => {
    const now = new Date();
    const buckets = [];

    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      buckets.push({
        key,
        monthLabel: `${MONTH_NAMES[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`,
        dealsCount: 0,
        grossSalesValue: 0,
        escrowCollected: 0,
        legalFeeRevenue: 0,
      });
    }

    const map = new Map(buckets.map((b) => [b.key, b]));

    if (lockedDeals.length > 0) {
      lockedDeals.forEach((deal) => {
        const dt = new Date(deal.dealRecordVault?.lockedAt || deal.updatedAt || deal.createdAt);
        const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
        const row = map.get(key);
        if (row) {
          row.dealsCount += 1;
          row.grossSalesValue += Number(deal.property?.totalPrice) || 0;
          row.escrowCollected +=
            (Number(deal.buyerPayment?.paidAmount) || 0) +
            (Number(deal.hostPayment?.paidAmount) || 0);
          row.legalFeeRevenue += Number(deal.paperworkService?.feePaid) || 0;
        }
      });
    } else {
      soldList.forEach((prop) => {
        const dt = new Date(prop.updatedAt || prop.createdAt);
        const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
        const row = map.get(key);
        if (row) {
          const val = Number(prop.totalPrice) || 0;
          row.dealsCount += 1;
          row.grossSalesValue += val;
          row.escrowCollected += Math.round(val * 0.1);
        }
      });
    }

    const maxSales = Math.max(1, ...buckets.map((b) => b.grossSalesValue));
    const maxDeals = Math.max(1, ...buckets.map((b) => b.dealsCount));

    return buckets.map((b) => ({
      ...b,
      barHeight:
        b.grossSalesValue > 0
          ? Math.max(14, Math.round((b.grossSalesValue / maxSales) * 100))
          : b.dealsCount > 0
          ? Math.max(14, Math.round((b.dealsCount / maxDeals) * 100))
          : 6,
    }));
  }, [lockedDeals, soldList]);

  const totals = useMemo(
    () =>
      monthlyLedger.reduce(
        (acc, r) => ({
          dealsCount: acc.dealsCount + r.dealsCount,
          grossSalesValue: acc.grossSalesValue + r.grossSalesValue,
          escrowCollected: acc.escrowCollected + r.escrowCollected,
          legalFeeRevenue: acc.legalFeeRevenue + r.legalFeeRevenue,
        }),
        { dealsCount: 0, grossSalesValue: 0, escrowCollected: 0, legalFeeRevenue: 0 }
      ),
    [monthlyLedger]
  );

  const categoryDemand = useMemo(() => {
    const counts = {};
    properties.forEach((p) => {
      const cat = p.category || 'OTHER';
      if (!counts[cat]) counts[cat] = { category: cat, total: 0, closed: 0 };
      counts[cat].total += 1;
      if (['SOLD', 'DEAL_LOCKED', 'DELISTED'].includes(p.status)) counts[cat].closed += 1;
    });
    const list = Object.values(counts).sort((a, b) => b.total - a.total);
    const max = Math.max(1, ...list.map((i) => i.total));
    return list.map((i) => ({ ...i, pct: Math.round((i.total / max) * 100) }));
  }, [properties]);

  const cityDemand = useMemo(() => {
    const counts = {};
    properties.forEach((p) => {
      const city = (p.location?.city || 'Other').trim();
      if (!counts[city]) counts[city] = { city, total: 0, live: 0 };
      counts[city].total += 1;
      if (p.status === 'ACTIVE' || p.status === 'APPROVED') counts[city].live += 1;
    });
    const list = Object.values(counts).sort((a, b) => b.total - a.total).slice(0, 6);
    const max = Math.max(1, ...list.map((i) => i.total));
    return list.map((i) => ({ ...i, pct: Math.round((i.total / max) * 100) }));
  }, [properties]);

  return (
    <div className="admin-module-page">
      <div className="admin-module-header">
        <div>
          <h1 className="admin-module-title">Monthly Sales Chart & Accounts Ledger</h1>
          <p className="admin-module-subtitle">
            Financial performance, 10% combined escrow volume, and market demand intelligence.
          </p>
        </div>

        <button
          type="button"
          className="admin-btn-outline"
          onClick={loadAnalytics}
          disabled={loading}
        >
          <RefreshCw size={15} />
          <span>{loading ? 'Refreshing...' : 'Sync Accounts'}</span>
        </button>
      </div>

      <div className="admin-kpi-grid">
        <div className="admin-kpi-card">
          <div className="admin-kpi-icon is-blue">
            <IndianRupee size={20} />
          </div>
          <div>
            <span className="admin-kpi-label">6-Month Gross Property Sales</span>
            <strong className="admin-kpi-value">{formatINR(totals.grossSalesValue)}</strong>
          </div>
        </div>

        <div className="admin-kpi-card">
          <div className="admin-kpi-icon is-green">
            <TrendingUp size={20} />
          </div>
          <div>
            <span className="admin-kpi-label">Total Deals Closed</span>
            <strong className="admin-kpi-value">{totals.dealsCount} Deals</strong>
          </div>
        </div>

        <div className="admin-kpi-card">
          <div className="admin-kpi-icon is-amber">
            <ShieldCheck size={20} />
          </div>
          <div>
            <span className="admin-kpi-label">Escrow Held (Buyer + Host)</span>
            <strong className="admin-kpi-value">{formatINR(totals.escrowCollected)}</strong>
          </div>
        </div>

        <div className="admin-kpi-card">
          <div className="admin-kpi-icon is-green">
            <Receipt size={20} />
          </div>
          <div>
            <span className="admin-kpi-label">Legal Paperwork Revenue</span>
            <strong className="admin-kpi-value">{formatINR(totals.legalFeeRevenue)}</strong>
          </div>
        </div>
      </div>

      <div className="admin-two-col-grid">
        <div className="admin-panel-card">
          <h3 className="admin-panel-title">
            <BarChart3 size={18} /> Month-Wise Property Sales Chart
          </h3>
          <p className="admin-panel-sub">Last 6 months transaction volume & sales value.</p>

          <div className="admin-vchart-box">
            {monthlyLedger.map((m) => (
              <div key={m.key} className="admin-vchart-col">
                <span className="admin-vchart-count">{m.dealsCount}</span>
                <div className="admin-vchart-track">
                  <div
                    className="admin-vchart-bar"
                    style={{ height: `${m.barHeight}%` }}
                  />
                </div>
                <strong className="admin-vchart-month">{m.monthLabel}</strong>
                <span className="admin-vchart-amount">{formatINR(m.grossSalesValue)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="admin-panel-card">
          <h3 className="admin-panel-title">
            <Receipt size={18} /> Monthly Accounting Statement
          </h3>
          <p className="admin-panel-sub">Standard accounting ledger breakdown by month.</p>

          <div className="admin-table-wrap">
            <table className="admin-ledger-table">
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Deals</th>
                  <th>Gross Sales</th>
                  <th>Escrow Volume</th>
                  <th>Legal Fee</th>
                </tr>
              </thead>
              <tbody>
                {monthlyLedger.map((row) => (
                  <tr key={row.key}>
                    <td>
                      <strong>{row.monthLabel}</strong>
                    </td>
                    <td>{row.dealsCount}</td>
                    <td>{formatINR(row.grossSalesValue)}</td>
                    <td>{formatINR(row.escrowCollected)}</td>
                    <td className="admin-profit-text">{formatINR(row.legalFeeRevenue)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td>
                    <strong>Total (6M)</strong>
                  </td>
                  <td>
                    <strong>{totals.dealsCount}</strong>
                  </td>
                  <td>
                    <strong>{formatINR(totals.grossSalesValue)}</strong>
                  </td>
                  <td>
                    <strong>{formatINR(totals.escrowCollected)}</strong>
                  </td>
                  <td className="admin-profit-text">
                    <strong>{formatINR(totals.legalFeeRevenue)}</strong>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>

      <div className="admin-two-col-grid">
        <div className="admin-panel-card">
          <h3 className="admin-panel-title">
            <TrendingUp size={18} /> Category Demand Velocity
          </h3>
          <div className="admin-hbar-list">
            {categoryDemand.map((item) => (
              <div key={item.category}>
                <div className="admin-hbar-meta">
                  <strong>{item.category}</strong>
                  <span>
                    {item.total} Listed • {item.closed} Sold/Locked
                  </span>
                </div>
                <div className="admin-hbar-track">
                  <div
                    className="admin-hbar-fill is-blue"
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="admin-panel-card">
          <h3 className="admin-panel-title">
            <MapPin size={18} /> Top Cities by Inventory
          </h3>
          <div className="admin-hbar-list">
            {cityDemand.map((item) => (
              <div key={item.city}>
                <div className="admin-hbar-meta">
                  <strong>{item.city}</strong>
                  <span>
                    {item.live} Live • {item.total} Total
                  </span>
                </div>
                <div className="admin-hbar-track">
                  <div
                    className="admin-hbar-fill is-green"
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
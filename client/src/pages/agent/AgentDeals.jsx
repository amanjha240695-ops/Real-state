import React, { useState, useEffect, useCallback } from 'react';
import { FileCheck2 } from 'lucide-react';
import api from '../../services/api';
import './AgentWorkspace.css';

export const AgentDeals = () => {
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadDeals = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/deals').catch(() => ({ data: [] }));
      const data = res?.data?.data || res?.data || [];
      setDeals(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDeals();
  }, [loadDeals]);

  const formatINR = (val) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);

  return (
    <div className="agent-module-page">
      <div className="agent-module-header">
        <div>
          <h1 className="agent-module-title">Closed Deals & Commission Log ({deals.length})</h1>
          <p className="agent-module-subtitle">
            Completed transactions facilitated through your coordination.
          </p>
        </div>
      </div>

      <div className="agent-panel-card">
        {loading ? (
          <div className="agent-empty-box">Loading deal records...</div>
        ) : deals.length === 0 ? (
          <div className="agent-empty-box">
            <FileCheck2 size={40} />
            <h3>No closed deals recorded yet</h3>
          </div>
        ) : (
          <div className="agent-table-wrap">
            <table className="agent-data-table">
              <thead>
                <tr>
                  <th>Property</th>
                  <th>Final Deal Value</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {deals.map((deal) => (
                  <tr key={deal._id}>
                    <td>
                      <strong>{deal.property?.title || 'Deal'}</strong>
                    </td>
                    <td>{formatINR(deal.finalPrice || deal.property?.totalPrice)}</td>
                    <td>
                      <span className="agent-pill is-green">{deal.status || 'COMPLETED'}</span>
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

export default AgentDeals;
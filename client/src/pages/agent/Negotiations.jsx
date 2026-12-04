import React, { useState, useEffect, useCallback } from 'react';
import { Handshake } from 'lucide-react';
import api from '../../services/api';
import './AgentWorkspace.css';

export const Negotiations = () => {
  const [negotiations, setNegotiations] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadNegotiations = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/negotiations').catch(() => ({ data: [] }));
      const data = res?.data?.data || res?.data || [];
      setNegotiations(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNegotiations();
  }, [loadNegotiations]);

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
          <h1 className="agent-module-title">Price Negotiations ({negotiations.length})</h1>
          <p className="agent-module-subtitle">
            Track counter-offers and agreed closing valuations between Buyers and Hosts.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="agent-panel-card agent-empty-box">Loading negotiations...</div>
      ) : negotiations.length === 0 ? (
        <div className="agent-panel-card agent-empty-box">
          <Handshake size={40} />
          <h3>No active price negotiations</h3>
        </div>
      ) : (
        <div className="agent-list-stack">
          {negotiations.map((neg) => (
            <div key={neg._id} className="agent-item-card">
              <div className="agent-item-main">
                <div className="agent-item-badges">
                  <span className="agent-pill is-blue">{neg.status || 'OPEN'}</span>
                </div>
                <h3 className="agent-item-title">{neg.property?.title || 'Property Offer'}</h3>
                <p className="agent-item-meta">
                  Offered Price: <strong>{formatINR(neg.offeredPrice)}</strong>
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Negotiations;
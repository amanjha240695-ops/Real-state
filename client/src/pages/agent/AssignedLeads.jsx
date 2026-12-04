import React, { useState, useEffect, useCallback } from 'react';
import { Users } from 'lucide-react';
import api from '../../services/api';
import './AgentWorkspace.css';

export const AssignedLeads = () => {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState({ type: '', text: '' });

  const fetchLeads = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/leads').catch(() => ({ data: [] }));
      const data = res?.data?.data || res?.data || [];
      setLeads(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const handleStatusChange = async (leadId, status) => {
    try {
      await api.patch(`/leads/${leadId}`, { status });
      setLeads((prev) => prev.map((l) => (l._id === leadId ? { ...l, status } : l)));
      setBanner({ type: 'is-success', text: 'Lead status updated.' });
    } catch (err) {
      setBanner({
        type: 'is-danger',
        text: err.response?.data?.message || err.message || 'Failed to update lead status.',
      });
    }
  };

  return (
    <div className="agent-module-page">
      <div className="agent-module-header">
        <div>
          <h1 className="agent-module-title">Assigned Buyer Leads ({leads.length})</h1>
          <p className="agent-module-subtitle">
            Follow up with prospective buyers and update qualification stages.
          </p>
        </div>
      </div>

      {banner.text && <div className={`agent-banner ${banner.type}`}>{banner.text}</div>}

      {loading ? (
        <div className="agent-panel-card agent-empty-box">Loading assigned leads...</div>
      ) : leads.length === 0 ? (
        <div className="agent-panel-card agent-empty-box">
          <Users size={40} />
          <h3>No leads assigned yet</h3>
          <p>When Admin assigns buyer inquiries to you, they appear in this queue.</p>
        </div>
      ) : (
        <div className="agent-list-stack">
          {leads.map((lead) => (
            <div key={lead._id} className="agent-item-card">
              <div className="agent-item-main">
                <div className="agent-item-badges">
                  <span className="agent-pill is-blue">{lead.status || 'NEW'}</span>
                </div>
                <h3 className="agent-item-title">{lead.name || lead.buyer?.name || 'Buyer'}</h3>
                <p className="agent-item-meta">
                  Property: <strong>{lead.property?.title || 'General Inquiry'}</strong>
                </p>
              </div>

              <div className="agent-item-actions">
                <select
                  className="agent-select-input"
                  value={lead.status || 'NEW'}
                  onChange={(e) => handleStatusChange(lead._id, e.target.value)}
                >
                  <option value="NEW">NEW</option>
                  <option value="CONTACTED">CONTACTED</option>
                  <option value="VISIT_SCHEDULED">VISIT SCHEDULED</option>
                  <option value="CONVERTED">CONVERTED</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AssignedLeads;
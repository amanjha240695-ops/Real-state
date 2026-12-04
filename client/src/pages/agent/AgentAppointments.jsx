import React, { useState, useEffect, useCallback } from 'react';
import { CalendarCheck } from 'lucide-react';
import api from '../../services/api';
import './AgentWorkspace.css';

export const AgentAppointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAppointments = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/appointments').catch(() => ({ data: [] }));
      const data = res?.data?.data?.appointments || res?.data?.data || res?.data || [];
      setAppointments(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  return (
    <div className="agent-module-page">
      <div className="agent-module-header">
        <div>
          <h1 className="agent-module-title">Site Visit Coordination ({appointments.length})</h1>
          <p className="agent-module-subtitle">
            Scheduled on-site property visits backed by double-escrow commitments.
          </p>
        </div>
      </div>

      <div className="agent-panel-card">
        {loading ? (
          <div className="agent-empty-box">Loading site visits...</div>
        ) : appointments.length === 0 ? (
          <div className="agent-empty-box">
            <CalendarCheck size={40} />
            <h3>No site visits scheduled</h3>
          </div>
        ) : (
          <div className="agent-table-wrap">
            <table className="agent-data-table">
              <thead>
                <tr>
                  <th>Property</th>
                  <th>Buyer</th>
                  <th>Host</th>
                  <th>Visit Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((apt) => (
                  <tr key={apt._id}>
                    <td>
                      <strong>{apt.property?.title || 'Listing'}</strong>
                    </td>
                    <td>{apt.buyer?.name || 'Buyer'}</td>
                    <td>{apt.host?.name || 'Owner'}</td>
                    <td>
                      {apt.scheduledDate
                        ? new Date(apt.scheduledDate).toLocaleDateString('en-IN')
                        : 'TBD'}
                    </td>
                    <td>
                      <span className="agent-pill is-amber">{apt.status}</span>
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

export default AgentAppointments;
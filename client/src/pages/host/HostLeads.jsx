import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Users, CalendarCheck } from 'lucide-react';
import appointmentService from '../../features/appointments/appointmentService';
import './HostWorkspace.css';

export const HostLeads = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchLeads = useCallback(async () => {
    try {
      setLoading(true);
      const res = await appointmentService.getHostRequests();
      const list = res?.data?.appointments || res?.appointments || res?.data || [];
      setRequests(Array.isArray(list) ? list : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  return (
    <div className="host-module-page">
      <div className="host-module-header">
        <div>
          <h1 className="host-module-title">Verified Buyer Inquiries ({requests.length})</h1>
          <p className="host-module-subtitle">
            All buyers who backed their interest with a 5% escrow commitment.
          </p>
        </div>
        <Link to="/host/appointments" className="host-btn-primary">
          <CalendarCheck size={16} />
          <span>Manage Visit Queue</span>
        </Link>
      </div>

      <div className="host-panel-card">
        {loading ? (
          <div className="host-empty-state">Loading buyer leads...</div>
        ) : requests.length === 0 ? (
          <div className="host-empty-state">
            <Users size={40} />
            <h3>No buyer inquiries yet</h3>
          </div>
        ) : (
          <div className="host-table-scroll">
            <table className="host-data-table">
              <thead>
                <tr>
                  <th>Buyer Name</th>
                  <th>Property</th>
                  <th>Preferred Visit Date</th>
                  <th>Escrow Status</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <strong>{item.buyer?.name || 'Verified Buyer'}</strong>
                    </td>
                    <td>{item.property?.title || 'Listing'}</td>
                    <td>
                      {item.scheduledDate
                        ? new Date(item.scheduledDate).toLocaleDateString('en-IN')
                        : 'Flexible'}
                    </td>
                    <td>{item.status}</td>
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

export default HostLeads;
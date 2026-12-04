import React, { useState, useEffect, useCallback } from 'react';
import { FileText, ExternalLink } from 'lucide-react';
import appointmentService from '../../features/appointments/appointmentService';
import './BuyerWorkspace.css';

export const MyAgreements = () => {
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAgreements = useCallback(async () => {
    try {
      setLoading(true);
      const res = await appointmentService.getMyAppointments().catch(() => ({ data: [] }));
      const list = res?.data?.appointments || res?.appointments || res?.data || [];
      const arr = Array.isArray(list) ? list : [];
      setDeals(arr.filter((a) => a.status === 'DEAL_LOCKED'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAgreements();
  }, [loadAgreements]);

  return (
    <div className="buyer-module-page">
      <div className="buyer-module-header">
        <div>
          <h1 className="buyer-module-title">Legal Sale Deeds & Agreements</h1>
          <p className="buyer-module-subtitle">
            Download Admin-verified legal sale agreements and purchase records.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="buyer-panel-card buyer-empty-box">Loading agreements...</div>
      ) : deals.length === 0 ? (
        <div className="buyer-panel-card buyer-empty-box">
          <FileText size={40} />
          <h3>No legal agreements generated yet</h3>
        </div>
      ) : (
        <div className="buyer-list-stack">
          {deals.map((d) => (
            <div key={d._id} className="buyer-item-card">
              <div className="buyer-item-main">
                <h3 className="buyer-item-title">{d.property?.title || 'Agreement'}</h3>
                <p className="buyer-item-meta">
                  48-Hour Legal Paperwork Service & Purchase Vault
                </p>
              </div>
              <div className="buyer-actions-row">
                {d.paperworkService?.adminFinalDeedUrl ? (
                  <a
                    href={d.paperworkService.adminFinalDeedUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="buyer-btn-primary"
                  >
                    <ExternalLink size={14} />
                    <span>Open Final Legal Deed</span>
                  </a>
                ) : (
                  <span className="buyer-pill is-amber">Preparing Deed PDF</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyAgreements;
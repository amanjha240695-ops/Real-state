import React, { useState, useEffect, useCallback } from 'react';
import { FileCheck2, ExternalLink } from 'lucide-react';
import appointmentService from '../../features/appointments/appointmentService';
import './BuyerWorkspace.css';

export const MyDeals = () => {
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadDeals = useCallback(async () => {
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
    loadDeals();
  }, [loadDeals]);

  const formatINR = (val) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);

  return (
    <div className="buyer-module-page">
      <div className="buyer-module-header">
        <div>
          <h1 className="buyer-module-title">My Locked Property Deals ({deals.length})</h1>
          <p className="buyer-module-subtitle">
            Properties where both parties completed 5% escrow deal lock.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="buyer-panel-card buyer-empty-box">Loading locked deals...</div>
      ) : deals.length === 0 ? (
        <div className="buyer-panel-card buyer-empty-box">
          <FileCheck2 size={40} />
          <h3>No locked deals yet</h3>
          <p>Complete a site visit and lock your deal from My Site Visits.</p>
        </div>
      ) : (
        <div className="buyer-list-stack">
          {deals.map((deal) => (
            <div key={deal._id} className="buyer-item-card">
              <div className="buyer-item-main">
                <span className="buyer-pill is-green">DEAL LOCKED</span>
                <h3 className="buyer-item-title">{deal.property?.title || 'Property Deal'}</h3>
                <p className="buyer-item-meta">
                  Total Value: <strong>{formatINR(deal.property?.totalPrice)}</strong> • Escrow
                  Paid: <strong>{formatINR(deal.buyerPayment?.paidAmount)}</strong>
                </p>
              </div>

              <div className="buyer-actions-row">
                {deal.paperworkService?.adminFinalDeedUrl ? (
                  <a
                    href={deal.paperworkService.adminFinalDeedUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="buyer-btn-primary"
                  >
                    <ExternalLink size={14} />
                    <span>Download Legal Deed PDF</span>
                  </a>
                ) : (
                  <span className="buyer-pill is-amber">Legal Deed Pending (48h SLA)</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyDeals;
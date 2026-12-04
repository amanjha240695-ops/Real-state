import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  FileText,
  UploadCloud,
  Truck,
  CheckCircle2,
  Clock,
  X,
  Search,
} from 'lucide-react';
import api from '../../services/api';
import './ManageDeals.css';

const downloadAdminDealPdf = (apt) => {
  const prop = apt.property || {};
  const buyer = apt.buyer || {};
  const host = apt.host || {};
  const vault = apt.dealRecordVault || {};
  const pw = apt.paperworkService || {};

  const formatMoney = (v) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(v || 0);

  const certId = vault.certificateNumber || `DEED-${apt._id?.slice(-8).toUpperCase()}`;
  const lockedDate = vault.lockedAt
    ? new Date(vault.lockedAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : new Date(apt.updatedAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });

  const buyerPaid = apt.buyerPayment?.paidAmount || apt.requiredFeeAmount || 0;
  const hostPaid = apt.hostPayment?.paidAmount || apt.requiredFeeAmount || 0;

  const htmlContent = `<!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Admin Deal Ledger Copy - ${certId}</title>
    <style>
      body { font-family: 'Segoe UI', Arial, sans-serif; padding: 28px; color: #0f172a; }
      .sheet { max-width: 820px; margin: 0 auto; border: 3px solid #0f294a; padding: 32px; }
      .header { background: #0f294a; color: #fff; padding: 14px 20px; border-radius: 6px; text-align: center; margin-bottom: 18px; }
      .meta { display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 16px; border-bottom: 1px solid #cbd5e1; padding-bottom: 8px; }
      table { width: 100%; border-collapse: collapse; margin-bottom: 18px; font-size: 13px; }
      th, td { border: 1px solid #cbd5e1; padding: 9px 12px; text-align: left; }
      th { background: #f1f5f9; width: 38%; }
    </style>
  </head>
  <body>
    <div class="sheet">
      <div class="meta">
        <div><strong>Certificate Ref:</strong> ${certId}</div>
        <div><strong>Date:</strong> ${lockedDate} | <strong>OFFICIAL ADMIN ARCHIVE COPY</strong></div>
      </div>
      <div class="header">
        <h2 style="margin:0;">PROPERTY DEAL LOCK & ESCROW LEDGER RECORD</h2>
      </div>
      <table>
        <tr><th>Property Title</th><td>${prop.title || 'Verified Property'}</td></tr>
        <tr><th>Location</th><td>${prop.location?.locality || ''}, ${prop.location?.city || ''}</td></tr>
        <tr><th>Agreed Sale Price</th><td><strong>${formatMoney(prop.totalPrice)}</strong></td></tr>
        <tr><th>Seller (Host)</th><td>${host.name || 'Host'} (${host.email || ''} | ${host.phone || ''})</td></tr>
        <tr><th>Buyer</th><td>${buyer.name || 'Buyer'} (${buyer.email || ''} | ${buyer.phone || ''})</td></tr>
        <tr><th>Buyer 5% Escrow Collected</th><td>${formatMoney(buyerPaid)}</td></tr>
        <tr><th>Host 5% Escrow Collected</th><td>${formatMoney(hostPaid)}</td></tr>
        <tr><th>Legal Paperwork Mode</th><td>${pw.handledBySelf ? 'Self-Managed by Buyer (₹0)' : 'Platform Legal Team Assistance (48h SLA)'}</td></tr>
        <tr><th>Paperwork Fee Collected</th><td><strong>${formatMoney(pw.feePaid || 0)}</strong></td></tr>
        ${pw.courierTrackingId ? `<tr><th>Courier Tracking ID</th><td><strong>${pw.courierTrackingId}</strong></td></tr>` : ''}
      </table>
    </div>
  </body>
  </html>`;

  const w = window.open('', '_blank', 'width=900,height=740');
  if (w) {
    w.document.write(htmlContent);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 300);
  }
};

export const ManageDeals = () => {
  const [stats, setStats] = useState({
    netPlatformEarnings: 0,
    dealLockedRevenue: 0,
    penaltyEarnings: 0,
    lockedDeals: [],
  });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [slaFilter, setSlaFilter] = useState('ALL');

  const [selectedDeal, setSelectedDeal] = useState(null);
  const [finalDeedPdfUrl, setFinalDeedPdfUrl] = useState('');
  const [courierTrackingId, setCourierTrackingId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchDealsVault = useCallback(async () => {
    try {
      setLoading(true);
      const [earningsRes, dealsRes, allAptsRes] = await Promise.all([
        api.get('/appointments/admin/earnings').catch(() => ({ data: {} })),
        api.get('/appointments/admin/deals').catch(() => ({ data: [] })),
        api.get('/appointments').catch(() => ({ data: [] })),
      ]);

      const eData = earningsRes?.data?.data || earningsRes?.data || {};
      const dRaw = dealsRes?.data?.data || dealsRes?.data || dealsRes;
      const aRaw =
        allAptsRes?.data?.data?.appointments ||
        allAptsRes?.data?.appointments ||
        allAptsRes?.data?.data ||
        allAptsRes?.data ||
        [];

      const primaryList = Array.isArray(eData.lockedDeals) ? eData.lockedDeals : [];
      const fallbackDeals = Array.isArray(dRaw) ? dRaw : [];
      const fallbackApts = Array.isArray(aRaw)
        ? aRaw.filter((a) =>
            ['DEAL_LOCKED', 'DEAL_LOCK_PENDING_BUYER', 'COMPLETED'].includes(
              String(a.status || '').toUpperCase()
            )
          )
        : [];

      const mergedDeals =
        primaryList.length > 0
          ? primaryList
          : fallbackDeals.length > 0
          ? fallbackDeals
          : fallbackApts;

      const computedLegalRev = mergedDeals.reduce(
        (sum, d) => sum + (Number(d.paperworkService?.feePaid) || 0),
        0
      );

      setStats({
        netPlatformEarnings:
          Number(eData.netPlatformEarnings) || computedLegalRev + (Number(eData.penaltyEarnings) || 0),
        dealLockedRevenue: Number(eData.dealLockedRevenue) || computedLegalRev,
        penaltyEarnings: Number(eData.penaltyEarnings) || 0,
        lockedDeals: mergedDeals,
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDealsVault();
  }, [fetchDealsVault]);

  const formatINR = (val) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);

  const openDeliveryModal = (deal) => {
    setSelectedDeal(deal);
    setFinalDeedPdfUrl(deal.dealRecordVault?.finalDeedPdfUrl || '');
    setCourierTrackingId(deal.paperworkService?.courierTrackingId || '');
  };

  const handleDeliverLegalDocs = async (e) => {
    e.preventDefault();
    if (!selectedDeal || !finalDeedPdfUrl.trim()) {
      alert('Please enter the uploaded Legal Deed PDF URL.');
      return;
    }

    try {
      setSubmitting(true);
      await api.patch(`/appointments/${selectedDeal._id}/upload-legal-pdf`, {
        finalDeedPdfUrl: finalDeedPdfUrl.trim(),
        courierTrackingId: courierTrackingId.trim(),
      });
      alert('Official Legal Deed PDF & Courier Tracking delivered to Buyer and Host!');
      setSelectedDeal(null);
      fetchDealsVault();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update legal document delivery.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredDeals = stats.lockedDeals.filter((deal) => {
    const pw = deal.paperworkService || {};
    const isDelivered = pw.digitalPdfStatus === 'FINAL_DEED_UPLOADED';

    if (slaFilter === 'PENDING_SLA' && (pw.handledBySelf || isDelivered)) return false;
    if (slaFilter === 'DELIVERED' && !isDelivered) return false;
    if (slaFilter === 'SELF_MANAGED' && !pw.handledBySelf) return false;

    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      (deal.dealRecordVault?.certificateNumber || '').toLowerCase().includes(q) ||
      (deal.property?.title || '').toLowerCase().includes(q) ||
      (deal.buyer?.name || '').toLowerCase().includes(q) ||
      (deal.host?.name || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="manage-deals-page">
      <div className="deals-header">
        <span className="deals-tag">DEAL-LOCK VAULT & 48H LEGAL SLA</span>
        <h1 className="deals-title">Manage Locked Deals & Legal Paperwork Delivery</h1>
        <p className="deals-subtitle">
          Verify closed property deals, download Admin archive PDFs, and upload registered Sale Deed PDFs + courier tracking IDs.
        </p>
      </div>

      <div className="deals-stats-grid">
        <div className="deal-stat-card">
          <div className="deal-stat-label">NET PLATFORM EARNINGS</div>
          <div className="deal-stat-value stat-navy">{formatINR(stats.netPlatformEarnings)}</div>
        </div>
        <div className="deal-stat-card">
          <div className="deal-stat-label">DEAL-LOCKED REVENUE</div>
          <div className="deal-stat-value stat-green">{formatINR(stats.dealLockedRevenue)}</div>
        </div>
        <div className="deal-stat-card">
          <div className="deal-stat-label">HOST PENALTY EARNINGS</div>
          <div className="deal-stat-value stat-amber">{formatINR(stats.penaltyEarnings)}</div>
        </div>
        <div className="deal-stat-card">
          <div className="deal-stat-label">LOCKED & SOLD DEALS</div>
          <div className="deal-stat-value stat-blue">{stats.lockedDeals.length} Deals</div>
        </div>
      </div>

      <div className="deals-toolbar">
        <div className="deals-filter-tabs">
          {[
            { id: 'ALL', label: 'All Locked Deals' },
            { id: 'PENDING_SLA', label: 'Pending 48h Legal PDF' },
            { id: 'DELIVERED', label: 'Legal PDF Delivered' },
            { id: 'SELF_MANAGED', label: 'Self-Managed Paperwork' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSlaFilter(tab.id)}
              className={`deals-tab-btn ${slaFilter === tab.id ? 'btn-primary' : 'btn-outline'}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="deals-search-wrap">
          <Search size={15} className="deals-search-icon" />
          <input
            type="text"
            className="deals-search-input"
            placeholder="Search cert ID, property, buyer, host..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="deals-table-card">
        {loading ? (
          <div className="deals-state-box">Loading locked deals vault...</div>
        ) : filteredDeals.length === 0 ? (
          <div className="deals-state-box">
            <ShieldCheck size={40} />
            <h3>No Deals Found</h3>
            <p>Locked property deals will appear here automatically.</p>
          </div>
        ) : (
          <table className="deals-vault-table">
            <thead>
              <tr>
                <th>Certificate & Property</th>
                <th>Buyer & Host</th>
                <th>Sale Price & Escrow</th>
                <th>Paperwork Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredDeals.map((deal) => {
                const prop = deal.property || {};
                const pw = deal.paperworkService || {};
                const vault = deal.dealRecordVault || {};
                const isDelivered = pw.digitalPdfStatus === 'FINAL_DEED_UPLOADED';

                return (
                  <tr key={deal._id}>
                    <td>
                      <div className="deal-cert-id">
                        {vault.certificateNumber || deal._id.slice(-8).toUpperCase()}
                      </div>
                      <div className="deal-prop-title">{prop.title}</div>
                      <div className="deal-prop-city">{prop.location?.city || 'Verified Location'}</div>
                    </td>

                    <td>
                      <div className="deal-party-row">
                        <strong>Buyer:</strong> {deal.buyer?.name} ({deal.buyer?.phone || deal.buyer?.email})
                      </div>
                      <div className="deal-party-row">
                        <strong>Host:</strong> {deal.host?.name} ({deal.host?.phone || deal.host?.email})
                      </div>
                    </td>

                    <td>
                      <div className="deal-sale-price">{formatINR(prop.totalPrice)}</div>
                      <div className="deal-escrow-sub">
                        Escrow: {formatINR((deal.buyerPayment?.paidAmount || 0) + (deal.hostPayment?.paidAmount || 0))}
                      </div>
                      {pw.feePaid > 0 && (
                        <div className="deal-legal-sub">Legal Fee: {formatINR(pw.feePaid)}</div>
                      )}
                    </td>

                    <td>
                      {pw.handledBySelf ? (
                        <span className="sla-badge sla-self">Self-Managed (₹0)</span>
                      ) : isDelivered ? (
                        <div>
                          <span className="sla-badge sla-delivered">
                            <CheckCircle2 size={13} /> Final PDF Sent
                          </span>
                          {pw.courierTrackingId && (
                            <div className="courier-track-tag">
                              <Truck size={12} /> {pw.courierTrackingId}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="sla-badge sla-pending">
                          <Clock size={13} /> Pending 48h PDF Upload
                        </span>
                      )}
                    </td>

                    <td>
                      <div className="deal-actions-col">
                        <button
                          type="button"
                          className="btn-outline deal-action-btn"
                          onClick={() => downloadAdminDealPdf(deal)}
                        >
                          <FileText size={13} /> Admin Copy (PDF)
                        </button>

                        {!pw.handledBySelf && (
                          <button
                            type="button"
                            className="btn-primary deal-action-btn"
                            onClick={() => openDeliveryModal(deal)}
                          >
                            <UploadCloud size={13} /> {isDelivered ? 'Update Legal PDF' : 'Deliver Legal PDF'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {selectedDeal && (
        <div className="deal-modal-backdrop">
          <div className="deal-modal-box">
            <div className="deal-modal-header">
              <h3>Deliver Legal Deed PDF & Courier</h3>
              <button
                type="button"
                className="deal-modal-close"
                onClick={() => setSelectedDeal(null)}
              >
                <X size={20} />
              </button>
            </div>

            <p className="deal-modal-meta">
              Property: <strong>{selectedDeal.property?.title}</strong> ({selectedDeal.dealRecordVault?.certificateNumber})
            </p>

            <form onSubmit={handleDeliverLegalDocs}>
              <div className="deal-form-group">
                <label>Final Registered Deed PDF URL *</label>
                <input
                  type="url"
                  required
                  placeholder="https://res.cloudinary.com/.../sale-deed.pdf"
                  value={finalDeedPdfUrl}
                  onChange={(e) => setFinalDeedPdfUrl(e.target.value)}
                />
              </div>

              <div className="deal-form-group">
                <label>Physical Hardcopy Courier Tracking ID (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. BLUEDART-884920194"
                  value={courierTrackingId}
                  onChange={(e) => setCourierTrackingId(e.target.value)}
                />
              </div>

              <div className="deal-modal-actions">
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => setSelectedDeal(null)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? 'Publishing...' : 'Send to Buyer & Host'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageDeals;
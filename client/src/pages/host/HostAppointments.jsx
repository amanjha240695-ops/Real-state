import React, { useState, useEffect, useCallback } from 'react';
import {
  Calendar,
  Clock,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Lock,
  CreditCard,
  UserCheck,
  FileText,
  MessageSquare,
  Phone,
  Mail,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import appointmentService from '../../features/appointments/appointmentService';
import AppointmentChatModal from '../../components/appointment/AppointmentChatModal';
import api from '../../services/api';
import './HostAppointments.css';

const MAX_TRANCHE_LIMIT = 50000;

const downloadDealRecordPdf = (apt, viewerRole = 'HOST') => {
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
    ? new Date(vault.lockedAt).toLocaleString('en-IN')
    : new Date(apt.updatedAt).toLocaleString('en-IN');

  const htmlContent = `<!DOCTYPE html><html><head><title>Deal Record - ${certId}</title>
    <style>body{font-family:Arial,sans-serif;padding:36px;color:#1e293b}table{width:100%;border-collapse:collapse;margin:16px 0}th,td{border:1px solid #cbd5e1;padding:10px;text-align:left;font-size:13px}th{background:#f8fafc;width:35%}</style>
    </head><body>
    <h2 style="color:#174EA6;margin-bottom:4px;">OFFICIAL PROPERTY DEAL LOCK & ESCROW RECORD (${viewerRole} COPY)</h2>
    <p style="font-size:13px;margin-top:0;">Certificate No: <strong>${certId}</strong> | Date: ${lockedDate}</p>
    <table>
      <tr><th>Property Title</th><td>${prop.title || 'Verified Property'}</td></tr>
      <tr><th>Property Value</th><td><strong>${formatMoney(prop.totalPrice)}</strong></td></tr>
      <tr><th>Buyer</th><td>${buyer.name || 'Buyer'} (${buyer.email || ''})</td></tr>
      <tr><th>Host / Seller</th><td>${host.name || 'Host'} (${host.email || ''})</td></tr>
      <tr><th>Buyer 5% Escrow Paid</th><td>${formatMoney(apt.buyerPayment?.paidAmount || apt.requiredFeeAmount)}</td></tr>
      <tr><th>Host 5% Escrow Paid</th><td>${formatMoney(apt.hostPayment?.paidAmount || apt.requiredFeeAmount)}</td></tr>
      <tr><th>Paperwork Mode</th><td>${pw.handledBySelf ? 'Self-Managed (₹0)' : 'Platform Legal Team (48h PDF + Courier)'}</td></tr>
      <tr><th>Paperwork Fee Paid</th><td><strong>${formatMoney(pw.feePaid || 0)}</strong></td></tr>
    </table></body></html>`;

  const w = window.open('', '_blank', 'width=900,height=700');
  if (w) {
    w.document.write(htmlContent);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 300);
  }
};

export const HostAppointments = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('ACTION_REQUIRED');
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [activeChatApt, setActiveChatApt] = useState(null);
  const [approvalSuccessData, setApprovalSuccessData] = useState(null);

  const fetchHostRequests = useCallback(async () => {
    try {
      setLoading(true);
      const res = await appointmentService.getHostRequests();
      const list = res?.data?.appointments || res?.appointments || res?.data || [];
      setAppointments(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error('Failed to load host requests:', err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHostRequests();
  }, [fetchHostRequests]);

  const formatINR = (val) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);

  const calculateRemainingHours = (deadline) => {
    if (!deadline) return 48;
    const diffMs = new Date(deadline) - new Date();
    return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60)));
  };

  const loadRazorpayScript = () =>
    new Promise((resolve) => {
      if (window.Razorpay) return resolve(true);
      const existing = document.querySelector(
        'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
      );
      if (existing) existing.remove();
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  // 1. Accept & Commit Stage-1 Matching Escrow
  const handleAcceptAppointment = async (apt, stage1Amt, remainingAfterStage1) => {
    const aptId = apt._id;
    try {
      setProcessingId(aptId);
      const sdkOk = await loadRazorpayScript();
      if (!sdkOk || !window.Razorpay) throw new Error('Razorpay SDK blocked. Disable AdBlocker.');

      const initRes = await api.post(`/appointments/${aptId}/host-initiate`);
      const orderData = initRes?.data?.data || initRes?.data || initRes;
      const razorpayOrder = orderData?.razorpayOrder || orderData?.order;
      const keyId = orderData?.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID;

      const rzp = new window.Razorpay({
        key: keyId,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency || 'INR',
        name: 'RealEstate Host Escrow',
        description: 'Host Stage-1 Site Visit Escrow Deposit',
        order_id: razorpayOrder.id,
        handler: async function (response) {
          try {
            await api.post('/appointments/verify-host-payment', {
              appointmentId: aptId,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });

            const formattedDate = apt.preferredDate
              ? new Date(apt.preferredDate).toLocaleDateString('en-IN', {
                  weekday: 'short',
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })
              : 'Scheduled Date';

            setProcessingId(null);
            setApprovalSuccessData({
              buyerName: apt.buyer?.name || 'Verified Buyer',
              propertyTitle: apt.property?.title || 'Listed Property',
              visitDate: formattedDate,
              timeSlot: apt.timeSlot,
              stage1Paid: stage1Amt,
              remainingAfterStage1,
            });
            setActiveTab('CONFIRMED');
            fetchHostRequests();
          } catch (verifyErr) {
            setProcessingId(null);
            alert(verifyErr.response?.data?.message || 'Verification failed.');
          }
        },
        modal: { ondismiss: () => setProcessingId(null) },
        prefill: { name: user?.name || '', email: user?.email || '', contact: user?.phone || '' },
        theme: { color: '#15966A' },
      });
      rzp.open();
    } catch (err) {
      setProcessingId(null);
      alert(err.response?.data?.message || err.message || 'Could not initiate confirmation.');
    }
  };

  // 2. Host Initiates Deal Lock -> Pays Host Remaining Balance First -> Sends to Buyer for Final Closure
  const handleInitiateHostDealLock = async (apt) => {
    if (
      !window.confirm(
        'Initiate Deal Lock? This will temporarily lock the property against new public bookings and ask the buyer to complete final closure & paperwork payment.'
      )
    ) {
      return;
    }

    try {
      setProcessingId(apt._id);
      const initRes = await api.post(`/appointments/${apt._id}/host-lock-initiate`);
      const payload = initRes?.data?.data || initRes?.data || initRes;

      if (!payload.requiresPayment) {
        alert(
          'Property locked for this buyer! Waiting for the buyer to complete their final Deal-Closure & Paperwork payment.'
        );
        setProcessingId(null);
        fetchHostRequests();
        return;
      }

      const sdkOk = await loadRazorpayScript();
      if (!sdkOk || !window.Razorpay) throw new Error('Razorpay SDK blocked. Disable AdBlocker.');

      const { razorpayOrder, balanceDue, keyId } = payload;
      const rzp = new window.Razorpay({
        key: keyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency || 'INR',
        name: 'RealEstate Host Escrow',
        description: `Host Remaining Deal-Lock Balance (${formatINR(balanceDue)})`,
        order_id: razorpayOrder.id,
        handler: async function (response) {
          try {
            await api.post('/appointments/verify-host-lock-balance', {
              appointmentId: apt._id,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            alert(
              `Remaining balance of ${formatINR(
                balanceDue
              )} cleared! Deal Lock request sent to Buyer for final confirmation.`
            );
            setProcessingId(null);
            fetchHostRequests();
          } catch (err) {
            setProcessingId(null);
            alert(err.response?.data?.message || 'Verification failed.');
          }
        },
        modal: { ondismiss: () => setProcessingId(null) },
        prefill: { name: user?.name || '', email: user?.email || '', contact: user?.phone || '' },
        theme: { color: '#174EA6' },
      });
      rzp.open();
    } catch (err) {
      setProcessingId(null);
      alert(err.response?.data?.message || err.message || 'Failed to initiate Deal Lock.');
    }
  };

  const handleRejectAppointment = async (aptId) => {
    if (!window.confirm('Decline this request? Buyer will receive a 100% instant refund.')) return;
    try {
      setProcessingId(aptId);
      await appointmentService.rejectAppointment(aptId, 'Declined by property host');
      alert('Appointment declined. 100% refund initiated to buyer.');
      fetchHostRequests();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    } finally {
      setProcessingId(null);
    }
  };

  const filteredAppointments = appointments.filter((apt) => {
    if (activeTab === 'ACTION_REQUIRED') return apt.status === 'PENDING_HOST_APPROVAL';
    if (activeTab === 'CONFIRMED')
      return apt.status === 'CONFIRMED' || apt.status === 'DEAL_LOCK_PENDING_BUYER';
    if (activeTab === 'DEAL_LOCKED') return apt.status === 'DEAL_LOCKED';
    return true;
  });

  return (
    <div className="host-appointments-page">
      <div className="host-container">
        <div className="host-header">
          <div>
            <span className="host-portal-tag">Host Control Center (Max 2 Live Listings)</span>
            <h1 className="host-title">Site Visit Requests & Deal Closure</h1>
            <p className="host-sub">
              Approve buyer site visits with Stage-1 escrow, initiate Deal Lock after visit, and access your official PDF property sale records.
            </p>
          </div>
        </div>

        <div className="host-tabs-bar">
          <button
            type="button"
            className={`host-tab-btn ${activeTab === 'ACTION_REQUIRED' ? 'active' : ''}`}
            onClick={() => setActiveTab('ACTION_REQUIRED')}
          >
            Action Required (Pending 48h)
            <span className="tab-counter">
              {appointments.filter((a) => a.status === 'PENDING_HOST_APPROVAL').length}
            </span>
          </button>
          <button
            type="button"
            className={`host-tab-btn ${activeTab === 'CONFIRMED' ? 'active' : ''}`}
            onClick={() => setActiveTab('CONFIRMED')}
          >
            Confirmed & In Deal Lock
            <span className="tab-counter">
              {
                appointments.filter(
                  (a) => a.status === 'CONFIRMED' || a.status === 'DEAL_LOCK_PENDING_BUYER'
                ).length
              }
            </span>
          </button>
          <button
            type="button"
            className={`host-tab-btn ${activeTab === 'DEAL_LOCKED' ? 'active' : ''}`}
            onClick={() => setActiveTab('DEAL_LOCKED')}
          >
            Sold & PDF Records
          </button>
          <button
            type="button"
            className={`host-tab-btn ${activeTab === 'ALL' ? 'active' : ''}`}
            onClick={() => setActiveTab('ALL')}
          >
            All History
          </button>
        </div>

        {loading ? (
          <div className="host-empty-state">
            <p>Loading site visit requests...</p>
          </div>
        ) : (
          <div className="host-cards-list">
            {filteredAppointments.length === 0 ? (
              <div className="host-empty-state">
                <Calendar size={48} color="#64748B" />
                <h3>No appointment requests in this queue</h3>
                <p>Everything is up to date.</p>
              </div>
            ) : (
              filteredAppointments.map((apt) => {
                const prop = apt.property || {};
                const buyer = apt.buyer || {};
                const totalPrice = prop.totalPrice || 0;
                const fullRequiredFee = apt.requiredFeeAmount || Math.round((totalPrice * 5) / 100);
                const stage1Amount = Math.min(fullRequiredFee, MAX_TRANCHE_LIMIT);
                const buyerPaid =
                  apt.buyerPayment?.paidAmount || (apt.buyerPayment?.isPaid ? stage1Amount : 0);
                const hostPaid =
                  apt.hostPayment?.paidAmount || (apt.hostPayment?.isPaid ? stage1Amount : 0);
                const hostRemaining = Math.max(
                  apt.hostPayment?.remainingBalance || 0,
                  fullRequiredFee - hostPaid
                );

                const imgUrl =
                  prop.images?.[0]?.url ||
                  prop.images?.[0] ||
                  'https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=400&q=80';
                const remainingHours = calculateRemainingHours(apt.hostApprovalDeadline);
                const formattedDate = apt.preferredDate
                  ? new Date(apt.preferredDate).toLocaleDateString('en-IN')
                  : 'TBD';
                const isVisitConfirmed = [
                  'CONFIRMED',
                  'DEAL_LOCK_PENDING_BUYER',
                  'DEAL_LOCKED',
                ].includes(apt.status);

                return (
                  <div key={apt._id} className="host-apt-card">
                    <div className="host-card-property">
                      <img src={imgUrl} alt={prop.title} />
                      <div className="host-prop-overlay">
                        <span className="prop-val-label">Property Value</span>
                        <strong>{formatINR(totalPrice)}</strong>
                      </div>
                    </div>

                    <div className="host-card-center">
                      <div className="host-card-top">
                        <div>
                          <h3 className="host-prop-title">{prop.title || 'Listed Property'}</h3>
                          <span className="host-prop-loc">
                            {prop.location?.city || prop.location?.locality || 'Verified Address'}
                          </span>
                        </div>

                        {apt.status === 'PENDING_HOST_APPROVAL' && (
                          <div className="countdown-pill">
                            <Clock size={14} />
                            <span>{remainingHours}h remaining before auto-refund</span>
                          </div>
                        )}
                        {apt.status === 'CONFIRMED' && (
                          <span className="status-pill status-pill-confirmed">
                            <CheckCircle2 size={14} /> Visit Confirmed
                          </span>
                        )}
                        {apt.status === 'DEAL_LOCK_PENDING_BUYER' && (
                          <span className="status-pill status-pill-confirmed">
                            <Lock size={14} /> Awaiting Buyer Final Closure
                          </span>
                        )}
                        {apt.status === 'DEAL_LOCKED' && (
                          <span className="status-pill status-pill-locked">
                            <Lock size={14} /> Property Sold & Locked
                          </span>
                        )}
                      </div>

                      <div className="host-meta-grid">
                        <div className="meta-box">
                          <span className="meta-lbl">Verified Buyer</span>
                          <div className="buyer-kyc-flex">
                            <UserCheck size={16} color="#15966A" />
                            <strong>{buyer.name || 'Verified Buyer'}</strong>
                            <span className="kyc-mini-badge">Aadhaar KYC</span>
                          </div>
                        </div>

                        <div className="meta-box">
                          <span className="meta-lbl">Scheduled Date & Time</span>
                          <div className="slot-flex">
                            <Calendar size={15} color="#174EA6" />
                            <span>
                              <strong>{formattedDate}</strong> ({apt.timeSlot})
                            </span>
                          </div>
                        </div>

                        <div className="meta-box">
                          <span className="meta-lbl">Escrow Paid So Far</span>
                          <div className="escrow-confirmed-val">
                            <ShieldCheck size={16} color="#15966A" />
                            <span>
                              <strong>{formatINR(buyerPaid + hostPaid)}</strong> Combined
                            </span>
                          </div>
                        </div>
                      </div>

                      {isVisitConfirmed && (buyer.phone || buyer.email) && (
                        <div className="unlocked-buyer-contact-bar">
                          <span className="ubc-label">Buyer Contact Unlocked:</span>
                          {buyer.phone && (
                            <a href={`tel:${buyer.phone}`} className="ubc-link">
                              <Phone size={14} />
                              <span>{buyer.phone}</span>
                            </a>
                          )}
                          {buyer.email && (
                            <span className="ubc-email">
                              <Mail size={14} />
                              <span>{buyer.email}</span>
                            </span>
                          )}
                        </div>
                      )}

                      {apt.status === 'PENDING_HOST_APPROVAL' && (
                        <div className="action-required-banner">
                          <AlertCircle size={18} color="#D97706" />
                          <div>
                            <strong>Host Action Needed: Stage-1 Matching Escrow</strong>
                            <p>
                              Pay <strong>{formatINR(stage1Amount)}</strong> now to confirm the site visit
                              {hostRemaining > 0
                                ? ` (Remaining ${formatINR(hostRemaining)} will be payable when locking the deal).`
                                : '.'}
                            </p>
                          </div>
                        </div>
                      )}

                      {apt.status === 'CONFIRMED' && (
                        <div className="confirmed-banner">
                          <CheckCircle2 size={18} color="#15966A" />
                          <div>
                            <strong>Site Visit Confirmed — Buyer Notified with Meeting Pass</strong>
                            <p>
                              Once the buyer agrees to purchase, click Lock Deal
                              {hostRemaining > 0
                                ? ` (Your remaining ${formatINR(hostRemaining)} escrow balance will be collected first).`
                                : '.'}
                            </p>
                          </div>
                        </div>
                      )}

                      {apt.status === 'DEAL_LOCK_PENDING_BUYER' && (
                        <div className="action-required-banner">
                          <Lock size={18} color="#174EA6" />
                          <div>
                            <strong>Property Locked Against New Bookings — Waiting for Buyer</strong>
                            <p>
                              Your side is cleared! Buyer is now completing their remaining escrow balance & legal paperwork choice to finalize the sale.
                            </p>
                          </div>
                        </div>
                      )}

                      {apt.status === 'DEAL_LOCKED' && (
                        <div className="locked-banner">
                          <Lock size={18} color="#174EA6" />
                          <div>
                            <strong>
                              Property Sold & Removed from Website ({apt.dealRecordVault?.certificateNumber})
                            </strong>
                            <p>
                              Your listing slot is now freed! Download your official Host PDF record below.
                            </p>
                          </div>
                        </div>
                      )}

                      <div className="host-actions-footer">
                        {apt.status === 'PENDING_HOST_APPROVAL' && (
                          <>
                            <button
                              type="button"
                              className="btn-outline btn-reject"
                              disabled={processingId === apt._id}
                              onClick={() => handleRejectAppointment(apt._id)}
                            >
                              <XCircle size={15} />
                              <span>Decline Request</span>
                            </button>
                            <button
                              type="button"
                              className="btn-primary btn-accept"
                              disabled={processingId === apt._id}
                              onClick={() =>
                                handleAcceptAppointment(apt, stage1Amount, hostRemaining)
                              }
                            >
                              <CreditCard size={15} />
                              <span>
                                {processingId === apt._id
                                  ? 'Securing Escrow...'
                                  : `Accept & Pay ${formatINR(stage1Amount)}`}
                              </span>
                            </button>
                          </>
                        )}

                        {apt.status === 'CONFIRMED' && (
                          <button
                            type="button"
                            className="btn-primary btn-lock-deal"
                            disabled={processingId === apt._id}
                            onClick={() => handleInitiateHostDealLock(apt)}
                          >
                            <Lock size={15} />
                            <span>
                              {processingId === apt._id
                                ? 'Processing...'
                                : hostRemaining > 0
                                ? `Pay ${formatINR(hostRemaining)} & Initiate Deal Lock`
                                : 'Initiate Deal Lock'}
                            </span>
                          </button>
                        )}

                        {['CONFIRMED', 'DEAL_LOCK_PENDING_BUYER', 'DEAL_LOCKED'].includes(
                          apt.status
                        ) && (
                          <button
                            type="button"
                            className="btn-outline"
                            onClick={() => setActiveChatApt(apt)}
                          >
                            <MessageSquare size={15} />
                            <span>Secure Chat</span>
                          </button>
                        )}

                        {apt.status === 'DEAL_LOCKED' && (
                          <>
                            <button
                              type="button"
                              className="btn-primary btn-lock-deal"
                              onClick={() => downloadDealRecordPdf(apt, 'HOST')}
                            >
                              <FileText size={15} />
                              <span>Download Host Sale Record (PDF)</span>
                            </button>
                            {apt.dealRecordVault?.finalDeedPdfUrl && (
                              <a
                                href={apt.dealRecordVault.finalDeedPdfUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="btn-outline"
                              >
                                <FileText size={15} />
                                <span>View Legal Deed PDF</span>
                              </a>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Host Approval & Buyer Notification Confirmation Modal */}
      {approvalSuccessData && (
        <div className="host-confirm-modal-backdrop">
          <div className="host-confirm-modal-card">
            <div className="host-confirm-circle">
              <CheckCircle2 size={32} />
            </div>
            <h3 className="host-confirm-title">Site Visit Approved & Escrow Locked!</h3>
            <p className="host-confirm-desc">
              Your Stage-1 deposit of{' '}
              <strong>{formatINR(approvalSuccessData.stage1Paid)}</strong> is verified for{' '}
              <strong>{approvalSuccessData.propertyTitle}</strong>.
            </p>

            <div className="host-confirm-info-box">
              <strong>Buyer Notified Automatically:</strong>
              <ul>
                <li>
                  <strong>{approvalSuccessData.buyerName}</strong> has received a confirmation
                  alert with your unlocked contact details and property address.
                </li>
                <li>
                  <strong>Scheduled Arrival:</strong> {approvalSuccessData.visitDate} (
                  {approvalSuccessData.timeSlot}).
                </li>
                {approvalSuccessData.remainingAfterStage1 > 0 && (
                  <li>
                    Remaining{' '}
                    <strong>{formatINR(approvalSuccessData.remainingAfterStage1)}</strong> escrow
                    balance will be collected when you click <strong>Initiate Deal Lock</strong>.
                  </li>
                )}
              </ul>
            </div>

            <div className="host-confirm-actions">
              <button
                type="button"
                className="btn-primary btn-accept"
                onClick={() => setApprovalSuccessData(null)}
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}

      {activeChatApt && (
        <AppointmentChatModal
          appointment={activeChatApt}
          onClose={() => setActiveChatApt(null)}
        />
      )}
    </div>
  );
};

export default HostAppointments;
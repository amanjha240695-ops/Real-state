import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  MapPin,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Receipt,
  CreditCard,
  FileText,
  Lock,
  X,
  MessageSquare,
  Star,
  Phone,
  Mail,
  UserCheck,
} from 'lucide-react';
import appointmentService from '../../features/appointments/appointmentService';
import AppointmentChatModal from '../../components/appointment/AppointmentChatModal';
import PostDealReviewModal from '../../components/feedback/PostDealReviewModal';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import './MyAppointments.css';

const calculatePaperworkSlab = (price) => {
  const p = Number(price) || 0;
  if (p <= 10000000) return 25000;
  if (p <= 100000000) return 45000;
  return Math.round((p * 2) / 100);
};

const downloadDealRecordPdf = (apt, viewerRole = 'BUYER') => {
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

export const MyAppointments = () => {
  const { user } = useAuth();
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [closureModalApt, setClosureModalApt] = useState(null);
  const [handlePaperworkSelf, setHandlePaperworkSelf] = useState(false);
  const [payingId, setPayingId] = useState('');
  const [activeChatApt, setActiveChatApt] = useState(null);
  const [reviewModalApt, setReviewModalApt] = useState(null);
  const [reviewedAptIds, setReviewedAptIds] = useState([]);

  const fetchAppointments = useCallback(async () => {
    try {
      setLoading(true);
      const res = await appointmentService.getMyAppointments();
      const list = res?.data?.appointments || res?.appointments || res?.data || [];
      setAppointments(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err.message || 'Failed to load your appointments');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAppointments();
    api
      .get('/reviews/me')
      .then((res) => {
        const list = res?.data?.data || res?.data || [];
        setReviewedAptIds(list.map((r) => r.appointment?.toString()));
      })
      .catch(() => {});
  }, [fetchAppointments]);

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
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const handleConfirmBuyerDealClosure = async () => {
    if (!closureModalApt) return;
    const apt = closureModalApt;
    setPayingId(apt._id);

    try {
      const initRes = await api.post(`/appointments/${apt._id}/buyer-closure-initiate`, {
        handlePaperworkSelf,
      });
      const payload = initRes?.data?.data || initRes?.data || initRes;

      if (!payload.requiresPayment) {
        alert(
          '🎉 Congratulations! Deal Locked & Property Acquired. Your official PDF record has been generated!'
        );
        setPayingId('');
        setClosureModalApt(null);
        fetchAppointments();
        return;
      }

      const sdkOk = await loadRazorpayScript();
      if (!sdkOk || !window.Razorpay) {
        alert('Razorpay checkout could not load. Please disable AdBlocker and retry.');
        setPayingId('');
        return;
      }

      const { razorpayOrder, combinedTotalPayable, keyId } = payload;

      const rzp = new window.Razorpay({
        key: keyId,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency || 'INR',
        name: 'RealEstate Deal Closure & Legal',
        description: `Combined Deal Closure (${formatINR(combinedTotalPayable)})`,
        order_id: razorpayOrder.id,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
          contact: user?.phone || '',
        },
        theme: { color: '#174EA6' },
        handler: async function (response) {
          try {
            await api.post('/appointments/verify-buyer-closure', {
              appointmentId: apt._id,
              handlePaperworkSelf,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpayOrderId: response.razorpay_order_id,
              razorpaySignature: response.razorpay_signature,
            });
            setPayingId('');
            setClosureModalApt(null);
            alert(
              '🎉 Payment Verified! Deal Locked, Property Removed from Website, and Official PDF Record Saved in Your Vault!'
            );
            fetchAppointments();
          } catch (verifyErr) {
            setPayingId('');
            alert(verifyErr.response?.data?.message || 'Deal closure verification failed.');
          }
        },
        modal: { ondismiss: () => setPayingId('') },
      });

      rzp.on('payment.failed', function (resp) {
        setPayingId('');
        alert(resp.error?.description || 'Payment failed.');
      });
      rzp.open();
    } catch (err) {
      setPayingId('');
      alert(err.response?.data?.message || err.message || 'Could not initiate deal closure.');
    }
  };

  const filteredAppointments = appointments.filter((apt) => {
    if (activeFilter === 'ALL') return true;
    if (activeFilter === 'CONFIRMED')
      return apt.status === 'CONFIRMED' || apt.status === 'DEAL_LOCK_PENDING_BUYER';
    return apt.status === activeFilter;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PENDING_HOST_APPROVAL':
        return (
          <span className="escrow-status-pill status-amber">
            <Clock size={13} /> Awaiting Host SLA (48h)
          </span>
        );
      case 'CONFIRMED':
        return (
          <span className="escrow-status-pill status-green">
            <CheckCircle2 size={13} /> Visit Confirmed
          </span>
        );
      case 'DEAL_LOCK_PENDING_BUYER':
        return (
          <span className="escrow-status-pill status-blue">
            <Lock size={13} /> Action Needed: Finalize Deal Lock
          </span>
        );
      case 'DEAL_LOCKED':
        return (
          <span className="escrow-status-pill status-blue">
            <ShieldCheck size={13} /> Deal Locked & Property Acquired
          </span>
        );
      default:
        return (
          <span className="escrow-status-pill status-gray">
            <Receipt size={13} /> {status}
          </span>
        );
    }
  };

  return (
    <div className="buyer-appointments-page">
      <div className="appointments-container">
        <div className="appointments-header">
          <div>
            <h1 className="page-heading">My Scheduled Visits & Property Records</h1>
            <p className="page-subheading">
              Track your double-escrow site visits, view your Confirmed Meeting Pass, finalize Deal Lock with legal paperwork assistance, and download official PDF records.
            </p>
          </div>
          <Link to="/properties" className="btn-primary">
            Explore More Properties
          </Link>
        </div>

        <div className="filter-tabs-bar">
          {[
            { id: 'ALL', label: 'All Appointments' },
            { id: 'PENDING_HOST_APPROVAL', label: 'Awaiting Host (48h)' },
            { id: 'CONFIRMED', label: 'Confirmed & Deal Lock' },
            { id: 'DEAL_LOCKED', label: 'Purchased & PDF Vault' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`filter-tab-btn ${activeFilter === tab.id ? 'active' : ''}`}
              onClick={() => setActiveFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="empty-appointments-box">
            <p>Loading your escrow appointments...</p>
          </div>
        ) : error ? (
          <div className="empty-appointments-box error-state-box">
            <AlertCircle size={36} />
            <p>{error}</p>
          </div>
        ) : (
          <div className="appointments-list">
            {filteredAppointments.length === 0 ? (
              <div className="empty-appointments-box">
                <Calendar size={48} color="#64748B" />
                <h3>No appointments found</h3>
                <p>You have no appointments currently matching the selected filter.</p>
              </div>
            ) : (
              filteredAppointments.map((apt) => {
                const prop = apt.property || {};
                const host = apt.host || {};
                const loc = prop.location || {};
                const totalPrice = prop.totalPrice || 0;
                const fullRequiredFee = apt.requiredFeeAmount || Math.round((totalPrice * 5) / 100);
                const paidAmt = apt.buyerPayment?.paidAmount ?? fullRequiredFee;
                const remainingBalance = Math.max(
                  apt.buyerPayment?.remainingBalance || 0,
                  fullRequiredFee - paidAmt
                );

                const imgUrl =
                  prop.images?.[0]?.url ||
                  prop.images?.[0] ||
                  'https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=400&q=80';
                const remainingHrs = calculateRemainingHours(apt.hostApprovalDeadline);
                const formattedDate = apt.preferredDate
                  ? new Date(apt.preferredDate).toLocaleDateString('en-IN', {
                      weekday: 'short',
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })
                  : 'TBD';

                const fullAddress = [
                  loc.streetAddress || loc.address,
                  loc.locality,
                  loc.city,
                  loc.state,
                  loc.pincode,
                ]
                  .filter(Boolean)
                  .join(', ');

                const isInDealProcess =
                  apt.status === 'DEAL_LOCK_PENDING_BUYER' || apt.status === 'DEAL_LOCKED';
                const isAlreadyReviewed = reviewedAptIds.includes(apt._id);
                const isVisitApproved = ['CONFIRMED', 'DEAL_LOCK_PENDING_BUYER'].includes(
                  apt.status
                );

                return (
                  <div key={apt._id} className="appointment-card">
                    <div className="card-thumb-wrap">
                      <img src={imgUrl} alt={prop.title} />
                      <span className="thumb-price-tag">{formatINR(totalPrice)}</span>
                    </div>

                    <div className="card-main-content">
                      <div className="card-top-row">
                        <div className="property-ref-title">
                          {isInDealProcess ? (
                            <span className="locked-prop-heading">
                              {prop.title || 'Locked Property'}
                            </span>
                          ) : (
                            <Link to={`/properties/${prop._id}`}>
                              {prop.title || 'Verified Property'}
                            </Link>
                          )}
                          <div className="prop-loc">
                            <MapPin size={14} />
                            <span>
                              {loc.city || loc.locality || 'Location Verified'}
                            </span>
                          </div>
                        </div>
                        <div>{getStatusBadge(apt.status)}</div>
                      </div>

                      <div className="visit-specs-row">
                        <div className="spec-badge">
                          <Calendar size={14} color="#174EA6" />
                          <span>
                            Date: <strong>{formattedDate}</strong>
                          </span>
                        </div>
                        <div className="spec-badge">
                          <Clock size={14} color="#174EA6" />
                          <span>
                            Slot: <strong>{apt.timeSlot}</strong>
                          </span>
                        </div>
                        <div className="spec-badge">
                          <ShieldCheck size={14} color="#15966A" />
                          <span>
                            Host: <strong>{host.name || 'Verified Owner'} (KYC OK)</strong>
                          </span>
                        </div>
                      </div>

                      {/* Confirmed Site Visit Pass: Unlocks Exact Arrival Time, Address & Host Contact */}
                      {isVisitApproved && (
                        <div className="meeting-pass-card">
                          <div className="meeting-pass-header">
                            <span className="meeting-pass-badge">
                              <CheckCircle2 size={15} />
                              <span>🎉 Congratulations! Host Approved Your Site Visit</span>
                            </span>
                            <span className="meeting-pass-tag">Official Meeting Pass</span>
                          </div>

                          <p className="meeting-pass-instruction">
                            Please reach the property on time during your confirmed slot. Direct Host contact details are now unlocked below:
                          </p>

                          <div className="meeting-pass-grid">
                            <div className="meeting-pass-item">
                              <Clock size={15} color="#174EA6" />
                              <div>
                                <span className="mp-label">Arrival Date & Window</span>
                                <strong className="mp-value">
                                  {formattedDate} • {apt.timeSlot}
                                </strong>
                              </div>
                            </div>

                            <div className="meeting-pass-item">
                              <UserCheck size={15} color="#15966A" />
                              <div>
                                <span className="mp-label">Verified Host</span>
                                <strong className="mp-value">{host.name || 'Property Owner'}</strong>
                              </div>
                            </div>

                            {host.phone && (
                              <div className="meeting-pass-item">
                                <Phone size={15} color="#174EA6" />
                                <div>
                                  <span className="mp-label">Host Phone Number</span>
                                  <a href={`tel:${host.phone}`} className="mp-contact-link">
                                    {host.phone}
                                  </a>
                                </div>
                              </div>
                            )}

                            {host.email && (
                              <div className="meeting-pass-item">
                                <Mail size={15} color="#174EA6" />
                                <div>
                                  <span className="mp-label">Host Email</span>
                                  <span className="mp-value">{host.email}</span>
                                </div>
                              </div>
                            )}

                            <div className="meeting-pass-item meeting-pass-address">
                              <MapPin size={15} color="#DC2626" />
                              <div>
                                <span className="mp-label">Exact Property Address</span>
                                <strong className="mp-value">
                                  {fullAddress || 'Address available in Secure Chat'}
                                </strong>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="escrow-status-context">
                        {apt.status === 'PENDING_HOST_APPROVAL' && (
                          <div className="state-notice notice-amber">
                            <AlertCircle size={16} />
                            <div>
                              <span>
                                <strong>{formatINR(paidAmt)}</strong> secured in Stage-1 escrow (further payments locked). Host has{' '}
                                <strong>{remainingHrs} hours</strong> to approve & match. Host contact details unlock automatically upon approval.
                              </span>
                            </div>
                          </div>
                        )}

                        {apt.status === 'DEAL_LOCK_PENDING_BUYER' && (
                          <div className="state-notice notice-blue">
                            <Lock size={16} />
                            <div>
                              <span>
                                <strong>🎉 Congratulations! The Host has locked this deal for you.</strong>{' '}
                                Complete your remaining escrow balance ({formatINR(remainingBalance)}) & select your legal paperwork option to finalize acquisition.
                              </span>
                            </div>
                          </div>
                        )}

                        {apt.status === 'DEAL_LOCKED' && (
                          <div className="state-notice notice-blue">
                            <ShieldCheck size={16} />
                            <div>
                              <span>
                                <strong>Deal Locked & Property Acquired!</strong> Certificate ID:{' '}
                                <strong>{apt.dealRecordVault?.certificateNumber}</strong>.
                                {apt.paperworkService?.optedIn
                                  ? ' Legal paperwork PDFs will be delivered within 48 hours followed by physical courier.'
                                  : ' Self-managed legal paperwork selected.'}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="card-actions-row">
                        <div className="deposit-summary-chip">
                          <span>Escrow Paid:</span>
                          <strong>
                            {formatINR(paidAmt)} / {formatINR(fullRequiredFee)}
                          </strong>
                        </div>

                        <div className="action-buttons-group">
                          {['CONFIRMED', 'DEAL_LOCK_PENDING_BUYER', 'DEAL_LOCKED'].includes(
                            apt.status
                          ) && (
                            <button
                              type="button"
                              className="btn-outline btn-compact"
                              onClick={() => setActiveChatApt(apt)}
                            >
                              <MessageSquare size={14} />
                              <span>Secure Chat</span>
                            </button>
                          )}

                          {apt.status === 'DEAL_LOCK_PENDING_BUYER' && (
                            <button
                              type="button"
                              className="btn-primary btn-compact"
                              onClick={() => {
                                setHandlePaperworkSelf(false);
                                setClosureModalApt(apt);
                              }}
                            >
                              <CreditCard size={14} />
                              <span>Complete Deal Closure & Paperwork</span>
                            </button>
                          )}

                          {apt.status === 'DEAL_LOCKED' && (
                            <>
                              <button
                                type="button"
                                className="btn-primary btn-compact"
                                onClick={() => downloadDealRecordPdf(apt, 'BUYER')}
                              >
                                <FileText size={14} />
                                <span>Download Buyer Record (PDF)</span>
                              </button>
                              {apt.dealRecordVault?.finalDeedPdfUrl && (
                                <a
                                  href={apt.dealRecordVault.finalDeedPdfUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="btn-outline btn-compact"
                                >
                                  <FileText size={14} />
                                  <span>Download Legal Deed PDF</span>
                                </a>
                              )}
                              {!isAlreadyReviewed ? (
                                <button
                                  type="button"
                                  className="btn-outline btn-compact"
                                  onClick={() => setReviewModalApt(apt)}
                                >
                                  <Star size={14} />
                                  <span>Rate Property & Host</span>
                                </button>
                              ) : (
                                <span className="escrow-status-pill status-green">
                                  <Star size={13} /> Reviewed
                                </span>
                              )}
                            </>
                          )}

                          {!isInDealProcess && (
                            <Link to={`/properties/${prop._id}`} className="btn-primary btn-compact">
                              <span>View Property</span>
                              <ExternalLink size={14} />
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {activeChatApt && (
        <AppointmentChatModal
          appointment={activeChatApt}
          onClose={() => setActiveChatApt(null)}
        />
      )}

      {reviewModalApt && (
        <PostDealReviewModal
          appointment={reviewModalApt}
          onClose={() => setReviewModalApt(null)}
          onSubmitted={(aptId) => setReviewedAptIds((prev) => [...prev, aptId])}
        />
      )}

      {closureModalApt && (() => {
        const prop = closureModalApt.property || {};
        const totalPrice = prop.totalPrice || 0;
        const fullRequiredFee =
          closureModalApt.requiredFeeAmount || Math.round((totalPrice * 5) / 100);
        const paidAmt = closureModalApt.buyerPayment?.paidAmount || 0;
        const buyerBalanceDue = Math.max(
          closureModalApt.buyerPayment?.remainingBalance || 0,
          fullRequiredFee - paidAmt
        );
        const slabFee = calculatePaperworkSlab(totalPrice);
        const paperworkCharge = handlePaperworkSelf ? 0 : slabFee;
        const combinedPayable = buyerBalanceDue + paperworkCharge;

        return (
          <div className="closure-modal-backdrop">
            <div className="closure-modal-card">
              <div className="closure-modal-header">
                <h3 className="closure-modal-title">🎉 Congratulations! Deal Lock Ready</h3>
                <button
                  type="button"
                  onClick={() => setClosureModalApt(null)}
                  className="closure-modal-close"
                >
                  <X size={20} />
                </button>
              </div>

              <p className="closure-modal-intro">
                Your deal for <strong>{prop.title}</strong> ({formatINR(totalPrice)}) is locked by the host. Complete final settlement to officially acquire the property and generate your 3-way PDF record.
              </p>

              <div className="paperwork-option-box">
                <label className="paperwork-checkbox-label">
                  <input
                    type="checkbox"
                    checked={handlePaperworkSelf}
                    onChange={(e) => setHandlePaperworkSelf(e.target.checked)}
                    className="paperwork-checkbox-input"
                  />
                  <span>
                    Yes, I will handle all property paperwork (Registry, Stamp Duty & Mutation) on my own.
                  </span>
                </label>

                {!handlePaperworkSelf ? (
                  <div className="paperwork-platform-info">
                    <strong>Platform Legal Assistance Selected:</strong> Our legal team will complete all registry & verification paperwork, deliver digital PDFs within <strong>48 hours</strong>, and send original hardcopies via courier.
                    <div className="paperwork-slab-row">
                      Applicable Slab Fee (
                      {totalPrice <= 10000000
                        ? '₹1L–₹1Cr'
                        : totalPrice <= 100000000
                        ? '₹1Cr–₹10Cr'
                        : 'Above ₹10Cr @ 2%'}
                      ): <strong>{formatINR(slabFee)}</strong>
                    </div>
                  </div>
                ) : (
                  <p className="paperwork-self-note">
                    Self-managed paperwork selected — ₹0 legal assistance fee added.
                  </p>
                )}
              </div>

              <div className="closure-summary-box">
                <div className="closure-summary-row">
                  <span>Remaining 5% Escrow Balance:</span>
                  <strong>{formatINR(buyerBalanceDue)}</strong>
                </div>
                <div className="closure-summary-row">
                  <span>Legal Paperwork Assistance Fee:</span>
                  <strong>{formatINR(paperworkCharge)}</strong>
                </div>
                <hr className="closure-summary-divider" />
                <div className="closure-summary-total">
                  <strong>Combined Single Payment:</strong>
                  <strong className="closure-total-amount">{formatINR(combinedPayable)}</strong>
                </div>
              </div>

              <div className="closure-modal-actions">
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => setClosureModalApt(null)}
                  disabled={payingId === closureModalApt._id}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  disabled={payingId === closureModalApt._id}
                  onClick={handleConfirmBuyerDealClosure}
                >
                  {payingId === closureModalApt._id
                    ? 'Processing Payment...'
                    : combinedPayable > 0
                    ? `Pay ${formatINR(combinedPayable)} & Confirm Deal`
                    : 'Confirm Final Deal Lock'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default MyAppointments;
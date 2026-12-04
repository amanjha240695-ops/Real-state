import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  MapPin,
  Bed,
  Bath,
  Maximize2,
  ShieldCheck,
  Calendar,
  Clock,
  Info,
  CheckCircle2,
  AlertCircle,
  X,
  CreditCard,
  ShieldAlert,
  ArrowRight,
  Lock,
  Star,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import propertyService from '../../features/properties/propertyService';
import appointmentService from '../../features/appointments/appointmentService';
import api from '../../services/api';
import './PropertyDetails.css';

const MAX_TRANCHE_LIMIT = 50000;

const ACTIVE_LOCK_STATUSES = [
  'PENDING_HOST_APPROVAL',
  'CONFIRMED',
  'DEAL_LOCK_PENDING_BUYER',
  'DEAL_LOCKED',
];

export const PropertyDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();

  // Real Property States
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');

  // Existing Active Escrow Lock & Reviews
  const [existingAppointment, setExistingAppointment] = useState(null);
  const [checkingExistingApt, setCheckingExistingApt] = useState(false);
  const [propertyReviews, setPropertyReviews] = useState([]);

  // Booking Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isKycModalOpen, setIsKycModalOpen] = useState(false);
  const [paymentSuccessData, setPaymentSuccessData] = useState(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSlot, setSelectedSlot] = useState('10:00 AM - 12:00 PM');
  const [notes, setNotes] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [bookingError, setBookingError] = useState('');

  // Check if logged-in Buyer already has an active/locked escrow on this property
  const checkBuyerExistingBooking = useCallback(async () => {
    if (!user || !id) {
      setExistingAppointment(null);
      return;
    }
    try {
      setCheckingExistingApt(true);
      const res = await appointmentService.getMyAppointments();
      const list = res?.data?.appointments || res?.appointments || res?.data || [];
      const found = (Array.isArray(list) ? list : []).find((apt) => {
        const propId = apt.property?._id || apt.property;
        return String(propId) === String(id) && ACTIVE_LOCK_STATUSES.includes(apt.status);
      });
      setExistingAppointment(found || null);
    } catch {
      setExistingAppointment(null);
    } finally {
      setCheckingExistingApt(false);
    }
  }, [user, id]);

  useEffect(() => {
    const loadProperty = async () => {
      try {
        setLoading(true);
        setFetchError('');
        const res = await propertyService.getPropertyById(id);
        const propData = res?.data?.property || res?.data || res;
        setProperty(propData);
      } catch (err) {
        setFetchError(
          err.response?.data?.message || err.message || 'Failed to load property details.'
        );
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      loadProperty();
      api
        .get(`/reviews/property/${id}`)
        .then((res) => {
          const list = res?.data?.data || res?.data || [];
          setPropertyReviews(Array.isArray(list) ? list : []);
        })
        .catch(() => setPropertyReviews([]));
    }
  }, [id]);

  useEffect(() => {
    checkBuyerExistingBooking();
  }, [checkBuyerExistingBooking]);

  // Restore saved date/slot and reopen modal after completing KYC
  useEffect(() => {
    const kycDone = searchParams.get('kycDone');
    const returnedDate = searchParams.get('date');
    const returnedSlot = searchParams.get('slot');

    if (kycDone === '1') {
      if (returnedDate) setSelectedDate(returnedDate);
      if (returnedSlot) setSelectedSlot(returnedSlot);
      if (!existingAppointment) {
        setIsModalOpen(true);
      }

      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('kycDone');
      nextParams.delete('date');
      nextParams.delete('slot');
      setSearchParams(nextParams, { replace: true });
    }
  }, [searchParams, setSearchParams, existingAppointment]);

  const formatINR = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  // Dynamic Razorpay SDK Loader
  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const existingScript = document.querySelector(
        'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
      );
      if (existingScript) {
        existingScript.remove();
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  if (loading) {
    return (
      <div className="property-details-page">
        <div className="details-header-section">
          <p>Loading verified property details...</p>
        </div>
      </div>
    );
  }

  if (fetchError || !property) {
    return (
      <div className="property-details-page">
        <div className="details-header-section">
          <div className="auth-error-banner">
            <AlertCircle size={18} />
            <span>{fetchError || 'Property not found.'}</span>
          </div>
        </div>
      </div>
    );
  }

  const basePrice = property.totalPrice || property.pricing?.expectedPrice || property.price || 0;
  const tokenAmount = Math.round((basePrice * 5) / 100);
  const stage1PayableNow = Math.min(tokenAmount, MAX_TRANCHE_LIMIT);
  const stage2DealLockBalance = Math.max(0, tokenAmount - stage1PayableNow);

  const hostId = property.host?._id || property.host;
  const isOwnListing = Boolean(user && hostId && String(user._id || user.id) === String(hostId));
  const isPaymentLocked = Boolean(existingAppointment);

  const images =
    Array.isArray(property.images) && property.images.length > 0
      ? property.images
      : [
          property.coverImage ||
            'https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=1200&q=80',
        ];

  const handleBookingClick = () => {
    if (!user) {
      navigate(`/login?redirect=/properties/${property._id}`);
      return;
    }

    if (isPaymentLocked) {
      navigate('/buyer/my-appointments');
      return;
    }

    const storedUser = (() => {
      try {
        return JSON.parse(
          localStorage.getItem('user') ||
            localStorage.getItem('auth_user') ||
            localStorage.getItem('userInfo') ||
            'null'
        );
      } catch {
        return null;
      }
    })();

    const isKycVerified = Boolean(user?.kyc?.isVerified || storedUser?.kyc?.isVerified);
    if (!isKycVerified) {
      setIsKycModalOpen(true);
      return;
    }

    setBookingError('');
    setIsModalOpen(true);
  };

  const handleProceedToKycPage = () => {
    setIsKycModalOpen(false);
    setIsModalOpen(false);
    const params = new URLSearchParams();
    params.set('redirect', `/properties/${property._id}`);
    if (selectedDate) params.set('date', selectedDate);
    if (selectedSlot) params.set('slot', selectedSlot);
    navigate(`/kyc-verification?${params.toString()}`);
  };

  const handleInitiateEscrow = async () => {
    if (isPaymentLocked) {
      setBookingError('Your escrow payment for this property is already verified and locked.');
      return;
    }

    if (!selectedDate) {
      setBookingError('Please choose a preferred visit date.');
      return;
    }

    setIsProcessing(true);
    setBookingError('');

    const isSdkLoaded = await loadRazorpayScript();
    if (!isSdkLoaded || !window.Razorpay) {
      setIsProcessing(false);
      setBookingError(
        'Razorpay checkout script blocked or offline. Disable AdBlocker/Brave Shields or check internet, then retry.'
      );
      return;
    }

    try {
      // 1. Create Appointment & Stage-1 Razorpay Order on Backend
      const initRes = await api.post('/appointments/initiate', {
        propertyId: property._id,
        preferredDate: selectedDate,
        timeSlot: selectedSlot,
        notes: notes.trim() || undefined,
      });

      const payload = initRes?.data?.data || initRes?.data || initRes;
      const { appointment, razorpayOrder, keyId } = payload;

      if (!razorpayOrder?.id || !keyId) {
        throw new Error('Invalid Razorpay order response from server.');
      }

      // 2. Open Official Razorpay Checkout Modal
      const options = {
        key: keyId,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency || 'INR',
        name: 'RealEstate Double-Escrow',
        description: `Stage-1 Site Visit Escrow - ${property.title}`,
        order_id: razorpayOrder.id,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
          contact: user?.phone || '',
        },
        theme: {
          color: '#174EA6',
        },
        handler: async function (response) {
          try {
            // 3. Verify Payment Signature on Backend
            const verifyRes = await api.post('/appointments/verify-buyer-payment', {
              appointmentId: appointment._id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpayOrderId: response.razorpay_order_id,
              razorpaySignature: response.razorpay_signature,
            });

            const verifiedApt =
              verifyRes?.data?.data?.appointment ||
              verifyRes?.data?.appointment ||
              appointment;

            // Immediately lock payment on this page so Buyer cannot pay twice
            setExistingAppointment({
              ...verifiedApt,
              status: 'PENDING_HOST_APPROVAL',
            });

            setIsProcessing(false);
            setIsModalOpen(false);
            setPaymentSuccessData({
              appointmentId: appointment._id,
              amountPaid: stage1PayableNow,
              remainingBalance: stage2DealLockBalance,
              preferredDate: selectedDate,
              timeSlot: selectedSlot,
              hostName: property.host?.name || 'Verified Host',
            });
          } catch (verifyErr) {
            setIsProcessing(false);
            setBookingError(
              verifyErr.response?.data?.message ||
                verifyErr.message ||
                'Payment captured, but signature verification failed.'
            );
          }
        },
        modal: {
          ondismiss: function () {
            setIsProcessing(false);
            setBookingError('Payment popup closed before completing transaction.');
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (resp) {
        setIsProcessing(false);
        setBookingError(resp.error?.description || 'Razorpay payment failed. Please try again.');
      });
      rzp.open();
    } catch (err) {
      setIsProcessing(false);
      const errMsg = err.response?.data?.message || err.message || '';

      if (err.response?.status === 403 || errMsg.toLowerCase().includes('kyc')) {
        setIsModalOpen(false);
        setIsKycModalOpen(true);
        return;
      }

      setBookingError(errMsg || 'Could not initiate site visit booking.');
    }
  };

  return (
    <div className="property-details-page">
      {/* Top Header */}
      <div className="details-header-section">
        <div className="header-meta-row">
          <span className="property-tag">{property.category}</span>
          <span className="kyc-verified-badge">
            <ShieldCheck size={14} /> Aadhaar Verified Listing
          </span>
        </div>
        <h1 className="details-title">{property.title}</h1>
        <div className="details-location">
          <MapPin size={16} />
          <span>
            {property.location?.streetAddress || property.location?.address},{' '}
            {property.location?.locality ? `${property.location.locality}, ` : ''}
            {property.location?.city}, {property.location?.state} {property.location?.pincode}
          </span>
        </div>
      </div>

      {/* Image Gallery Grid */}
      <div className="gallery-grid">
        <div className="gallery-main">
          <img src={images[0]} alt={property.title} />
        </div>
        {images.length > 1 && (
          <div className="gallery-sub-grid">
            {images.slice(1, 4).map((img, idx) => (
              <div key={idx} className="sub-img-wrap">
                <img src={img} alt={`Detail ${idx + 1}`} />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Main Content Layout: 2 Columns */}
      <div className="details-content-grid">
        <div className="details-main-info">
          <div className="specs-bar-card">
            <div className="spec-stat">
              <Bed size={20} color="#174EA6" />
              <div>
                <strong>{property.bedrooms || property.features?.bedrooms || 0} Bedrooms</strong>
                <span>Spacious & Ventilated</span>
              </div>
            </div>
            <div className="spec-stat">
              <Bath size={20} color="#174EA6" />
              <div>
                <strong>{property.bathrooms || property.features?.bathrooms || 0} Bathrooms</strong>
                <span>Designer Fittings</span>
              </div>
            </div>
            <div className="spec-stat">
              <Maximize2 size={20} color="#174EA6" />
              <div>
                <strong>
                  {property.totalArea || property.features?.builtUpArea || 0}{' '}
                  {property.areaUnit || 'sq.ft'}
                </strong>
                <span>Super Built-up Area</span>
              </div>
            </div>
          </div>

          <div className="details-card">
            <h3 className="card-section-title">Overview & Specifications</h3>
            <p className="description-text">{property.description}</p>

            <div className="property-specs-grid">
              <div className="spec-field">
                <span className="spec-lbl">Furnishing</span>
                <strong className="spec-val">
                  {property.furnishingStatus || property.features?.furnishing || 'Standard'}
                </strong>
              </div>
              <div className="spec-field">
                <span className="spec-lbl">Facing</span>
                <strong className="spec-val">
                  {property.facing || property.features?.facing || 'East'}
                </strong>
              </div>
              <div className="spec-field">
                <span className="spec-lbl">Listing Type</span>
                <strong className="spec-val">{property.listingType || 'SELL'}</strong>
              </div>
              <div className="spec-field">
                <span className="spec-lbl">Listing Status</span>
                <strong className="spec-val text-green">{property.status}</strong>
              </div>
            </div>
          </div>

          <div className="details-card host-trust-card">
            <div className="host-info-flex">
              <div className="host-avatar">
                {(property.host?.name || 'H').charAt(0).toUpperCase()}
              </div>
              <div>
                <h4 className="host-name">{property.host?.name || 'Verified Property Owner'}</h4>
                <div className="host-badges">
                  <span className="badge-shield">
                    <ShieldCheck size={13} /> Aadhaar KYC Verified Host
                  </span>
                  {property.host?.rating > 0 && (
                    <span className="badge-shield">
                      <Star size={13} fill="#F59E0B" color="#F59E0B" /> {property.host.rating} (
                      {property.host.totalReviews || 1} verified deals)
                    </span>
                  )}
                </div>
              </div>
            </div>
            <p className="privacy-note">
              <Info size={14} /> Direct phone numbers and exact meeting instructions unlock
              immediately once the Host approves your site visit and deposits their matching escrow.
            </p>
          </div>

          {/* Verified Post-Deal Reviews */}
          {propertyReviews.length > 0 && (
            <div className="details-card">
              <h3 className="card-section-title">
                Verified Deal Reviews ({propertyReviews.length})
              </h3>
              <div className="verified-reviews-list">
                {propertyReviews.map((rev) => (
                  <div key={rev._id} className="verified-review-item">
                    <div className="verified-review-header">
                      <strong>{rev.reviewer?.name || 'Verified Buyer'}</strong>
                      <span className="verified-review-rating">
                        <Star size={14} fill="#F59E0B" color="#F59E0B" />
                        {rev.propertyRating || rev.userRating}/5
                      </span>
                    </div>
                    {rev.comment && <p className="verified-review-comment">{rev.comment}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Escrow Calculator & Booking Action */}
        <div className="details-sidebar">
          <div className="booking-card">
            <div className="price-header">
              <span className="price-label">Expected Valuation</span>
              <div className="price-value">{formatINR(basePrice)}</div>
            </div>

            <hr className="card-divider" />

            <div className="escrow-breakdown-box">
              <div className="escrow-header">
                <span className="escrow-title">
                  <ShieldCheck size={16} color="#15966A" /> 5% Protected Double Escrow
                </span>
                <span className="escrow-calc-badge">5% Token</span>
              </div>

              <div className="escrow-row">
                <span>Stage 1: Site Visit Deposit (Pay Now)</span>
                <strong>{formatINR(stage1PayableNow)}</strong>
              </div>
              {stage2DealLockBalance > 0 && (
                <div className="escrow-row">
                  <span>Stage 2: Balance Due at Deal Lock</span>
                  <strong>{formatINR(stage2DealLockBalance)}</strong>
                </div>
              )}
              <div className="escrow-row">
                <span>Total 5% Commitment (Each Party)</span>
                <strong>{formatINR(tokenAmount)}</strong>
              </div>

              <p className="escrow-terms-caption">
                {stage2DealLockBalance > 0
                  ? `Pay up to ₹50,000 now to fix your site visit. Remaining ${formatINR(
                      stage2DealLockBalance
                    )} is collected only when locking the deal.`
                  : 'Both parties deposit 5% to guarantee physical presence. Funds stay secure in RBI-compliant escrow.'}
              </p>
            </div>

            {isOwnListing ? (
              <div className="own-listing-banner">This is your own listed property.</div>
            ) : isPaymentLocked ? (
              <div>
                <div className="escrow-locked-notice">
                  <div className="escrow-locked-title">
                    <Lock size={15} />
                    <span>Escrow Deposit Verified & Locked</span>
                  </div>
                  <p className="escrow-locked-desc">
                    {existingAppointment.status === 'PENDING_HOST_APPROVAL'
                      ? 'Your Stage-1 payment is locked in escrow. Awaiting Host approval (48h SLA).'
                      : 'Your visit is confirmed! Check your Meeting Pass & Host details in My Appointments.'}
                  </p>
                </div>

                <button
                  type="button"
                  className="btn-primary booking-submit-btn"
                  onClick={() => navigate('/buyer/my-appointments')}
                >
                  <CheckCircle2 size={18} />
                  <span>Track Appointment & Meeting Pass</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="btn-primary booking-submit-btn"
                disabled={checkingExistingApt}
                onClick={handleBookingClick}
              >
                <Calendar size={18} />
                <span>
                  {checkingExistingApt
                    ? 'Checking Status...'
                    : stage2DealLockBalance > 0
                    ? `Schedule Visit (Pay ${formatINR(stage1PayableNow)})`
                    : 'Schedule Site Visit (Pay 5%)'}
                </span>
              </button>
            )}

            <div className="guarantee-checklist">
              <div className="check-item">
                <CheckCircle2 size={16} color="#15966A" />
                <span>
                  <strong>48-Hour Host SLA:</strong> Full 100% refund if host does not confirm.
                </span>
              </div>
              <div className="check-item">
                <CheckCircle2 size={16} color="#15966A" />
                <span>
                  <strong>No-Show Shield:</strong> 1% penalty protection against absentee hosts.
                </span>
              </div>
              <div className="check-item">
                <CheckCircle2 size={16} color="#15966A" />
                <span>
                  <strong>Zero Brokerage:</strong> Direct verified peer-to-peer transaction.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Escrow Payment Verified & Locked Pop-up Modal */}
      {paymentSuccessData && (
        <div className="modal-backdrop">
          <div className="modal-window modal-window-centered modal-window-md">
            <div className="modal-body modal-body-padded-top">
              <div className="modal-status-circle success">
                <CheckCircle2 size={34} />
              </div>

              <h3 className="modal-title modal-title-lg">
                Escrow Payment Verified & Locked!
              </h3>
              <p className="modal-desc-text">
                Your Stage-1 deposit of{' '}
                <strong>{formatINR(paymentSuccessData.amountPaid)}</strong> is safely locked in
                escrow for <strong>{property.title}</strong>. Further payments on this property
                are now locked to prevent duplicate charges.
              </p>

              <div className="escrow-next-steps-box">
                <strong>What Happens Next?</strong>
                <ul>
                  <li>
                    <strong>Host Notified Immediately:</strong> {paymentSuccessData.hostName} has
                    been alerted to approve your visit ({paymentSuccessData.preferredDate},{' '}
                    {paymentSuccessData.timeSlot}) and match your deposit within{' '}
                    <strong>48 hours</strong>.
                  </li>
                  <li>
                    <strong>Meeting Details Unlock:</strong> As soon as the Host approves, you
                    will receive a confirmation with the exact arrival time, full address, and
                    Host phone number.
                  </li>
                  <li>
                    <strong>100% Auto-Refund Protection:</strong> If the Host does not approve
                    within 48 hours, your full {formatINR(paymentSuccessData.amountPaid)} is
                    refunded automatically.
                  </li>
                </ul>
              </div>
            </div>

            <div className="modal-footer modal-footer-centered">
              <button
                type="button"
                className="btn-primary modal-pay-btn"
                onClick={() => {
                  setPaymentSuccessData(null);
                  navigate('/buyer/my-appointments');
                }}
              >
                <span>Go to My Appointments Tracker</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* KYC Pending Pop-up Modal */}
      {isKycModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-window modal-window-centered modal-window-sm">
            <div className="modal-header modal-header-close-only">
              <button
                type="button"
                className="close-modal-btn"
                onClick={() => setIsKycModalOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="modal-body modal-body-compact-top">
              <div className="modal-status-circle warning">
                <ShieldAlert size={28} />
              </div>

              <h3 className="modal-title modal-title-md">Aadhaar KYC Verification Pending</h3>
              <p className="modal-desc-text">
                Aapka Aadhaar KYC abhi pending hai. 5% protected escrow site visit book karne ke
                liye pehle one-time KYC complete karein.
              </p>

              <div className="kyc-return-note">
                KYC complete hote hi aapko seedha isi property page par wapas bhej diya jayega!
              </div>
            </div>

            <div className="modal-footer modal-footer-centered modal-footer-gap">
              <button
                type="button"
                className="btn-outline"
                onClick={() => setIsKycModalOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary modal-pay-btn"
                onClick={handleProceedToKycPage}
              >
                <span>OK, Complete KYC</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Booking & Stage-1 Escrow Checkout Modal */}
      {isModalOpen && !isPaymentLocked && (
        <div className="modal-backdrop">
          <div className="modal-window">
            <div className="modal-header">
              <div>
                <h3 className="modal-title">Schedule Site Visit</h3>
                <p className="modal-subtitle">
                  {stage2DealLockBalance > 0
                    ? 'Stage-1 Site Visit Escrow Checkout'
                    : '5% Escrow Token Checkout'}
                </p>
              </div>
              <button
                type="button"
                className="close-modal-btn"
                onClick={() => setIsModalOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="modal-body">
              {bookingError && (
                <div className="auth-error-banner modal-error-spacing">
                  <AlertCircle size={16} />
                  <span>{bookingError}</span>
                </div>
              )}

              <div className="modal-summary-banner">
                <div>
                  <span className="summary-lbl">
                    {stage2DealLockBalance > 0
                      ? 'Stage-1 Payable Now (Max UPI/Gateway Limit)'
                      : 'Required 5% Escrow Deposit'}
                  </span>
                  <div className="summary-amt">{formatINR(stage1PayableNow)}</div>
                  {stage2DealLockBalance > 0 && (
                    <span className="summary-sub-note">
                      Remaining {formatINR(stage2DealLockBalance)} due at Deal Lock (Total 5%:{' '}
                      {formatINR(tokenAmount)})
                    </span>
                  )}
                </div>
                <div className="summary-secure-tag">
                  <ShieldCheck size={16} /> 100% Refundable
                </div>
              </div>

              <div className="input-field-group">
                <label>
                  <Calendar size={15} /> Preferred Visit Date
                </label>
                <input
                  type="date"
                  className="clean-date-input"
                  value={selectedDate}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setSelectedDate(e.target.value)}
                />
              </div>

              <div className="input-field-group">
                <label>
                  <Clock size={15} /> Preferred Time Window
                </label>
                <div className="slots-grid">
                  {[
                    '10:00 AM - 12:00 PM',
                    '12:00 PM - 02:00 PM',
                    '02:00 PM - 04:00 PM',
                    '04:00 PM - 06:00 PM',
                  ].map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      className={`slot-chip ${selectedSlot === slot ? 'active' : ''}`}
                      onClick={() => setSelectedSlot(slot)}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              <div className="input-field-group">
                <label>Notes for Host (Optional)</label>
                <input
                  type="text"
                  className="clean-date-input"
                  placeholder="e.g. Visiting with family, please share gate entry code after confirmation"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              <div className="disclaimer-callout">
                <AlertCircle size={15} />
                <span>
                  After successful payment, the Host has 48 hours to commit their matching{' '}
                  {formatINR(stage1PayableNow)} deposit. If missed, your funds are returned
                  automatically.
                </span>
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn-outline"
                onClick={() => setIsModalOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary modal-pay-btn"
                disabled={isProcessing}
                onClick={handleInitiateEscrow}
              >
                <CreditCard size={16} />
                <span>
                  {isProcessing
                    ? 'Opening Razorpay...'
                    : `Proceed to Pay ${formatINR(stage1PayableNow)}`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PropertyDetails;
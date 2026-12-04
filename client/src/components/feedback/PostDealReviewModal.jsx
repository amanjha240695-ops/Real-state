import React, { useState } from 'react';
import { Star, ShieldCheck, X } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import './PostDealReviewModal.css';

const RATING_LABELS = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent',
};

const StarSelector = ({ value, onChange }) => (
  <div className="star-picker-row">
    {[1, 2, 3, 4, 5].map((star) => (
      <button
        key={star}
        type="button"
        className="star-btn"
        onClick={() => onChange(star)}
        aria-label={`Rate ${star} stars`}
      >
        <Star
          size={24}
          fill={star <= value ? '#f59e0b' : 'none'}
          color={star <= value ? '#f59e0b' : '#cbd5e1'}
        />
      </button>
    ))}
    <span className="star-score-hint">{RATING_LABELS[value] || ''}</span>
  </div>
);

export const PostDealReviewModal = ({ appointment, onClose, onSubmitted }) => {
  const { user } = useAuth();
  const isBuyer = user?.role !== 'HOST';

  const [userRating, setUserRating] = useState(5);
  const [propertyRating, setPropertyRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!appointment) return null;

  const counterpartName = isBuyer
    ? appointment.host?.name || 'Property Host'
    : appointment.buyer?.name || 'Verified Buyer';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      alert('Please write a brief review comment.');
      return;
    }

    try {
      setSubmitting(true);
      await api.post('/reviews', {
        appointmentId: appointment._id,
        userRating,
        propertyRating: isBuyer ? propertyRating : undefined,
        comment: comment.trim(),
      });
      alert('Thank you! Your verified post-deal review has been published.');
      if (onSubmitted) onSubmitted(appointment._id);
      onClose();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="review-modal-backdrop" onClick={onClose}>
      <div className="review-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="review-modal-header">
          <div>
            <span className="review-verified-pill">
              <ShieldCheck size={13} /> VERIFIED CLOSED DEAL REVIEW
            </span>
            <h3 className="review-modal-title">
              {isBuyer ? 'Rate Property & Host Experience' : 'Rate Buyer Deal Experience'}
            </h3>
          </div>
          <button type="button" className="review-close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="review-deal-summary">
          <div>
            <strong>Property:</strong> {appointment.property?.title || 'Verified Property'}
          </div>
          <div style={{ marginTop: '3px' }}>
            <strong>{isBuyer ? 'Seller / Host:' : 'Buyer:'}</strong> {counterpartName}
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          {isBuyer && (
            <div className="review-rating-block">
              <span className="review-rating-label">Property Accuracy & Condition *</span>
              <StarSelector value={propertyRating} onChange={setPropertyRating} />
            </div>
          )}

          <div className="review-rating-block">
            <span className="review-rating-label">
              {isBuyer
                ? `Host Transparency & Cooperation (${counterpartName}) *`
                : `Buyer Punctuality & Deal Closure (${counterpartName}) *`}
            </span>
            <StarSelector value={userRating} onChange={setUserRating} />
          </div>

          <div className="review-textarea-group">
            <label>Your Verified Feedback *</label>
            <textarea
              className="review-textarea"
              required
              maxLength={1000}
              placeholder={
                isBuyer
                  ? 'Share how the site visit, documentation transparency, and deal closure went...'
                  : 'Share your experience closing the deal with this buyer...'
              }
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          </div>

          <div className="review-modal-footer">
            <button
              type="button"
              className="btn-outline"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Publishing...' : 'Submit Verified Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PostDealReviewModal;
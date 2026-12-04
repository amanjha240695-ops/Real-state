import React, { useState, useEffect, useCallback } from 'react';
import { Star, RefreshCw } from 'lucide-react';
import api from '../../services/api';
import './AdminWorkspace.css';

export const ManageReviews = () => {
  const [reviews, setReviews] = useState([]);
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const loadReviews = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api
        .get('/reviews/admin/all')
        .catch(() => api.get('/reviews').catch(() => ({ data: [] })));

      const raw = res?.data?.reviews || res?.data?.data || res?.data || res;
      setReviews(Array.isArray(raw) ? raw : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const filtered =
    roleFilter === 'ALL'
      ? reviews
      : reviews.filter(
          (r) => String(r.targetRole || r.targetUser?.role || '').toUpperCase() === roleFilter
        );

  return (
    <div className="admin-module-page">
      <div className="admin-module-header">
        <div>
          <h1 className="admin-module-title">Host & Buyer Behavior Reviews Audit</h1>
          <p className="admin-module-subtitle">
            Verified post-deal ratings submitted after escrow deal lock.
          </p>
        </div>

        <button
          type="button"
          className="admin-btn-outline"
          onClick={loadReviews}
          disabled={loading}
        >
          <RefreshCw size={15} />
          <span>{loading ? 'Syncing...' : 'Refresh Reviews'}</span>
        </button>
      </div>

      <div className="admin-tabs-row">
        <button
          type="button"
          className={`admin-tab-chip ${roleFilter === 'ALL' ? 'is-active' : ''}`}
          onClick={() => setRoleFilter('ALL')}
        >
          All Reviews ({reviews.length})
        </button>
        <button
          type="button"
          className={`admin-tab-chip ${roleFilter === 'HOST' ? 'is-active' : ''}`}
          onClick={() => setRoleFilter('HOST')}
        >
          Host Behavior Reviews
        </button>
        <button
          type="button"
          className={`admin-tab-chip ${roleFilter === 'BUYER' ? 'is-active' : ''}`}
          onClick={() => setRoleFilter('BUYER')}
        >
          Buyer Conduct Reviews
        </button>
      </div>

      {loading ? (
        <div className="admin-panel-card admin-empty-box">Loading deal reviews...</div>
      ) : filtered.length === 0 ? (
        <div className="admin-panel-card admin-empty-box">
          <Star size={40} />
          <h3>No reviews in this category yet</h3>
        </div>
      ) : (
        <div className="admin-list-stack">
          {filtered.map((rev) => (
            <div key={rev._id} className="admin-item-card">
              <div className="admin-item-main">
                <div className="admin-item-badges">
                  <span className="admin-pill is-amber">
                    Rating: {rev.userRating || rev.propertyRating || 5}/5
                  </span>
                  <span className="admin-pill is-blue">
                    Target: {rev.targetRole || 'PROPERTY'}
                  </span>
                </div>
                <h3 className="admin-item-title">
                  {rev.reviewer?.name || 'Member'} reviewed{' '}
                  {rev.targetUser?.name || rev.property?.title || 'Counterparty'}
                </h3>
                <p className="admin-chat-visible-text">{rev.comment}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ManageReviews;
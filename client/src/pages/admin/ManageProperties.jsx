import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  ExternalLink,
  Search,
  Handshake,
  Trash2,
  MapPin,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import propertyService from '../../features/properties/propertyService';
import api from '../../services/api';
import './AdminWorkspace.css';

export const ManageProperties = () => {
  const [properties, setProperties] = useState([]);
  const [filterTab, setFilterTab] = useState('ALL'); // 'ALL' | 'PENDING' | 'LIVE' | 'SOLD'
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [banner, setBanner] = useState({ type: '', text: '' });

  const fetchProperties = useCallback(async () => {
    try {
      setLoading(true);
      const [allRes, pendingRes] = await Promise.all([
        propertyService.getAllProperties({ limit: 300 }).catch(() => ({ data: [] })),
        api
          .get('/properties', { params: { status: 'PENDING_APPROVAL', limit: 150 } })
          .catch(() => ({ data: [] })),
      ]);

      const d1 = allRes?.data?.properties || allRes?.properties || allRes?.data || allRes;
      const d2 =
        pendingRes?.data?.data?.properties ||
        pendingRes?.data?.properties ||
        pendingRes?.data?.data ||
        pendingRes?.data ||
        pendingRes;

      const list1 = Array.isArray(d1) ? d1 : [];
      const list2 = Array.isArray(d2) ? d2 : [];

      const mapById = new Map();
      [...list1, ...list2].forEach((p) => {
        if (p && p._id && !p.archivedRecord?.isArchived && p.status !== 'DELISTED') {
          mapById.set(String(p._id), p);
        }
      });

      setProperties(Array.from(mapById.values()));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProperties();
  }, [fetchProperties]);

  const formatINR = (val) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);

  const handleApprove = async (id) => {
    try {
      setBusyId(id);
      await propertyService.updatePropertyStatus(id, { status: 'ACTIVE' });
      setProperties((prev) =>
        prev.map((p) => (p._id === id ? { ...p, status: 'ACTIVE', isVerified: true } : p))
      );
      setBanner({ type: 'is-success', text: 'Property approved and published LIVE.' });
    } catch (err) {
      setBanner({ type: 'is-danger', text: err.message || 'Approval failed.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (id) => {
    try {
      setBusyId(id);
      await propertyService.updatePropertyStatus(id, {
        status: 'REJECTED',
        rejectionReason: 'Incomplete verification details.',
      });
      setProperties((prev) =>
        prev.map((p) => (p._id === id ? { ...p, status: 'REJECTED' } : p))
      );
      setBanner({ type: 'is-warning', text: 'Property marked as REJECTED.' });
    } catch (err) {
      setBanner({ type: 'is-danger', text: err.message || 'Rejection failed.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleSettleHostAccount = async (id) => {
    try {
      setBusyId(id);
      const res = await api.patch(`/properties/${id}/settle-account`, {
        settlementNote: 'All escrow, commission, and payout accounts cleared with Host.',
      });
      const updated = res?.data?.data || res?.data;
      setProperties((prev) => prev.map((p) => (p._id === id ? { ...p, ...updated } : p)));
      setBanner({
        type: 'is-success',
        text: 'Host account cleared! You can now delete this sold property.',
      });
    } catch (err) {
      setBanner({
        type: 'is-danger',
        text: err.response?.data?.message || err.message || 'Settlement failed.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteToHistory = async (id) => {
    try {
      setBusyId(id);
      await api.patch(`/properties/${id}/archive-deleted`, {
        archiveReason: 'Account settled with Host and property archived by Admin.',
      });
      setProperties((prev) => prev.filter((p) => p._id !== id));
      setBanner({
        type: 'is-success',
        text: 'Property deleted and moved to Deleted History & Logs.',
      });
    } catch (err) {
      setBanner({
        type: 'is-danger',
        text: err.response?.data?.message || err.message || 'Delete failed.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const pendingCount = properties.filter((p) => p.status === 'PENDING_APPROVAL').length;
  const liveCount = properties.filter((p) =>
    ['ACTIVE', 'APPROVED'].includes(p.status)
  ).length;
  const soldCount = properties.filter((p) =>
    ['SOLD', 'DEAL_LOCKED'].includes(p.status)
  ).length;

  const filteredList = properties.filter((p) => {
    const matchesTab =
      filterTab === 'ALL'
        ? true
        : filterTab === 'PENDING'
        ? p.status === 'PENDING_APPROVAL'
        : filterTab === 'LIVE'
        ? ['ACTIVE', 'APPROVED'].includes(p.status)
        : ['SOLD', 'DEAL_LOCKED'].includes(p.status);

    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      p.title?.toLowerCase().includes(q) ||
      p.location?.city?.toLowerCase().includes(q) ||
      p.host?.name?.toLowerCase().includes(q);

    return matchesTab && matchesQuery;
  });

  return (
    <div className="admin-module-page">
      <div className="admin-module-header">
        <div>
          <h1 className="admin-module-title">All Platform Properties & Approvals</h1>
          <p className="admin-module-subtitle">
            Approve new listings, monitor Live vs. Sold inventory, and clear Host accounts before deletion.
          </p>
        </div>

        <button
          type="button"
          className="admin-btn-outline"
          onClick={fetchProperties}
          disabled={loading}
        >
          <RefreshCw size={15} />
          <span>{loading ? 'Syncing...' : 'Refresh Inventory'}</span>
        </button>
      </div>

      {banner.text && <div className={`admin-banner ${banner.type}`}>{banner.text}</div>}

      <div className="admin-tabs-row">
        <button
          type="button"
          className={`admin-tab-chip ${filterTab === 'ALL' ? 'is-active' : ''}`}
          onClick={() => setFilterTab('ALL')}
        >
          All Active & Sold ({properties.length})
        </button>
        <button
          type="button"
          className={`admin-tab-chip ${filterTab === 'PENDING' ? 'is-active' : ''}`}
          onClick={() => setFilterTab('PENDING')}
        >
          Pending Approvals ({pendingCount})
        </button>
        <button
          type="button"
          className={`admin-tab-chip ${filterTab === 'LIVE' ? 'is-active' : ''}`}
          onClick={() => setFilterTab('LIVE')}
        >
          Live Properties ({liveCount})
        </button>
        <button
          type="button"
          className={`admin-tab-chip ${filterTab === 'SOLD' ? 'is-active' : ''}`}
          onClick={() => setFilterTab('SOLD')}
        >
          Sold / Deal-Locked ({soldCount})
        </button>
      </div>

      <div className="admin-search-strip">
        <Search size={16} />
        <input
          type="text"
          placeholder="Search by title, city, or host name..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="admin-panel-card admin-empty-box">Loading properties...</div>
      ) : filteredList.length === 0 ? (
        <div className="admin-panel-card admin-empty-box">
          <ShieldCheck size={40} />
          <h3>No properties found under this filter</h3>
        </div>
      ) : (
        <div className="admin-list-stack">
          {filteredList.map((prop) => {
            const isSold = ['SOLD', 'DEAL_LOCKED'].includes(prop.status);
            const isSettled = Boolean(prop.accountSettlement?.isSettled);
            const isBusy = busyId === prop._id;

            return (
              <div key={prop._id} className="admin-item-card">
                <div className="admin-item-main">
                  <div className="admin-item-badges">
                    <span className={`admin-pill ${isSold ? 'is-blue' : 'is-green'}`}>
                      {isSold ? 'SOLD / DEAL LOCKED' : prop.status}
                    </span>
                    <span className="admin-pill is-amber">
                      {prop.category} • {prop.totalArea} {prop.areaUnit || 'Sq. Ft.'}
                    </span>
                    {isSold && (
                      <span className={`admin-pill ${isSettled ? 'is-green' : 'is-red'}`}>
                        {isSettled ? 'Host Account Cleared' : 'Host Settlement Pending'}
                      </span>
                    )}
                  </div>

                  <h3 className="admin-item-title">{prop.title}</h3>
                  <p className="admin-item-meta">
                    <MapPin size={14} /> {prop.location?.city}, {prop.location?.state} • Host:{' '}
                    <strong>{prop.host?.name || 'Owner'}</strong> ({prop.host?.email})
                  </p>
                </div>

                <div className="admin-item-actions">
                  <strong>{formatINR(prop.totalPrice)}</strong>

                  <Link to={`/properties/${prop._id}`} className="admin-btn-outline">
                    <ExternalLink size={14} />
                    <span>Inspect</span>
                  </Link>

                  {prop.status === 'PENDING_APPROVAL' && (
                    <>
                      <button
                        type="button"
                        className="admin-btn-success"
                        disabled={isBusy}
                        onClick={() => handleApprove(prop._id)}
                      >
                        <CheckCircle2 size={14} />
                        <span>Approve Live</span>
                      </button>
                      <button
                        type="button"
                        className="admin-btn-danger"
                        disabled={isBusy}
                        onClick={() => handleReject(prop._id)}
                      >
                        <XCircle size={14} />
                        <span>Reject</span>
                      </button>
                    </>
                  )}

                  {isSold && !isSettled && (
                    <button
                      type="button"
                      className="admin-btn-success"
                      disabled={isBusy}
                      onClick={() => handleSettleHostAccount(prop._id)}
                    >
                      <Handshake size={14} />
                      <span>Clear Account with Host</span>
                    </button>
                  )}

                  {isSold && isSettled && (
                    <button
                      type="button"
                      className="admin-btn-danger"
                      disabled={isBusy}
                      onClick={() => handleDeleteToHistory(prop._id)}
                    >
                      <Trash2 size={14} />
                      <span>Delete Property</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ManageProperties;
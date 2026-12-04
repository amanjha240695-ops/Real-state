import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  PlusCircle,
  MapPin,
  IndianRupee,
  ExternalLink,
  Edit3,
  Check,
  X,
  Eye,
  EyeOff,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import propertyService from '../../features/properties/propertyService';
import Loader from '../../components/common/Loader';
import api from '../../services/api';
import './HostWorkspace.css';

const MAX_PROPERTIES_PER_HOST = 8;

export const MyProperties = () => {
  const { user } = useAuth();
  const [myProperties, setMyProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [editingPriceId, setEditingPriceId] = useState(null);
  const [draftPrice, setDraftPrice] = useState('');
  const [banner, setBanner] = useState({ type: '', text: '' });

  const currentUserId = String(user?._id || user?.id || '');

  const fetchMyProperties = useCallback(async () => {
    try {
      setLoading(true);
      const res = await propertyService.getAllProperties({ status: '', limit: 100 });
      const allProps = res?.data?.properties || res?.properties || [];
      const filtered = (currentUserId
        ? allProps.filter((p) => String(p.host?._id || p.host || '') === currentUserId)
        : allProps
      ).filter((p) => !p.archivedRecord?.isArchived && p.status !== 'ARCHIVED');

      setMyProperties(filtered);
    } finally {
      setLoading(false);
    }
  }, [currentUserId]);

  useEffect(() => {
    fetchMyProperties();
  }, [fetchMyProperties]);

  const formatINR = (val) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);

  const handleSavePrice = async (propertyId) => {
    const val = Number(draftPrice);
    if (!val || val <= 0) {
      setBanner({ type: 'is-danger', text: 'Enter a valid positive price.' });
      return;
    }

    try {
      setBusyId(propertyId);
      await api.patch(`/properties/${propertyId}`, { totalPrice: val });
      setMyProperties((prev) =>
        prev.map((p) => (p._id === propertyId ? { ...p, totalPrice: val } : p))
      );
      setEditingPriceId(null);
      setBanner({ type: 'is-success', text: 'Price updated successfully.' });
    } catch (err) {
      setBanner({
        type: 'is-danger',
        text: err.response?.data?.message || err.message || 'Failed to update price.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleStatus = async (prop) => {
    const nextStatus = prop.status === 'DELISTED' ? 'ACTIVE' : 'DELISTED';
    try {
      setBusyId(prop._id);
      await api.patch(`/properties/${prop._id}`, { status: nextStatus });
      setMyProperties((prev) =>
        prev.map((p) => (p._id === prop._id ? { ...p, status: nextStatus } : p))
      );
      setBanner({
        type: 'is-success',
        text: nextStatus === 'DELISTED' ? 'Property marked unavailable.' : 'Property is now live.',
      });
    } catch (err) {
      setBanner({
        type: 'is-danger',
        text: err.response?.data?.message || err.message || 'Action failed.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveSoldProperty = async (prop) => {
    const confirmed = window.confirm(
      `Remove "${prop.title}" from your active slots? Its deal history will remain preserved.`
    );
    if (!confirmed) return;

    try {
      setBusyId(prop._id);
      await api
        .patch(`/properties/${prop._id}/archive-deleted`, {
          archiveReason: 'Sold/Deal-Locked property removed from Host active list.',
        })
        .catch(() => api.patch(`/properties/${prop._id}`, { status: 'DELISTED' }));

      setMyProperties((prev) => prev.filter((p) => p._id !== prop._id));
      setBanner({
        type: 'is-success',
        text: 'Sold property removed from active listings. Listing slot freed!',
      });
    } catch (err) {
      setBanner({
        type: 'is-danger',
        text: err.response?.data?.message || err.message || 'Could not remove property.',
      });
    } finally {
      setBusyId(null);
    }
  };

  // Exclude SOLD and DELISTED listings so freed slots match backend 8-active cap
  const activeSlotCount = myProperties.filter(
    (p) => !['DELISTED', 'SOLD'].includes(String(p.status || '').toUpperCase())
  ).length;

  return (
    <div className="host-module-page">
      <div className="host-module-header">
        <div>
          <h1 className="host-module-title">
            My Listed Properties ({activeSlotCount}/{MAX_PROPERTIES_PER_HOST})
          </h1>
          <p className="host-module-subtitle">
            Each verified Host can maintain up to {MAX_PROPERTIES_PER_HOST} active property
            listings simultaneously.
          </p>
        </div>

        {activeSlotCount < MAX_PROPERTIES_PER_HOST && (
          <Link to="/host/add-property" className="host-btn-primary">
            <PlusCircle size={16} />
            <span>
              Add Property ({MAX_PROPERTIES_PER_HOST - activeSlotCount} Slot
              {MAX_PROPERTIES_PER_HOST - activeSlotCount === 1 ? '' : 's'} Left)
            </span>
          </Link>
        )}
      </div>

      {banner.text && <div className={`host-banner ${banner.type}`}>{banner.text}</div>}

      {loading ? (
        <Loader
          text="Loading your properties..."
          subtext="Syncing active listings & 8-slot availability"
        />
      ) : myProperties.length === 0 ? (
        <div className="host-panel-card host-empty-state">
          <Building2 size={42} />
          <h3>No properties listed yet</h3>
          <Link to="/host/add-property" className="host-btn-primary">
            <PlusCircle size={16} />
            <span>Create First Listing</span>
          </Link>
        </div>
      ) : (
        <div className="host-cards-grid">
          {myProperties.map((prop) => {
            const img =
              prop.coverImage ||
              prop.images?.[0] ||
              'https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=600&q=80';
            const isSold = ['SOLD', 'DEAL_LOCKED'].includes(prop.status);

            return (
              <div key={prop._id} className="host-listing-card">
                <div className="host-listing-media">
                  <img src={img} alt={prop.title} />
                  <span
                    className={`host-status-pill is-${(prop.status || '').toLowerCase()}`}
                  >
                    {prop.status}
                  </span>
                </div>

                <div className="host-listing-body">
                  <span className="host-listing-kicker">
                    {prop.category} • {prop.totalArea} {prop.areaUnit || 'Sq. Ft.'}
                  </span>
                  <h3 className="host-listing-title">{prop.title}</h3>
                  <p className="host-listing-loc">
                    <MapPin size={13} /> {prop.location?.locality}, {prop.location?.city}
                  </p>

                  {editingPriceId === prop._id ? (
                    <div className="host-inline-editor">
                      <input
                        type="number"
                        value={draftPrice}
                        onChange={(e) => setDraftPrice(e.target.value)}
                      />
                      <button
                        type="button"
                        className="host-btn-primary"
                        disabled={busyId === prop._id}
                        onClick={() => handleSavePrice(prop._id)}
                      >
                        <Check size={14} />
                      </button>
                      <button
                        type="button"
                        className="host-btn-outline"
                        onClick={() => setEditingPriceId(null)}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ) : (
                    <div className="host-listing-footer">
                      <div className="host-listing-price">
                        <IndianRupee size={14} />
                        <strong>{formatINR(prop.totalPrice)}</strong>
                      </div>
                      <Link to={`/properties/${prop._id}`} className="host-btn-outline">
                        <span>Preview</span>
                        <ExternalLink size={13} />
                      </Link>
                    </div>
                  )}

                  {isSold ? (
                    <div className="host-action-strip">
                      <button
                        type="button"
                        className="host-btn-outline"
                        disabled={busyId === prop._id}
                        onClick={() => handleRemoveSoldProperty(prop)}
                      >
                        <Trash2 size={13} />
                        <span>Remove Sold Listing</span>
                      </button>
                    </div>
                  ) : (
                    <div className="host-action-strip">
                      <button
                        type="button"
                        className="host-btn-outline"
                        disabled={busyId === prop._id}
                        onClick={() => {
                          setEditingPriceId(prop._id);
                          setDraftPrice(String(prop.totalPrice || ''));
                        }}
                      >
                        <Edit3 size={13} />
                        <span>Edit Price</span>
                      </button>

                      <button
                        type="button"
                        className="host-btn-outline"
                        disabled={busyId === prop._id}
                        onClick={() => handleToggleStatus(prop)}
                      >
                        {prop.status === 'DELISTED' ? (
                          <>
                            <Eye size={13} />
                            <span>Activate</span>
                          </>
                        ) : (
                          <>
                            <EyeOff size={13} />
                            <span>Mark Unavailable</span>
                          </>
                        )}
                      </button>
                    </div>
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

export default MyProperties;
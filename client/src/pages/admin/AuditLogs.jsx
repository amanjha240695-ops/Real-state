import React, { useState, useEffect, useCallback } from 'react';
import { Archive, MapPin, RefreshCw } from 'lucide-react';
import propertyService from '../../features/properties/propertyService';
import api from '../../services/api';
import './AdminWorkspace.css';

export const AuditLogs = () => {
  const [deletedProperties, setDeletedProperties] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDeletedHistory = useCallback(async () => {
    try {
      setLoading(true);
      const [allRes, delistedRes] = await Promise.all([
        propertyService.getAllProperties({ status: '', limit: 300 }).catch(() => ({ data: [] })),
        api
          .get('/properties', { params: { status: 'DELISTED', limit: 200 } })
          .catch(() => ({ data: [] })),
      ]);

      const d1 = allRes?.data?.properties || allRes?.properties || allRes?.data || allRes;
      const d2 =
        delistedRes?.data?.data?.properties ||
        delistedRes?.data?.properties ||
        delistedRes?.data?.data ||
        delistedRes?.data ||
        delistedRes;

      const list1 = Array.isArray(d1) ? d1 : [];
      const list2 = Array.isArray(d2) ? d2 : [];

      const mapById = new Map();
      [...list1, ...list2].forEach((p) => {
        if (p && p._id && (p.archivedRecord?.isArchived || p.status === 'DELISTED')) {
          mapById.set(String(p._id), p);
        }
      });

      setDeletedProperties(Array.from(mapById.values()));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDeletedHistory();
  }, [fetchDeletedHistory]);

  const formatINR = (val) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);

  return (
    <div className="admin-module-page">
      <div className="admin-module-header">
        <div>
          <h1 className="admin-module-title">
            Deleted Properties History & Settlement Logs ({deletedProperties.length})
          </h1>
          <p className="admin-module-subtitle">
            Permanent audit trail of sold properties whose Host accounts were cleared and archived.
          </p>
        </div>

        <button
          type="button"
          className="admin-btn-outline"
          onClick={fetchDeletedHistory}
          disabled={loading}
        >
          <RefreshCw size={15} />
          <span>{loading ? 'Syncing...' : 'Refresh Logs'}</span>
        </button>
      </div>

      {loading ? (
        <div className="admin-panel-card admin-empty-box">Loading deleted history...</div>
      ) : deletedProperties.length === 0 ? (
        <div className="admin-panel-card admin-empty-box">
          <Archive size={40} />
          <h3>No deleted properties in history yet</h3>
          <p>
            Sold properties deleted after clearing Host accounts appear here permanently.
          </p>
        </div>
      ) : (
        <div className="admin-list-stack">
          {deletedProperties.map((prop) => (
            <div key={prop._id} className="admin-item-card">
              <div className="admin-item-main">
                <div className="admin-item-badges">
                  <span className="admin-pill is-red">DELETED & ARCHIVED</span>
                  <span className="admin-pill is-green">Host Account Cleared</span>
                </div>

                <h3 className="admin-item-title">{prop.title}</h3>
                <p className="admin-item-meta">
                  <MapPin size={14} /> {prop.location?.city}, {prop.location?.state} • Host:{' '}
                  <strong>{prop.host?.name || 'Owner'}</strong> ({prop.host?.email})
                </p>
                <p className="admin-chat-visible-text">
                  <strong>Settlement Record:</strong>{' '}
                  {prop.accountSettlement?.settlementNote || 'Account settled with Host'}{' '}
                  {prop.archivedRecord?.archivedAt &&
                    `• Deleted on ${new Date(
                      prop.archivedRecord.archivedAt
                    ).toLocaleDateString('en-IN')}`}
                </p>
              </div>

              <div className="admin-item-actions">
                <strong>{formatINR(prop.totalPrice)}</strong>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AuditLogs;
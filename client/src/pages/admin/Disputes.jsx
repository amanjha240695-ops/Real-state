import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Eye,
  EyeOff,
  ShieldCheck,
  RefreshCw,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
} from 'lucide-react';
import api from '../../services/api';
import './AdminWorkspace.css';

// Extract full unmasked text for Admin regardless of backend field naming
const getAdminUnmaskedText = (msg) =>
  msg.originalContent ||
  msg.rawContent ||
  msg.unmaskedContent ||
  msg.originalMessage ||
  msg.content ||
  '';

export const Disputes = () => {
  const [chatLogs, setChatLogs] = useState([]);
  const [filter, setFilter] = useState('FLAGGED'); // 'FLAGGED' | 'ALL'
  const [expandedThreadKey, setExpandedThreadKey] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [banner, setBanner] = useState({ type: '', text: '' });

  const loadChats = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api
        .get('/messages/admin/monitor')
        .catch(() => api.get('/messages').catch(() => ({ data: [] })));

      const raw = res?.data?.messages || res?.data?.data || res?.data || res;
      const list = Array.isArray(raw) ? raw : [];
      setChatLogs(list);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadChats();
  }, [loadChats]);

  const handleDisclosure = async (e, messageId, decision) => {
    e.stopPropagation();
    try {
      setBusyId(messageId);
      const res = await api.patch(`/messages/admin/${messageId}/disclosure`, { decision });
      const updated = res?.data?.data || res?.data;
      setChatLogs((prev) => prev.map((m) => (m._id === messageId ? { ...m, ...updated } : m)));
      setBanner({
        type: 'is-success',
        text:
          decision === 'APPROVED'
            ? 'Approved! Contact details are now visible in the Buyer-Host chat.'
            : 'Contact details kept masked for Buyer & Host (still visible to Admin).',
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

  const conversationThreads = useMemo(() => {
    const map = new Map();
    chatLogs.forEach((msg) => {
      const propId = msg.property?._id || msg.property || 'general';
      const threadKey = String(msg.conversationId || msg.roomId || propId);

      if (!map.has(threadKey)) {
        map.set(threadKey, {
          key: threadKey,
          propertyTitle: msg.property?.title || 'Property Inquiry Chat',
          messages: [],
          flaggedCount: 0,
          participants: new Set(),
        });
      }

      const group = map.get(threadKey);
      group.messages.push(msg);
      if (msg.wasRedacted) group.flaggedCount += 1;
      if (msg.sender?.name) {
        group.participants.add(`${msg.sender.name} (${msg.senderRole || 'User'})`);
      }
    });

    return Array.from(map.values()).map((g) => ({
      ...g,
      messages: [...g.messages].sort(
        (a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0)
      ),
      participantList: Array.from(g.participants).join(' ↔ ') || 'Buyer & Host',
    }));
  }, [chatLogs]);

  const flaggedThreadCount = conversationThreads.filter((t) => t.flaggedCount > 0).length;
  const displayedThreads =
    filter === 'FLAGGED'
      ? conversationThreads.filter((t) => t.flaggedCount > 0)
      : conversationThreads;

  return (
    <div className="admin-module-page">
      <div className="admin-module-header">
        <div>
          <h1 className="admin-module-title">Chat Privacy Monitor & Disclosure Permissions</h1>
          <p className="admin-module-subtitle">
            Full Admin visibility into all Buyer–Host messages, including unmasked phone numbers,
            emails, and restricted contact attempts.
          </p>
        </div>

        <button
          type="button"
          className="admin-btn-outline"
          onClick={loadChats}
          disabled={loading}
        >
          <RefreshCw size={15} />
          <span>{loading ? 'Syncing...' : 'Refresh Logs'}</span>
        </button>
      </div>

      {banner.text && <div className={`admin-banner ${banner.type}`}>{banner.text}</div>}

      <div className="admin-tabs-row">
        <button
          type="button"
          className={`admin-tab-chip ${filter === 'FLAGGED' ? 'is-active' : ''}`}
          onClick={() => setFilter('FLAGGED')}
        >
          Masked Contact Attempts ({flaggedThreadCount})
        </button>
        <button
          type="button"
          className={`admin-tab-chip ${filter === 'ALL' ? 'is-active' : ''}`}
          onClick={() => setFilter('ALL')}
        >
          All Platform Conversations ({conversationThreads.length})
        </button>
      </div>

      {loading ? (
        <div className="admin-panel-card admin-empty-box">Loading chat threads...</div>
      ) : displayedThreads.length === 0 ? (
        <div className="admin-panel-card admin-empty-box">
          <ShieldCheck size={40} />
          <h3>No conversations under this filter</h3>
        </div>
      ) : (
        <div className="admin-list-stack">
          {displayedThreads.map((thread) => {
            const isOpen = expandedThreadKey === thread.key;
            const latestMsg = thread.messages[thread.messages.length - 1];

            return (
              <div
                key={thread.key}
                className={`admin-item-card ${thread.flaggedCount > 0 ? 'is-flagged' : ''}`}
                style={{ cursor: 'pointer', flexDirection: 'column', alignItems: 'stretch' }}
                onClick={() => setExpandedThreadKey(isOpen ? null : thread.key)}
              >
                <div className="admin-item-main" style={{ width: '100%' }}>
                  <div
                    className="admin-item-badges"
                    style={{ justifyContent: 'space-between', width: '100%' }}
                  >
                    <div className="admin-inline-actions">
                      <span className="admin-pill is-blue">
                        <MessageSquare size={12} /> {thread.messages.length} Messages
                      </span>
                      <strong>{thread.propertyTitle}</strong>
                      <span>• {thread.participantList}</span>
                      {thread.flaggedCount > 0 && (
                        <span className="admin-pill is-amber">
                          {thread.flaggedCount} Masked Attempt(s)
                        </span>
                      )}
                    </div>

                    <span className="admin-btn-outline">
                      {isOpen ? (
                        <>
                          <ChevronUp size={14} /> Hide Full Chat
                        </>
                      ) : (
                        <>
                          <ChevronDown size={14} /> View Full Chat
                        </>
                      )}
                    </span>
                  </div>

                  {!isOpen && latestMsg && (
                    <p className="admin-chat-visible-text">
                      <strong>
                        Latest Unmasked ({latestMsg.sender?.name || latestMsg.senderRole}):
                      </strong>{' '}
                      {getAdminUnmaskedText(latestMsg)}
                    </p>
                  )}

                  {isOpen && (
                    <div
                      className="admin-list-stack"
                      style={{ marginTop: '0.85rem' }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {thread.messages.map((msg) => {
                        const actualMessage = getAdminUnmaskedText(msg);

                        return (
                          <div key={msg._id} className="admin-secret-box">
                            <div className="admin-item-badges">
                              <span className="admin-pill is-blue">{msg.senderRole}</span>
                              <strong>{msg.sender?.name || 'Member'}</strong>
                              {msg.createdAt && (
                                <span>
                                  • {new Date(msg.createdAt).toLocaleString('en-IN')}
                                </span>
                              )}
                              {msg.wasRedacted && (
                                <span
                                  className={`admin-pill ${
                                    msg.disclosureStatus === 'APPROVED' ? 'is-green' : 'is-red'
                                  }`}
                                >
                                  {msg.disclosureStatus === 'APPROVED'
                                    ? 'Unlocked in User Chat'
                                    : `Masked for Users (${msg.disclosureStatus || 'PENDING'})`}
                                </span>
                              )}
                            </div>

                            {/* Always show full unmasked text to Admin */}
                            <p className="admin-chat-visible-text">
                              <strong>Actual Message Sent (Full Admin Access):</strong>{' '}
                              {actualMessage}
                            </p>

                            {msg.wasRedacted && (
                              <>
                                <p className="admin-item-meta">
                                  <AlertTriangle size={13} />{' '}
                                  <strong>What Users Currently See:</strong> {msg.content}
                                </p>

                                <div
                                  className="admin-inline-actions"
                                  style={{ marginTop: '0.5rem' }}
                                >
                                  {msg.disclosureStatus !== 'APPROVED' && (
                                    <button
                                      type="button"
                                      className="admin-btn-success"
                                      disabled={busyId === msg._id}
                                      onClick={(e) => handleDisclosure(e, msg._id, 'APPROVED')}
                                    >
                                      <Eye size={14} />
                                      <span>Approve & Reveal in Chat</span>
                                    </button>
                                  )}

                                  {msg.disclosureStatus !== 'REJECTED' && (
                                    <button
                                      type="button"
                                      className="admin-btn-danger"
                                      disabled={busyId === msg._id}
                                      onClick={(e) => handleDisclosure(e, msg._id, 'REJECTED')}
                                    >
                                      <EyeOff size={14} />
                                      <span>Keep Masked from Users</span>
                                    </button>
                                  )}
                                </div>
                              </>
                            )}
                          </div>
                        );
                      })}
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

export default Disputes;
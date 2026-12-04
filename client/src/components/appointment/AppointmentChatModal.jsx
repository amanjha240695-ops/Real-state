import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ShieldAlert, Send, X, Lock } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import './AppointmentChatModal.css';

export const AppointmentChatModal = ({ appointment, onClose }) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  const appointmentId = appointment?._id;
  const currentUserId = user?._id || user?.id;

  const fetchMessages = useCallback(
    async (silent = false) => {
      if (!appointmentId) return;
      try {
        if (!silent) setLoading(true);
        const res = await api.get(`/messages/${appointmentId}`);
        const list = res?.data?.data || res?.data || [];
        setMessages(Array.isArray(list) ? list : []);
      } catch (err) {
        if (!silent) console.error('Failed to load chat:', err.message);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [appointmentId]
  );

  useEffect(() => {
    fetchMessages(false);
    const timer = setInterval(() => fetchMessages(true), 4000);
    return () => clearInterval(timer);
  }, [fetchMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || sending) return;

    try {
      setSending(true);
      const res = await api.post(`/messages/${appointmentId}`, {
        content: text.trim(),
      });
      const created = res?.data?.data || res?.data;
      if (created) {
        setMessages((prev) => [...prev, created]);
      }
      setText('');
    } catch (err) {
      alert(err.response?.data?.message || 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  if (!appointment) return null;

  const counterpartName =
    user?.role === 'HOST'
      ? appointment.buyer?.name || 'Verified Buyer'
      : appointment.host?.name || 'Property Host';

  return (
    <div className="chat-modal-backdrop" onClick={onClose}>
      <div className="chat-modal-window" onClick={(e) => e.stopPropagation()}>
        <div className="chat-modal-header">
          <div className="chat-header-info">
            <h3>
              <Lock size={16} /> {counterpartName}
            </h3>
            <p>{appointment.property?.title || 'Verified Property Visit Chat'}</p>
          </div>
          <button type="button" className="chat-close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="chat-privacy-banner">
          <ShieldAlert size={16} style={{ flexShrink: 0 }} />
          <span>
            Privacy Shield Active: Phone numbers, emails, and external links are automatically masked & monitored for escrow safety.
          </span>
        </div>

        <div className="chat-messages-body">
          {loading ? (
            <div className="chat-empty-state">Loading secure conversation...</div>
          ) : messages.length === 0 ? (
            <div className="chat-empty-state">
              No messages yet. Coordinate site visit timing, landmark directions, or property queries safely here.
            </div>
          ) : (
            messages.map((msg) => {
              const senderId = msg.sender?._id || msg.sender;
              const isMine = senderId?.toString() === currentUserId?.toString();

              return (
                <div
                  key={msg._id}
                  className={`chat-bubble-row ${isMine ? 'mine' : 'theirs'}`}
                >
                  <span className="chat-sender-meta">
                    {isMine ? 'You' : msg.sender?.name || msg.senderRole} •{' '}
                    {new Date(msg.createdAt).toLocaleTimeString('en-IN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  <div className="chat-bubble">{msg.content}</div>
                  {msg.wasRedacted && (
                    <span className="chat-redacted-note">
                      Contact info was automatically masked by Privacy Shield
                    </span>
                  )}
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        <form className="chat-input-footer" onSubmit={handleSend}>
          <input
            type="text"
            className="chat-text-input"
            placeholder="Write a message (no phone numbers or links)..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={2000}
          />
          <button
            type="submit"
            className="btn-primary chat-send-btn"
            disabled={sending || !text.trim()}
          >
            <Send size={15} /> Send
          </button>
        </form>
      </div>
    </div>
  );
};

export default AppointmentChatModal;
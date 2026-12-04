import React, { useState } from 'react';
import { Mail, Phone, MapPin } from 'lucide-react';
import './PublicPages.css';

export const Contact = () => {
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="public-info-page">
      <div className="public-info-container">
        <div className="public-info-hero">
          <span className="public-info-badge">
            <Mail size={15} /> Support & Escrow Desk
          </span>
          <h1 className="public-info-title">Contact Governance & Support</h1>
          <p className="public-info-lead">
            Need help with escrow refunds, KYC verification, or legal sale deed documentation?
            Reach out to our team.
          </p>
        </div>

        <div className="public-pillars-grid">
          <div className="public-pillar-card">
            <div className="public-pillar-icon">
              <Mail size={20} />
            </div>
            <h3>Escrow & Legal Desk</h3>
            <p>support@realestate-escrow.in</p>
          </div>

          <div className="public-pillar-card">
            <div className="public-pillar-icon">
              <Phone size={20} />
            </div>
            <h3>Helpdesk Hours</h3>
            <p>Mon – Sat, 9:30 AM – 7:00 PM IST</p>
          </div>

          <div className="public-pillar-card">
            <div className="public-pillar-icon">
              <MapPin size={20} />
            </div>
            <h3>Operations Hub</h3>
            <p>New Delhi & Gurugram, NCR</p>
          </div>
        </div>

        <div className="public-info-hero">
          {submitted && (
            <div className="public-alert-ok">
              Your message has been logged. Our support team will respond within 24 hours.
            </div>
          )}

          <form className="public-contact-form" onSubmit={handleSubmit}>
            <div className="public-form-row">
              <div className="public-form-group">
                <label htmlFor="c-name">Full Name</label>
                <input id="c-name" type="text" required placeholder="Enter your name" />
              </div>
              <div className="public-form-group">
                <label htmlFor="c-email">Email Address</label>
                <input id="c-email" type="email" required placeholder="you@example.com" />
              </div>
            </div>

            <div className="public-form-group">
              <label htmlFor="c-msg">How can we help?</label>
              <textarea
                id="c-msg"
                rows={4}
                required
                placeholder="Describe your property, escrow, or verification query..."
              />
            </div>

            <button type="submit" className="public-submit-btn">
              Send Message
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Contact;
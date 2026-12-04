import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  ShieldCheck,
  Lock,
  Mail,
  ArrowUpRight,
  UserCheck,
  X,
  KeyRound,
} from 'lucide-react';
import './Footer.css';

export const Footer = () => {
  const [showAgentModal, setShowAgentModal] = useState(false);

  return (
    <footer className="app-footer">
      <div className="footer-container">
        {/* Col 1: Brand & Escrow Trust Statement */}
        <div className="footer-col brand-col">
          <Link to="/" className="footer-logo">
            <div className="logo-icon-wrap">
              <Building2 size={24} color="#174EA6" />
            </div>
            <span className="logo-text">RealEstate</span>
          </Link>
          <p className="footer-tagline">
            India's first double-commitment 5% escrow real estate marketplace. Eliminating
            fraudulent visits, ghost hosts, and fake listings with mandatory Aadhaar KYC.
          </p>
          <div className="escrow-assurance-pill">
            <ShieldCheck size={16} color="#B7E8CE" />
            <span>Escrow funds held with RBI-compliant partner banks</span>
          </div>
        </div>

        {/* Col 2: Marketplace Links */}
        <div className="footer-col">
          <h4 className="footer-heading">Marketplace</h4>
          <ul className="footer-links">
            <li><Link to="/properties?category=VILLA">Luxury Villas</Link></li>
            <li><Link to="/properties?category=APARTMENT">Apartments & Flats</Link></li>
            <li><Link to="/properties?category=COMMERCIAL">Commercial Offices</Link></li>
            <li><Link to="/properties?category=LAND">Residential Plots</Link></li>
            <li><Link to="/properties">Browse All Listings</Link></li>
          </ul>
        </div>

        {/* Col 3: Escrow & Process */}
        <div className="footer-col">
          <h4 className="footer-heading">Trust & Security</h4>
          <ul className="footer-links">
            <li><Link to="/about">5% Double Escrow Model</Link></li>
            <li><Link to="/about">Aadhaar KYC Process</Link></li>
            <li><Link to="/about">48-Hour Host SLA</Link></li>
            <li><Link to="/about">No-Show Penalty Rules</Link></li>
            <li><Link to="/contact">Dispute Resolution Center</Link></li>
            <li>
              <a
                href="#become-an-agent"
                onClick={(e) => {
                  e.preventDefault();
                  setShowAgentModal(true);
                }}
              >
                Become an Agent
              </a>
            </li>
          </ul>
        </div>

        {/* Col 4: Platform Contact & Host CTA */}
        <div className="footer-col">
          <h4 className="footer-heading">Become an Owner/Host</h4>
          <p className="footer-info-text">
            List your verified residential or commercial property and get committed, pre-screened
            buyers.
          </p>
          <Link to="/buyer/profile?tab=kyc" className="btn-primary host-cta-btn">
            <span>List Your Property</span>
            <ArrowUpRight size={16} />
          </Link>

          <div className="footer-contact-items">
            <div className="contact-item">
              <Mail size={14} />
              <span>support@realestate.com</span>
            </div>
            <div className="contact-item">
              <Lock size={14} />
              <span>256-Bit SSL Encrypted Escrow Ledger</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar: Copyright & Terms */}
      <div className="footer-bottom">
        <div className="footer-bottom-container">
          <p>© 2026 RealEstate Escrow Marketplace. All rights reserved.</p>
          <div className="bottom-links">
            <Link to="/about">Privacy Policy</Link>
            <span>•</span>
            <Link to="/about">Escrow Agreement</Link>
            <span>•</span>
            <Link to="/about">Terms of Service</Link>
          </div>
        </div>
      </div>

      {/* Invite-Only Field Agent Info Modal */}
      {showAgentModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1200,
            padding: '1rem',
          }}
          onClick={() => setShowAgentModal(false)}
        >
          <div
            style={{
              background: 'var(--bg-surface, #ffffff)',
              color: 'var(--text-primary, #0f172a)',
              border: '1px solid var(--border-light, #e2e8f0)',
              borderRadius: '14px',
              maxWidth: '460px',
              width: '100%',
              padding: '1.5rem',
              boxShadow: '0 20px 45px rgba(15, 23, 42, 0.25)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '0.75rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <UserCheck size={20} color="#15966A" />
                <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Become a Verified Field Agent</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAgentModal(false)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'inherit',
                }}
              >
                <X size={18} />
              </button>
            </div>

            <p style={{ fontSize: '0.9rem', lineHeight: 1.55, marginBottom: '0.85rem' }}>
              Field Agents coordinate property site visits and earn <strong>1%–2% commission</strong>{' '}
              on every closed escrow deal. To prevent fake profiles, Agent accounts are{' '}
              <strong>Invite-Only</strong>:
            </p>

            <ul style={{ fontSize: '0.86rem', paddingLeft: '1.2rem', marginBottom: '1.1rem' }}>
              <li style={{ marginBottom: '0.4rem' }}>
                Ask a verified <strong>Property Owner (Host)</strong> (up to 5 agents per Host) or{' '}
                <strong>Platform Admin</strong> to send you a single-use onboarding link.
              </li>
              <li>
                Open your one-time invite link within its validity window (15–60 mins) to complete
                Aadhaar KYC and unlock your Agent Dashboard.
              </li>
            </ul>

            <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end' }}>
              <Link
                to="/contact"
                className="btn-outline"
                onClick={() => setShowAgentModal(false)}
              >
                Request Admin Invite
              </Link>
              <Link
                to="/login"
                className="btn-primary"
                onClick={() => setShowAgentModal(false)}
              >
                <KeyRound size={14} />
                <span>Agent Sign In</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
};

export default Footer;
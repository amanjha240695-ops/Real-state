import React from 'react';
import { ShieldCheck, Lock, FileCheck2, EyeOff } from 'lucide-react';
import './PublicPages.css';

export const About = () => {
  return (
    <div className="public-info-page">
      <div className="public-info-container">
        <div className="public-info-hero">
          <span className="public-info-badge">
            <ShieldCheck size={15} /> Escrow-Protected Real Estate Exchange
          </span>
          <h1 className="public-info-title">Transparent, Fraud-Free Property Transactions</h1>
          <p className="public-info-lead">
            Built with double-sided 5% escrow commitment, mandatory KYC verification,
            privacy-shielded communication, and 48-hour legal deed execution so both Buyers
            and Hosts close deals with complete confidence.
          </p>
        </div>

        <div className="public-pillars-grid">
          <div className="public-pillar-card">
            <div className="public-pillar-icon">
              <Lock size={20} />
            </div>
            <h3>5% + 5% Double Escrow</h3>
            <p>
              Both Buyer and Host commit a refundable 5% escrow token, eliminating fake site
              visits and last-minute backing out.
            </p>
          </div>

          <div className="public-pillar-card">
            <div className="public-pillar-icon">
              <ShieldCheck size={20} />
            </div>
            <h3>Verified Hosts & Max 2 Slots</h3>
            <p>
              Every Host undergoes identity KYC verification and is capped at 2 active listings
              to prevent broker spam.
            </p>
          </div>

          <div className="public-pillar-card">
            <div className="public-pillar-icon">
              <EyeOff size={20} />
            </div>
            <h3>Privacy-Shield Chat</h3>
            <p>
              Phone numbers, emails, and external links are automatically masked until authorized
              by platform governance.
            </p>
          </div>

          <div className="public-pillar-card">
            <div className="public-pillar-icon">
              <FileCheck2 size={20} />
            </div>
            <h3>48-Hour Legal Deed Delivery</h3>
            <p>
              Once a deal is locked, official sale records and legal deed PDFs are delivered to
              all parties within 48 hours.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default About;
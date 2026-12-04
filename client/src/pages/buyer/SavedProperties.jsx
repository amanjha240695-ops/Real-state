import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, Search } from 'lucide-react';
import './BuyerWorkspace.css';

export const SavedProperties = () => {
  return (
    <div className="buyer-module-page">
      <div className="buyer-module-header">
        <div>
          <h1 className="buyer-module-title">Shortlisted Properties</h1>
          <p className="buyer-module-subtitle">
            Explore verified listings and schedule escrow-backed site visits directly.
          </p>
        </div>
        <Link to="/properties" className="buyer-btn-primary">
          <Search size={15} />
          <span>Browse All Listings</span>
        </Link>
      </div>

      <div className="buyer-panel-card buyer-empty-box">
        <Heart size={40} />
        <h3>Ready to book your next site visit?</h3>
        <p>
          Browse verified residential and commercial properties with standardized Sq. Ft. pricing.
        </p>
      </div>
    </div>
  );
};

export default SavedProperties;
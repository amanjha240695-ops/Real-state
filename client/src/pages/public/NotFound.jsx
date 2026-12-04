import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Home, Search } from 'lucide-react';
import './PublicPages.css';

export const NotFound = () => {
  return (
    <div className="public-info-page">
      <div className="public-info-container">
        <div className="public-info-hero">
          <span className="public-info-badge">
            <Compass size={15} /> Error 404 • Page Not Found
          </span>
          <h1 className="public-info-title">This page does not exist or has moved</h1>
          <p className="public-info-lead">
            The link you opened might be outdated or the property listing may have been archived.
          </p>

          <div className="public-form-row">
            <Link to="/" className="public-submit-btn">
              <Home size={16} />
              <span>Return to Home</span>
            </Link>
            <Link to="/properties" className="public-submit-btn">
              <Search size={16} />
              <span>Explore Live Properties</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
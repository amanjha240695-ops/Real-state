import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Bed, Bath, Maximize2, ShieldCheck, ArrowRight } from 'lucide-react';
import './PropertyCard.css';

export const PropertyCard = ({ property }) => {
  if (!property) return null;

  // Pricing calculations
  const price = property.totalPrice || property.pricing?.expectedPrice || property.price || 0;
  const tokenFee = Math.round((price * 5) / 100);

  // Formatting currency in INR
  const formatINR = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  const imageSrc =
    property.images?.[0]?.url ||
    property.images?.[0] ||
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80';

  return (
    <div className="property-card">
      {/* Property Image & Status Badges */}
      <div className="property-image-wrapper">
        <img src={imageSrc} alt={property.title} className="property-img" loading="lazy" />
        
        <div className="badge-row-top">
          <span className={`status-badge badge-${property.status?.toLowerCase() || 'active'}`}>
            {property.status === 'DEAL_LOCKED' ? 'Deal Locked' : property.category || 'VILLA'}
          </span>
          <span className="escrow-badge">
            <ShieldCheck size={14} /> 5% Escrow
          </span>
        </div>

        <div className="token-indicator-overlay">
          <span>Booking Token:</span>
          <strong>{formatINR(tokenFee)}</strong>
        </div>
      </div>

      {/* Property Content Details */}
      <div className="property-body">
        <div className="price-row">
          <div className="property-price">{formatINR(price)}</div>
          <span className="price-type">Expected Price</span>
        </div>

        <h3 className="property-title" title={property.title}>
          {property.title}
        </h3>

        <div className="property-location">
          <MapPin size={15} />
          <span>
            {property.location?.city || property.location?.address || 'Prime Location'}
          </span>
        </div>

        {/* Property Specs (Beds, Baths, Area) */}
        <div className="property-specs">
          {property.features?.bedrooms && (
            <div className="spec-item">
              <Bed size={15} />
              <span>{property.features.bedrooms} Beds</span>
            </div>
          )}
          {property.features?.bathrooms && (
            <div className="spec-item">
              <Bath size={15} />
              <span>{property.features.bathrooms} Baths</span>
            </div>
          )}
          <div className="spec-item">
            <Maximize2 size={15} />
            <span>{property.features?.builtUpArea || property.area || '2,400'} sq.ft</span>
          </div>
        </div>

        {/* Card Footer Actions */}
        <div className="property-footer">
          <Link to={`/properties/${property._id}`} className="btn-primary card-action-btn">
            <span>View & Schedule</span>
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default PropertyCard;
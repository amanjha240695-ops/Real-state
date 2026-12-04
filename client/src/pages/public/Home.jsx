import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Search, 
  MapPin, 
  Home as HomeIcon, 
  IndianRupee, 
  ShieldCheck 
} from 'lucide-react';
import { PropertyCard } from '../../components/property/PropertyCard';
import propertyService from '../../features/properties/propertyService';
import './Home.css';

export const Home = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('ALL');
  const [searchParams, setSearchParams] = useState({
    location: '',
    propertyType: 'ALL',
    maxPrice: '',
  });

  const [featuredProperties, setFeaturedProperties] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        setLoading(true);
        const res = await propertyService.getAllProperties({ limit: 6 });
        // Backend response structure handling (res.data or res.properties or res)
        const list = res?.data?.properties || res?.properties || res?.data || [];
        setFeaturedProperties(Array.isArray(list) ? list : []);
      } catch (err) {
        console.error('Failed to load properties:', err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchFeatured();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const query = new URLSearchParams();
    if (searchParams.location) query.append('location', searchParams.location);
    if (activeTab !== 'ALL') query.append('category', activeTab);
    if (searchParams.maxPrice) query.append('maxPrice', searchParams.maxPrice);
    navigate(`/properties?${query.toString()}`);
  };

  return (
    <div className="home-page">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-overlay"></div>
        <div className="hero-content">
          <div className="hero-badge">
            <ShieldCheck size={16} color="#B7E8CE" />
            <span>100% Aadhaar Verified Real Estate & 5% Escrow</span>
          </div>

          <h1 className="hero-title">
            Discover Verified Properties With Zero Fraud Risk
          </h1>

          <p className="hero-subtitle">
            Directly connect with genuine owners. Schedule site visits with our protected 5% double-commitment escrow.
          </p>

          {/* HouseLand-style Search Container */}
          <div className="search-card">
            <div className="search-tabs">
              {['ALL', 'VILLA', 'APARTMENT', 'COMMERCIAL', 'LAND'].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  className={`search-tab-btn ${activeTab === tab ? 'active' : ''}`}
                  onClick={() => setActiveTab(tab)}
                >
                  {tab === 'ALL' ? 'All Properties' : tab.charAt(0) + tab.slice(1).toLowerCase()}
                </button>
              ))}
            </div>

            <form className="search-form" onSubmit={handleSearch}>
              <div className="form-group">
                <label htmlFor="search-location">
                  <MapPin size={16} /> Location
                </label>
                <input
                  id="search-location"
                  type="text"
                  placeholder="City, locality or area"
                  value={searchParams.location}
                  onChange={(e) => setSearchParams({ ...searchParams, location: e.target.value })}
                />
              </div>

              <div className="form-group-divider"></div>

              <div className="form-group">
                <label htmlFor="search-type">
                  <HomeIcon size={16} /> Property Type
                </label>
                <select
                  id="search-type"
                  value={searchParams.propertyType}
                  onChange={(e) => setSearchParams({ ...searchParams, propertyType: e.target.value })}
                >
                  <option value="ALL">Any Type</option>
                  <option value="VILLA">Luxury Villa</option>
                  <option value="APARTMENT">Apartment</option>
                  <option value="PLOT">Residential Plot</option>
                  <option value="COMMERCIAL">Commercial Space</option>
                </select>
              </div>

              <div className="form-group-divider"></div>

              <div className="form-group">
                <label htmlFor="search-price">
                  <IndianRupee size={16} /> Max Budget (INR)
                </label>
                <input
                  id="search-price"
                  type="number"
                  placeholder="Max Price (e.g. 8500000)"
                  value={searchParams.maxPrice}
                  onChange={(e) => setSearchParams({ ...searchParams, maxPrice: e.target.value })}
                />
              </div>

              <button type="submit" className="btn-primary search-submit-btn">
                <Search size={18} />
                <span>Search</span>
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Trust & Escrow Guarantee Banner */}
      <section className="features-banner">
        <div className="feature-item">
          <div className="feature-num">5%</div>
          <div>
            <h4>Double Escrow Lock</h4>
            <p>Both Buyer & Host commit 5% to guarantee actual site visit presence.</p>
          </div>
        </div>

        <div className="feature-item">
          <div className="feature-num">100%</div>
          <div>
            <h4>Aadhaar Verified</h4>
            <p>No anonymous listings. Full KYC compliance before any interaction.</p>
          </div>
        </div>

        <div className="feature-item">
          <div className="feature-num">48h</div>
          <div>
            <h4>Instant Host SLA</h4>
            <p>Host must confirm within 48 hours or full token automatically refunds.</p>
          </div>
        </div>
      </section>

      {/* Featured Verified Properties Section */}
      <section className="featured-section">
        <div className="section-header">
          <div>
            <span className="section-subtitle">Handpicked Deals</span>
            <h2 className="section-title">Featured Verified Properties</h2>
          </div>
          <button 
            type="button" 
            className="btn-outline" 
            onClick={() => navigate('/properties')}
          >
            Explore All Listings
          </button>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
            Loading verified properties from server...
          </div>
        ) : featuredProperties.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
            No active properties found in database yet.
          </div>
        ) : (
          <div className="properties-grid">
            {featuredProperties.map((prop) => (
              <PropertyCard key={prop._id} property={prop} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default Home;
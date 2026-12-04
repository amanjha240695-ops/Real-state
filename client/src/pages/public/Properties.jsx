import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { 
  Search, 
  SlidersHorizontal, 
  MapPin, 
  Home, 
  IndianRupee, 
  Bed, 
  RotateCcw, 
  ShieldCheck,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { PropertyCard } from '../../components/property/PropertyCard';
import propertyService from '../../features/properties/propertyService';
import './Properties.css';

export const Properties = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const [filters, setFilters] = useState({
    search: searchParams.get('location') || searchParams.get('search') || '',
    city: searchParams.get('city') || '',
    category: searchParams.get('category') || '',
    listingType: searchParams.get('listingType') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    bedrooms: searchParams.get('bedrooms') || '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
  });

  const [properties, setProperties] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 9,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const fetchProperties = useCallback(async (pageToLoad = 1) => {
    try {
      setLoading(true);
      const queryPayload = {
        page: pageToLoad,
        limit: 9,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
      };

      if (filters.search.trim()) queryPayload.search = filters.search.trim();
      if (filters.city.trim()) queryPayload.city = filters.city.trim();
      if (filters.category) queryPayload.category = filters.category;
      if (filters.listingType) queryPayload.listingType = filters.listingType;
      if (filters.minPrice) queryPayload.minPrice = filters.minPrice;
      if (filters.maxPrice) queryPayload.maxPrice = filters.maxPrice;
      if (filters.bedrooms) queryPayload.bedrooms = filters.bedrooms;

      const res = await propertyService.getAllProperties(queryPayload);
      const data = res?.data || res;

      setProperties(Array.isArray(data?.properties) ? data.properties : []);
      if (data?.pagination) {
        setPagination(data.pagination);
      }
    } catch (err) {
      console.error('Error fetching properties:', err.message);
      setProperties([]);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchProperties(1);
  }, [fetchProperties]);

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleSortChange = (e) => {
    const val = e.target.value;
    if (val === 'price_asc') {
      setFilters((prev) => ({ ...prev, sortBy: 'totalPrice', sortOrder: 'asc' }));
    } else if (val === 'price_desc') {
      setFilters((prev) => ({ ...prev, sortBy: 'totalPrice', sortOrder: 'desc' }));
    } else {
      setFilters((prev) => ({ ...prev, sortBy: 'createdAt', sortOrder: 'desc' }));
    }
  };

  const handleResetFilters = () => {
    setFilters({
      search: '',
      city: '',
      category: '',
      listingType: '',
      minPrice: '',
      maxPrice: '',
      bedrooms: '',
      sortBy: 'createdAt',
      sortOrder: 'desc',
    });
    setSearchParams({});
  };

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > pagination.totalPages) return;
    fetchProperties(newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="properties-catalog-page">
      <div className="catalog-top-banner">
        <div className="catalog-banner-inner">
          <div>
            <span className="catalog-eyebrow">
              <ShieldCheck size={14} /> 100% Aadhaar Verified Owners • 5% Escrow Protected
            </span>
            <h1 className="catalog-heading">Explore Verified Properties</h1>
          </div>

          <div className="catalog-quick-search">
            <Search size={18} className="search-bar-icon" />
            <input
              type="text"
              placeholder="Search by title, locality, or city..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="catalog-layout-container">
        <button
          type="button"
          className="btn-outline mobile-filter-toggle"
          onClick={() => setMobileFilterOpen((prev) => !prev)}
        >
          <SlidersHorizontal size={16} />
          <span>{mobileFilterOpen ? 'Hide Filters' : 'Show Filters'}</span>
        </button>

        <aside className={`filters-sidebar ${mobileFilterOpen ? 'open' : ''}`}>
          <div className="sidebar-header">
            <h3>
              <SlidersHorizontal size={16} /> Filter Listings
            </h3>
            <button type="button" className="reset-link-btn" onClick={handleResetFilters}>
              <RotateCcw size={13} /> Reset
            </button>
          </div>

          <div className="filter-block">
            <label><MapPin size={14} /> City</label>
            <input
              type="text"
              placeholder="e.g. New Delhi, Noida, Patna"
              value={filters.city}
              onChange={(e) => handleFilterChange('city', e.target.value)}
            />
          </div>

          <div className="filter-block">
            <label><Home size={14} /> Property Category</label>
            <div className="category-chips-wrap">
              {[
                { val: '', label: 'All' },
                { val: 'Apartment', label: 'Apartment' },
                { val: 'Villa', label: 'Villa' },
                { val: 'Independent House', label: 'Independent House' },
                { val: 'Residential Plot', label: 'Plot / Land' },
                { val: 'Commercial Property', label: 'Commercial' },
              ].map((cat) => (
                <button
                  key={cat.val}
                  type="button"
                  className={`filter-chip ${filters.category === cat.val ? 'active' : ''}`}
                  onClick={() => handleFilterChange('category', cat.val)}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-block">
            <label>Transaction Type</label>
            <select
              value={filters.listingType}
              onChange={(e) => handleFilterChange('listingType', e.target.value)}
            >
              <option value="">Buy & Rent (All)</option>
              <option value="SELL">For Sale (Buy)</option>
              <option value="RENT">For Rent</option>
            </select>
          </div>

          <div className="filter-block">
            <label><IndianRupee size={14} /> Budget Range (INR)</label>
            <div className="price-inputs-row">
              <input
                type="number"
                placeholder="Min ₹"
                value={filters.minPrice}
                onChange={(e) => handleFilterChange('minPrice', e.target.value)}
              />
              <span>to</span>
              <input
                type="number"
                placeholder="Max ₹"
                value={filters.maxPrice}
                onChange={(e) => handleFilterChange('maxPrice', e.target.value)}
              />
            </div>
          </div>

          <div className="filter-block">
            <label><Bed size={14} /> Bedrooms (BHK)</label>
            <div className="bhk-pills-row">
              {['', '1', '2', '3', '4'].map((bhk) => (
                <button
                  key={bhk}
                  type="button"
                  className={`bhk-pill ${filters.bedrooms === bhk ? 'active' : ''}`}
                  onClick={() => handleFilterChange('bedrooms', bhk)}
                >
                  {bhk === '' ? 'Any' : `${bhk} BHK`}
                </button>
              ))}
            </div>
          </div>
        </aside>

        <section className="catalog-results-area">
          <div className="results-toolbar">
            <p className="results-count-text">
              Showing <strong>{properties.length}</strong> of <strong>{pagination.total}</strong> verified properties
            </p>

            <div className="sort-control">
              <label htmlFor="sort-select">Sort by:</label>
              <select id="sort-select" onChange={handleSortChange}>
                <option value="newest">Newest Listings</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="catalog-empty-card">
              <p>Searching verified database...</p>
            </div>
          ) : properties.length === 0 ? (
            <div className="catalog-empty-card">
              <Home size={44} color="#64748B" />
              <h3>No properties match your filters</h3>
              <p>Try clearing some filters or searching a broader city or budget range.</p>
              <button type="button" className="btn-primary" onClick={handleResetFilters}>
                Reset All Filters
              </button>
            </div>
          ) : (
            <>
              <div className="catalog-properties-grid">
                {properties.map((prop) => (
                  <PropertyCard key={prop._id} property={prop} />
                ))}
              </div>

              {pagination.totalPages > 1 && (
                <div className="catalog-pagination">
                  <button
                    type="button"
                    className="btn-outline page-nav-btn"
                    disabled={pagination.page <= 1}
                    onClick={() => handlePageChange(pagination.page - 1)}
                  >
                    <ChevronLeft size={16} /> Previous
                  </button>

                  <span className="page-indicator">
                    Page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong>
                  </span>

                  <button
                    type="button"
                    className="btn-outline page-nav-btn"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => handlePageChange(pagination.page + 1)}
                  >
                    Next <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
};

export default Properties;
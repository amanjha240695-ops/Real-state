import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  MapPin,
  IndianRupee,
  Maximize2,
  Bed,
  Bath,
  UploadCloud,
  X,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import propertyService from '../../features/properties/propertyService';
import './AddProperty.css';

const AMENITIES_OPTIONS = [
  '24x7 Security',
  'Power Backup',
  'Lift / Elevator',
  'Covered Parking',
  'Clubhouse',
  'Gymnasium',
  'Swimming Pool',
  'Vastu Compliant',
  'Modular Kitchen',
  'Park / Garden',
];

export const AddProperty = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Apartment',
    listingType: 'SELL',
    totalPrice: '',
    totalArea: '',
    areaUnit: 'sq.ft',
    bedrooms: 2,
    bathrooms: 2,
    balconies: 1,
    furnishingStatus: 'Semi-Furnished',
    parkingAvailability: true,
    propertyAge: 0,
    floor: '',
    amenities: ['24x7 Security', 'Power Backup'],
    location: {
      streetAddress: '',
      locality: '',
      city: '',
      state: '',
      pincode: '',
      country: 'India',
    },
  });

  const [selectedImages, setSelectedImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [statusStep, setStatusStep] = useState('');
  const [error, setError] = useState('');

  const formatINR = (val) => {
    const num = Number(val);
    if (!num || num <= 0) return '₹0';
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(num);
  };

  const handleLocationChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      location: {
        ...prev.location,
        [field]: value,
      },
    }));
  };

  const toggleAmenity = (item) => {
    setFormData((prev) => {
      const exists = prev.amenities.includes(item);
      return {
        ...prev,
        amenities: exists
          ? prev.amenities.filter((a) => a !== item)
          : [...prev.amenities, item],
      };
    });
  };

  const handleImageSelect = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const combinedFiles = [...selectedImages, ...files].slice(0, 10);
    setSelectedImages(combinedFiles);

    const previews = combinedFiles.map((file) => URL.createObjectURL(file));
    setImagePreviews(previews);
  };

  const removeImage = (index) => {
    const updatedFiles = selectedImages.filter((_, idx) => idx !== index);
    const updatedPreviews = imagePreviews.filter((_, idx) => idx !== index);
    setSelectedImages(updatedFiles);
    setImagePreviews(updatedPreviews);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (selectedImages.length === 0) {
      setError('Please upload at least 1 property photo (up to 10 allowed).');
      return;
    }

    try {
      setSubmitting(true);
      setStatusStep('Creating verified property listing...');

      const payload = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        category: formData.category,
        listingType: formData.listingType,
        totalPrice: Number(formData.totalPrice),
        totalArea: Number(formData.totalArea),
        areaUnit: formData.areaUnit,
        bedrooms: Number(formData.bedrooms),
        bathrooms: Number(formData.bathrooms),
        balconies: Number(formData.balconies),
        furnishingStatus: formData.furnishingStatus,
        parkingAvailability: Boolean(formData.parkingAvailability),
        propertyAge: Number(formData.propertyAge),
        ...(formData.floor.trim() ? { floor: formData.floor.trim() } : {}),
        amenities: formData.amenities,
        location: {
          streetAddress: formData.location.streetAddress.trim(),
          locality: formData.location.locality.trim(),
          city: formData.location.city.trim(),
          state: formData.location.state.trim(),
          pincode: formData.location.pincode.trim(),
          country: 'India',
        },
      };

      const createRes = await propertyService.createProperty(payload);
      const createdProperty = createRes?.data || createRes;
      const propertyId = createdProperty?._id;

      if (!propertyId) {
        throw new Error('Property created, but missing property ID for image upload.');
      }

      setStatusStep(`Uploading ${selectedImages.length} photo(s) to Cloudinary...`);
      const imgFormData = new FormData();
      selectedImages.forEach((file) => {
        imgFormData.append('images', file);
      });

      await propertyService.uploadPropertyImages(propertyId, imgFormData);

      alert('Property submitted successfully! It is now awaiting Admin verification.');
      navigate('/host/dashboard');
    } catch (err) {
      setError(err.message || 'Failed to publish property listing.');
    } finally {
      setSubmitting(false);
      setStatusStep('');
    }
  };

  const escrowTokenPreview = Math.round((Number(formData.totalPrice || 0) * 5) / 100);

  return (
    <div className="add-property-page">
      <div className="add-property-container">
        <div className="add-prop-header">
          <div>
            <span className="host-badge-eyebrow">
              <ShieldCheck size={14} /> Aadhaar Verified Host Listing Portal
            </span>
            <h1 className="add-prop-title">List a Verified Property</h1>
            <p className="add-prop-subtitle">
              Provide accurate specifications and clear photos. Listings undergo Admin KYC verification before going live for 5% escrow site visits.
            </p>
          </div>
        </div>

        {error && (
          <div className="add-prop-error">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form className="add-prop-form" onSubmit={handleSubmit}>
          {/* Section 1: Basic Info & Classification */}
          <div className="form-section-card">
            <h3 className="section-card-heading">
              <Building2 size={18} color="#174EA6" /> Basic Property Details
            </h3>

            <div className="form-grid-2">
              <div className="field-box span-2">
                <label htmlFor="prop-title">Property Headline (Min 5 chars) *</label>
                <input
                  id="prop-title"
                  type="text"
                  required
                  minLength={5}
                  placeholder="e.g. 3 BHK Luxury Builder Floor in South Extension"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                />
              </div>

              <div className="field-box">
                <label htmlFor="prop-category">Property Category *</label>
                <select
                  id="prop-category"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                >
                  <option value="Apartment">Apartment / Flat</option>
                  <option value="Villa">Villa</option>
                  <option value="Independent House">Independent House</option>
                  <option value="Residential Plot">Residential Plot</option>
                  <option value="Commercial Property">Commercial Property</option>
                  <option value="Room">Room</option>
                  <option value="Hotel">Hotel</option>
                  <option value="Guest House">Guest House</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="field-box">
                <label htmlFor="prop-listing-type">Listing Type *</label>
                <select
                  id="prop-listing-type"
                  value={formData.listingType}
                  onChange={(e) => setFormData({ ...formData, listingType: e.target.value })}
                >
                  <option value="SELL">For Sale</option>
                  <option value="RENT">For Rent</option>
                </select>
              </div>

              <div className="field-box span-2">
                <label htmlFor="prop-desc">Detailed Description (Min 10 chars) *</label>
                <textarea
                  id="prop-desc"
                  rows={4}
                  required
                  minLength={10}
                  placeholder="Describe layout, sunlight, nearby metro/landmarks, ownership title clarity, and society perks..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>
            </div>
          </div>

          {/* Section 2: Pricing, Area & 5% Escrow Preview */}
          <div className="form-section-card">
            <h3 className="section-card-heading">
              <IndianRupee size={18} color="#15966A" /> Valuation, Area & Escrow Deposit
            </h3>

            <div className="form-grid-3">
              <div className="field-box">
                <label htmlFor="prop-price">Expected Total Price (₹ INR) *</label>
                <input
                  id="prop-price"
                  type="number"
                  required
                  min={1}
                  placeholder="e.g. 8500000"
                  value={formData.totalPrice}
                  onChange={(e) => setFormData({ ...formData, totalPrice: e.target.value })}
                />
              </div>

              <div className="field-box">
                <label htmlFor="prop-area">Total Built-up Area *</label>
                <input
                  id="prop-area"
                  type="number"
                  required
                  min={1}
                  placeholder="e.g. 1450"
                  value={formData.totalArea}
                  onChange={(e) => setFormData({ ...formData, totalArea: e.target.value })}
                />
              </div>

              <div className="field-box">
                <label htmlFor="prop-unit">Area Unit</label>
                <select
                  id="prop-unit"
                  value={formData.areaUnit}
                  onChange={(e) => setFormData({ ...formData, areaUnit: e.target.value })}
                >
                  <option value="sq.ft">sq.ft</option>
                  <option value="sq.yd">sq.yd (Gaj)</option>
                  <option value="sq.m">sq.m</option>
                </select>
              </div>
            </div>

            <div className="escrow-live-preview-strip">
              <div>
                <span className="preview-lbl">5% Double-Escrow Commitment Per Site Visit</span>
                <p className="preview-sub">
                  Both Buyer & Host deposit <strong>{formatINR(escrowTokenPreview)}</strong> (100% refundable upon visit completion).
                </p>
              </div>
              <div className="preview-amount-box">
                <span>5% Token</span>
                <strong>{formatINR(escrowTokenPreview)}</strong>
              </div>
            </div>
          </div>

          {/* Section 3: Specifications & Amenities */}
          <div className="form-section-card">
            <h3 className="section-card-heading">
              <Maximize2 size={18} color="#174EA6" /> Specifications & Amenities
            </h3>

            <div className="form-grid-4">
              <div className="field-box">
                <label><Bed size={14} /> Bedrooms</label>
                <input
                  type="number"
                  min={0}
                  value={formData.bedrooms}
                  onChange={(e) => setFormData({ ...formData, bedrooms: e.target.value })}
                />
              </div>

              <div className="field-box">
                <label><Bath size={14} /> Bathrooms</label>
                <input
                  type="number"
                  min={0}
                  value={formData.bathrooms}
                  onChange={(e) => setFormData({ ...formData, bathrooms: e.target.value })}
                />
              </div>

              <div className="field-box">
                <label>Balconies</label>
                <input
                  type="number"
                  min={0}
                  value={formData.balconies}
                  onChange={(e) => setFormData({ ...formData, balconies: e.target.value })}
                />
              </div>

              <div className="field-box">
                <label>Property Age (Yrs)</label>
                <input
                  type="number"
                  min={0}
                  value={formData.propertyAge}
                  onChange={(e) => setFormData({ ...formData, propertyAge: e.target.value })}
                />
              </div>

              <div className="field-box">
                <label>Furnishing Status</label>
                <select
                  value={formData.furnishingStatus}
                  onChange={(e) => setFormData({ ...formData, furnishingStatus: e.target.value })}
                >
                  <option value="Unfurnished">Unfurnished</option>
                  <option value="Semi-Furnished">Semi-Furnished</option>
                  <option value="Furnished">Furnished</option>
                </select>
              </div>

              <div className="field-box">
                <label>Floor Info</label>
                <input
                  type="text"
                  placeholder="e.g. 2nd of 4 Floors"
                  value={formData.floor}
                  onChange={(e) => setFormData({ ...formData, floor: e.target.value })}
                />
              </div>

              <div className="field-box span-2">
                <label>Dedicated Parking</label>
                <select
                  value={formData.parkingAvailability ? 'true' : 'false'}
                  onChange={(e) =>
                    setFormData({ ...formData, parkingAvailability: e.target.value === 'true' })
                  }
                >
                  <option value="true">Available (Reserved / Covered)</option>
                  <option value="false">Not Available</option>
                </select>
              </div>
            </div>

            <div className="amenities-picker-box">
              <label><Sparkles size={14} /> Select Available Amenities</label>
              <div className="amenities-chips-grid">
                {AMENITIES_OPTIONS.map((item) => {
                  const selected = formData.amenities.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      className={`amenity-toggle-chip ${selected ? 'selected' : ''}`}
                      onClick={() => toggleAmenity(item)}
                    >
                      {selected && <CheckCircle2 size={13} />}
                      <span>{item}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Section 4: Property Address / Location */}
          <div className="form-section-card">
            <h3 className="section-card-heading">
              <MapPin size={18} color="#174EA6" /> Exact Property Location
            </h3>

            <div className="form-grid-2">
              <div className="field-box span-2">
                <label>Street Address / Building No. *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Plot 42, Block C, Green Park Main"
                  value={formData.location.streetAddress}
                  onChange={(e) => handleLocationChange('streetAddress', e.target.value)}
                />
              </div>

              <div className="field-box">
                <label>Locality / Sector *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sector 62 / South Extension"
                  value={formData.location.locality}
                  onChange={(e) => handleLocationChange('locality', e.target.value)}
                />
              </div>

              <div className="field-box">
                <label>City *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. New Delhi"
                  value={formData.location.city}
                  onChange={(e) => handleLocationChange('city', e.target.value)}
                />
              </div>

              <div className="field-box">
                <label>State *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Delhi"
                  value={formData.location.state}
                  onChange={(e) => handleLocationChange('state', e.target.value)}
                />
              </div>

              <div className="field-box">
                <label>PIN Code *</label>
                <input
                  type="text"
                  required
                  minLength={4}
                  maxLength={6}
                  placeholder="e.g. 110049"
                  value={formData.location.pincode}
                  onChange={(e) =>
                    handleLocationChange('pincode', e.target.value.replace(/\D/g, ''))
                  }
                />
              </div>
            </div>
          </div>

          {/* Section 5: Cloudinary Property Photos (Up to 10) */}
          <div className="form-section-card">
            <h3 className="section-card-heading">
              <UploadCloud size={18} color="#15966A" /> Property Photos (First photo becomes Cover Image)
            </h3>

            <label className="multi-image-dropzone">
              <input
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={handleImageSelect}
              />
              <UploadCloud size={32} color="#174EA6" />
              <strong>Click to select up to 10 high-resolution photos</strong>
              <span>JPG, PNG, or WEBP • Uploaded directly to Cloudinary</span>
            </label>

            {imagePreviews.length > 0 && (
              <div className="uploaded-previews-grid">
                {imagePreviews.map((src, index) => (
                  <div key={index} className="preview-thumb-card">
                    <img src={src} alt={`Property ${index + 1}`} />
                    {index === 0 && <span className="cover-pill">Cover Photo</span>}
                    <button
                      type="button"
                      className="remove-img-btn"
                      onClick={() => removeImage(index)}
                      aria-label="Remove image"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Submit Footer */}
          <div className="add-prop-submit-bar">
            <button
              type="button"
              className="btn-outline"
              disabled={submitting}
              onClick={() => navigate('/host/dashboard')}
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary submit-listing-btn" disabled={submitting}>
              <span>{submitting ? statusStep || 'Publishing...' : 'Publish Verified Property'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddProperty;
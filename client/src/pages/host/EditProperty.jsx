import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Save, AlertCircle } from 'lucide-react';
import propertyService from '../../features/properties/propertyService';
import api from '../../services/api';
import './HostWorkspace.css';

export const EditProperty = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    totalPrice: '',
    totalArea: '',
    bedrooms: '',
    bathrooms: '',
    furnishingStatus: 'Unfurnished',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadProperty = useCallback(async () => {
    try {
      setLoading(true);
      const res = await propertyService.getPropertyById(id);
      const prop = res?.data?.property || res?.data || res;
      if (prop) {
        setFormData({
          title: prop.title || '',
          description: prop.description || '',
          totalPrice: prop.totalPrice || '',
          totalArea: prop.totalArea || '',
          bedrooms: prop.bedrooms ?? '',
          bathrooms: prop.bathrooms ?? '',
          furnishingStatus: prop.furnishingStatus || 'Unfurnished',
        });
      }
    } catch (err) {
      setError(err.message || 'Failed to load property details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProperty();
  }, [loadProperty]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      await api.patch(`/properties/${id}`, {
        title: formData.title.trim(),
        description: formData.description.trim(),
        totalPrice: Number(formData.totalPrice),
        totalArea: Number(formData.totalArea),
        bedrooms: Number(formData.bedrooms) || 0,
        bathrooms: Number(formData.bathrooms) || 0,
        furnishingStatus: formData.furnishingStatus,
      });
      navigate('/host/my-properties', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to update property.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="host-module-page">
      <div className="host-module-header">
        <div>
          <h1 className="host-module-title">Edit Property Details</h1>
          <p className="host-module-subtitle">
            Update listing title, Sq. Ft. area, pricing, or furnishing status.
          </p>
        </div>

        <Link to="/host/my-properties" className="host-btn-outline">
          <ArrowLeft size={15} />
          <span>Back to My Properties</span>
        </Link>
      </div>

      {error && (
        <div className="host-banner is-danger">
          <span>
            <AlertCircle size={16} /> {error}
          </span>
        </div>
      )}

      {loading ? (
        <div className="host-panel-card host-empty-state">Loading property...</div>
      ) : (
        <form className="host-panel-card" onSubmit={handleSubmit}>
          <div className="host-profile-grid">
            <div className="host-profile-field">
              <label htmlFor="ep-title">Property Title</label>
              <input
                id="ep-title"
                name="title"
                type="text"
                required
                value={formData.title}
                onChange={handleChange}
              />
            </div>

            <div className="host-profile-field">
              <label htmlFor="ep-price">Total Price (INR)</label>
              <input
                id="ep-price"
                name="totalPrice"
                type="number"
                required
                value={formData.totalPrice}
                onChange={handleChange}
              />
            </div>

            <div className="host-profile-field">
              <label htmlFor="ep-area">Total Area (Sq. Ft.)</label>
              <input
                id="ep-area"
                name="totalArea"
                type="number"
                required
                value={formData.totalArea}
                onChange={handleChange}
              />
            </div>

            <div className="host-profile-field">
              <label htmlFor="ep-furnish">Furnishing Status</label>
              <select
                id="ep-furnish"
                name="furnishingStatus"
                value={formData.furnishingStatus}
                onChange={handleChange}
              >
                <option value="Unfurnished">Unfurnished</option>
                <option value="Semi-Furnished">Semi-Furnished</option>
                <option value="Furnished">Furnished</option>
              </select>
            </div>
          </div>

          <div className="host-action-strip">
            <button type="submit" className="host-btn-primary" disabled={saving}>
              <Save size={15} />
              <span>{saving ? 'Saving Changes...' : 'Save Property Updates'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

export default EditProperty;
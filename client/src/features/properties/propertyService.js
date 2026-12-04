import api from '../../services/api';

export const propertyService = {
  // all properties (for buyers, hosts, and admins)
  getAllProperties: async (params = {}) => {
    return await api.get('/properties', { params });
  },

  // get property by ID
  getPropertyById: async (id) => {
    return await api.get(`/properties/${id}`);
  },

  // create new property (Host / Admin)
  createProperty: async (propertyData) => {
    return await api.post('/properties', propertyData);
  },

  // upload property images (Multipart FormData)
  uploadPropertyImages: async (propertyId, formData) => {
    return await api.post(`/properties/${propertyId}/images`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  // Add this method inside your propertyService object:
updatePropertyStatus: async (propertyId, payload) => {
  const response = await api.patch(`/properties/${propertyId}/status`, payload);
  return response.data;
},


  // update property
  updateProperty: async (id, updateData) => {
    return await api.patch(`/properties/${id}`, updateData);
  },
};


export default propertyService;
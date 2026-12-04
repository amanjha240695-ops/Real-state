import api from '../../services/api';

export const appointmentService = {
  // --- BUYER ENDPOINTS ---
  getMyAppointments: async () => {
    return await api.get('/appointments/my-appointments');
  },

  initiateBooking: async (bookingPayload) => {
    return await api.post('/appointments/initiate', bookingPayload);
  },

  verifyBuyerPayment: async (paymentData) => {
    return await api.post('/appointments/verify-buyer-payment', paymentData);
  },

  // --- HOST ENDPOINTS ---
  getHostRequests: async () => {
    return await api.get('/appointments/host-requests');
  },

  initiateHostConfirmation: async (appointmentId) => {
    return await api.post(`/appointments/${appointmentId}/host-initiate`);
  },

  verifyHostPayment: async (paymentData) => {
    return await api.post('/appointments/verify-host-payment', paymentData);
  },

  rejectAppointment: async (appointmentId, reason = '') => {
    return await api.patch(`/appointments/${appointmentId}/reject`, { reason });
  },

  lockDeal: async (appointmentId) => {
    return await api.post(`/appointments/${appointmentId}/lock-deal`);
  },

  // --- SHARED / DETAILS ---
  getAppointmentById: async (appointmentId) => {
    return await api.get(`/appointments/${appointmentId}`);
  },
};

export default appointmentService;
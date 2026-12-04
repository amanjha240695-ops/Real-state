import api from '../../services/api';

export const authService = {
  // new account register
  register: async (userData) => {
    // payload: { name, email, phone, password, role }
    return await api.post('/auth/register', userData);
  },

  // login 
  login: async (credentials) => {
    return await api.post('/auth/login', credentials);
  },

  //currently logged-in user details log 
  getMe: async () => {
    return await api.get('/auth/me');
  },
};

export default authService;
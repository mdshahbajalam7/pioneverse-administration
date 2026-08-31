import { create } from 'zustand';
import { authService } from '../services/authService';

const useAuthStore = create((set) => ({
  user: null,
  token: typeof window !== 'undefined' ? localStorage.getItem('strudcom_token') : null,
  isAuthenticated: !!(typeof window !== 'undefined' && localStorage.getItem('strudcom_token')),
  mustChangePassword: false,
  isLoading: false,
  error: null,

  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const data = await authService.login(email, password);
      if (data.success) {
        if (typeof window !== 'undefined') {
          localStorage.setItem('strudcom_token', data.token);
        }
        set({
          user: data.user,
          token: data.token,
          isAuthenticated: true,
          mustChangePassword: data.user.mustChangePassword || false,
          isLoading: false
        });
        return { success: true, role: data.user.role, mustChangePassword: data.user.mustChangePassword || false };
      }
    } catch (err) {
      set({
        error: err.response?.data?.message || 'Login failed',
        isLoading: false
      });
      return { success: false, error: err.response?.data?.message || 'Login failed' };
    }
  },

  verifyMagicLink: async (token) => {
    set({ isLoading: true, error: null });
    try {
      const data = await authService.verifyMagicLink(token);
      if (data.success) {
        if (typeof window !== 'undefined') {
          localStorage.setItem('strudcom_token', data.token);
        }
        set({
          user: data.user,
          token: data.token,
          isAuthenticated: true,
          mustChangePassword: data.user.mustChangePassword || false,
          isLoading: false
        });
        return { success: true, role: data.user.role, mustChangePassword: data.user.mustChangePassword || false };
      }
    } catch (err) {
      set({
        error: err.response?.data?.message || 'Invalid or expired link',
        isLoading: false
      });
      return { success: false, error: err.response?.data?.message || 'Invalid or expired link' };
    }
  },

  requestMagicLink: async (email) => {
    set({ isLoading: true, error: null });
    try {
      const data = await authService.requestMagicLink(email);
      set({ isLoading: false });
      return { success: true, message: data.message };
    } catch (err) {
      set({
        error: err.response?.data?.message || 'Failed to request magic link',
        isLoading: false
      });
      return { success: false, error: err.response?.data?.message || 'Failed to request magic link' };
    }
  },

  updatePassword: async (password) => {
    set({ isLoading: true, error: null });
    try {
      const data = await authService.setPassword(password);
      if (data.success) {
        // Clear the flag in local state
        set((state) => ({
          user: state.user ? { ...state.user, mustChangePassword: false } : state.user,
          mustChangePassword: false,
          isLoading: false,
        }));
        return { success: true };
      }
    } catch (err) {
      set({
        error: err.response?.data?.message || 'Failed to update password',
        isLoading: false
      });
      return { success: false, error: err.response?.data?.message || 'Failed to update password' };
    }
  },

  checkAuth: async () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('strudcom_token') : null;
    if (!token) return false;

    try {
      const data = await authService.getMe();
      if (data.success) {
        set({
          user: data.user,
          isAuthenticated: true,
          mustChangePassword: data.user.mustChangePassword || false,
        });
        return true;
      }
    } catch (err) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('strudcom_token');
      }
      set({ user: null, token: null, isAuthenticated: false, mustChangePassword: false });
      return false;
    }
  },

  logout: async () => {
    try {
      await authService.logout();
    } catch (err) {
      console.error(err);
    } finally {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('strudcom_token');
      }
      set({ user: null, token: null, isAuthenticated: false, mustChangePassword: false, error: null });
    }
  },

  clearError: () => set({ error: null })
}));

export default useAuthStore;

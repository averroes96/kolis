import { create } from 'zustand';

interface AuthState {
  token: string | null;
  role: string | null;
  sellerLinkId: string | null;
  setAuth: (token: string, role: string, sellerLinkId: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: localStorage.getItem('seller_token'),
  role: localStorage.getItem('seller_role'),
  sellerLinkId: localStorage.getItem('seller_link_id'),
  setAuth: (token, role, sellerLinkId) => {
    localStorage.setItem('seller_token', token);
    localStorage.setItem('seller_role', role);
    if (sellerLinkId) localStorage.setItem('seller_link_id', sellerLinkId);
    set({ token, role, sellerLinkId });
  },
  logout: () => {
    localStorage.removeItem('seller_token');
    localStorage.removeItem('seller_role');
    localStorage.removeItem('seller_link_id');
    set({ token: null, role: null, sellerLinkId: null });
  },
}));

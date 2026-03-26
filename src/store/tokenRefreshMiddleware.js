import { updateTokens, logout } from './authSlice';

const REFRESH_INTERVAL = 14 * 60 * 1000; // 14 minutes — refresh before 15m access token expires

let refreshTimer = null;

export const startTokenRefresh = (store) => {
  stopTokenRefresh();

  const refresh = async () => {
    const { refreshToken } = store.getState().auth;
    if (!refreshToken) {
      stopTokenRefresh();
      return;
    }

    try {
      const response = await fetch('/api/auth/refresh-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (response.ok) {
        const data = await response.json();
        store.dispatch(updateTokens({
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
        }));
        return;
      }

      // Refresh token expired or invalid — force logout
      store.dispatch(logout());
      stopTokenRefresh();
    } catch {
      // Network error — don't logout, will retry next interval
    }
  };

  refreshTimer = setInterval(refresh, REFRESH_INTERVAL);
};

export const stopTokenRefresh = () => {
  if (refreshTimer) {
    clearInterval(refreshTimer);
    refreshTimer = null;
  }
};

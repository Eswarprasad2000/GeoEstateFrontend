import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { logout, updateTokens } from './authSlice';

// Call this after login to clear stale cache from a previous user session
export const resetApiCache = () => apiSlice.util.resetApiState();

const baseQuery = fetchBaseQuery({
  baseUrl: '/api',
  prepareHeaders: (headers, { getState }) => {
    const token = getState().auth.accessToken;
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

// Wrapper that handles 401 by refreshing tokens automatically
const baseQueryWithReauth = async (args, api, extraOptions) => {
  let result = await baseQuery(args, api, extraOptions);

  if (result?.error?.status === 401) {
    const { refreshToken } = api.getState().auth;

    if (refreshToken) {
      const refreshResult = await baseQuery(
        {
          url: '/auth/refresh-token',
          method: 'POST',
          body: { refreshToken },
        },
        api,
        extraOptions
      );

      if (refreshResult?.data?.accessToken) {
        // Store both tokens (backend rotates refresh token too)
        api.dispatch(updateTokens({
          accessToken: refreshResult.data.accessToken,
          refreshToken: refreshResult.data.refreshToken,
        }));
        // Retry the original request with the new token
        result = await baseQuery(args, api, extraOptions);
        return result;
      }
    }

    // Refresh failed or no refresh token — force logout
    api.dispatch(logout());
  }

  return result;
};

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['User', 'Plots', 'Customers', 'Transactions', 'Documents', 'Layouts', 'Companies', 'Countries', 'Team', 'Reservations', 'Sales', 'Dashboard', 'PortalConfig'],
  endpoints: () => ({}),
});

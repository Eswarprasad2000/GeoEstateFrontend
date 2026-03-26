import { createSlice } from '@reduxjs/toolkit';

const parseJSON = (value) => {
  try {
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
};

const storedUser = parseJSON(localStorage.getItem('geoestate-user'));
const storedTokens = parseJSON(localStorage.getItem('geoestate-tokens'));
const storedActiveCompany = localStorage.getItem('geoestate-active-company');

const initialState = {
  user: storedUser || null,
  accessToken: storedTokens?.accessToken || null,
  refreshToken: storedTokens?.refreshToken || null,
  activeCompany: storedActiveCompany ? storedActiveCompany : null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (state, action) => {
      const { user, accessToken, refreshToken } = action.payload;
      state.user = user;
      state.accessToken = accessToken;
      state.refreshToken = refreshToken;
      localStorage.setItem('geoestate-user', JSON.stringify(user));
      localStorage.setItem('geoestate-tokens', JSON.stringify({ accessToken, refreshToken }));
    },
    updateAccessToken: (state, action) => {
      state.accessToken = action.payload;
      const tokens = { accessToken: action.payload, refreshToken: state.refreshToken };
      localStorage.setItem('geoestate-tokens', JSON.stringify(tokens));
    },
    updateTokens: (state, action) => {
      const { accessToken, refreshToken } = action.payload;
      if (accessToken) state.accessToken = accessToken;
      if (refreshToken) state.refreshToken = refreshToken;
      localStorage.setItem('geoestate-tokens', JSON.stringify({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
      }));
    },
    setActiveCompany: (state, action) => {
      state.activeCompany = action.payload;
      if (action.payload) {
        localStorage.setItem('geoestate-active-company', action.payload);
      } else {
        localStorage.removeItem('geoestate-active-company');
      }
    },
    logout: (state) => {
      state.user = null;
      state.accessToken = null;
      state.refreshToken = null;
      state.activeCompany = null;
      localStorage.removeItem('geoestate-user');
      localStorage.removeItem('geoestate-tokens');
      localStorage.removeItem('geoestate-active-company');
    },
  },
});

export const { setCredentials, updateAccessToken, updateTokens, setActiveCompany, logout } = authSlice.actions;

export const selectCurrentUser = (state) => state.auth.user;
export const selectAccessToken = (state) => state.auth.accessToken;
export const selectRefreshToken = (state) => state.auth.refreshToken;
export const selectActiveCompany = (state) => state.auth.activeCompany;

export default authSlice.reducer;

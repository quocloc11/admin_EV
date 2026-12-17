import { configureStore, createSlice } from '@reduxjs/toolkit';
import { api } from '../services/api';

const storageKey = 'ev-admin.session';
let storedToken = null;
try {
  storedToken = sessionStorage.getItem(storageKey);
} catch {
  // The current tab can still sign in when browser storage is unavailable.
}

const adminSession = createSlice({
  name: 'adminSession',
  initialState: {
    token: storedToken,
    status: storedToken ? 'restoring' : 'signedOut',
    error: '',
  },
  reducers: {
    signedIn: (_state, { payload: { token, role } }) => ({ token, role, status: 'signedIn', error: '' }),
    signedOut: () => ({ token: null, status: 'signedOut', error: '' }),
    retry: state => { state.status = 'restoring'; state.error = ''; },
    restoreFailed: (state, { payload: error }) => { state.status = 'restoreFailed'; state.error = error; },
  },
});

export const { signedIn, signedOut, retry } = adminSession.actions;
export const store = configureStore({ reducer: { adminSession: adminSession.reducer } });

store.subscribe(() => {
  const { token } = store.getState().adminSession;
  if (token === storedToken) return;
  storedToken = token;
  try {
    if (token) sessionStorage.setItem(storageKey, token);
    else sessionStorage.removeItem(storageKey);
  } catch {
    // Redux remains the source of truth for the open page.
  }
});

export const restoreAdminSession = (token, signal) => async dispatch => {
  try {
    const { data: user } = await api('/me', { token, signal });
    if (!signal.aborted) dispatch(['admin', 'counter'].includes(user?.role) ? signedIn({ token, role: user.role }) : signedOut());
  } catch (error) {
    if (signal.aborted) return;
    if ([401, 403].includes(error.status)) dispatch(signedOut());
    else dispatch(adminSession.actions.restoreFailed(error.message));
  }
};

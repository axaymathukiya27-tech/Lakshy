const BASE_URL = import.meta.env.VITE_API_URL;

// ── Token storage ──────────────────────────────────────────────────
export const getToken = () => localStorage.getItem('lakshya_token');
export const setToken = (t) => localStorage.setItem('lakshya_token', t);
export const removeToken = () => localStorage.removeItem('lakshya_token');

// ── Core fetch wrapper ─────────────────────────────────────────────
const apiFetch = async (path, options = {}) => {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  const data = await res.json();

  if (!res.ok) {
    const err = new Error(data.message || 'Request failed');
    err.status = res.status;
    err.errors = data.errors;
    throw err;
  }

  return data;
};

// ── Auth ───────────────────────────────────────────────────────────
export const authSendOtp = (body) =>
  apiFetch('/auth/send-otp', { method: 'POST', body: JSON.stringify(body) });

export const authRegister = (body) =>
  apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(body) });

export const authLogin = (body) =>
  apiFetch('/auth/login', { method: 'POST', body: JSON.stringify(body) });

export const authMe = () => apiFetch('/auth/me');

export const authUpdateProfile = (body) =>
  apiFetch('/auth/update-profile', { method: 'PUT', body: JSON.stringify(body) });

export const authForgotPassword = (body) =>
  apiFetch('/auth/forgot-password', { method: 'POST', body: JSON.stringify(body) });

export const authVerifyResetOtp = (body) =>
  apiFetch('/auth/verify-reset-otp', { method: 'POST', body: JSON.stringify(body) });

export const authResetPassword = (body) =>
  apiFetch('/auth/reset-password', { method: 'POST', body: JSON.stringify(body) });

// ── Profile ────────────────────────────────────────────────────────
export const profileGet = () => apiFetch('/profile');
export const profileUpdate = (body) =>
  apiFetch('/profile', { method: 'PUT', body: JSON.stringify(body) });
export const profileChangePassword = (body) =>
  apiFetch('/profile/change-password', { method: 'PUT', body: JSON.stringify(body) });
export const profileGetEvents = () => apiFetch('/profile/events');
export const profileGetTickets = () => apiFetch('/profile/tickets');

// ── Events ────────────────────────────────────────────────────────
export const eventsGetAll = () => apiFetch(`/events?t=${Date.now()}`);
export const eventsGetBySlug = (slug) => apiFetch(`/events/${slug}`);
export const eventsGetFields = (slug) => apiFetch(`/events/${slug}/fields`);
export const eventsGetSpots = (slug) => apiFetch(`/events/${slug}/spots`);

// ── Registrations ─────────────────────────────────────────────────
export const registrationSolo = (body) =>
  apiFetch('/registrations/solo', { method: 'POST', body: JSON.stringify(body) });

export const registrationTeam = (body) =>
  apiFetch('/registrations/team', { method: 'POST', body: JSON.stringify(body) });

export const registrationBatch = (body) =>
  apiFetch('/registrations/batch', { method: 'POST', body: JSON.stringify(body) });

export const registrationCheckAvailability = (body) =>
  apiFetch('/registrations/check', { method: 'POST', body: JSON.stringify(body) });

export const registrationGetMine = () => apiFetch('/registrations');

export const registrationGetById = (id) => apiFetch(`/registrations/${id}`);

export const registrationMemberVerifyInitiate = (body) =>
  apiFetch('/registrations/verify-member/initiate', { method: 'POST', body: JSON.stringify(body) });

export const registrationMemberVerifyConfirm = (body) =>
  apiFetch('/registrations/verify-member/confirm', { method: 'POST', body: JSON.stringify(body) });

// ── Teams ─────────────────────────────────────────────────────────
export const teamInviteInitiate = (body) =>
  apiFetch('/teams/invite/initiate', { method: 'POST', body: JSON.stringify(body) });

export const teamInviteVerify = (body) =>
  apiFetch('/teams/invite/verify', { method: 'POST', body: JSON.stringify(body) });

export const teamGet = (teamId) => apiFetch(`/teams/${teamId}`);
export const teamGetByRegistrationId = (registrationId) => apiFetch(`/teams/registration/${registrationId}`);

// ── Tickets ───────────────────────────────────────────────────────
export const ticketsGetAll = () => apiFetch('/tickets');
export const ticketGetById = (ticketId) => apiFetch(`/tickets/${ticketId}`);

// ── OTP ───────────────────────────────────────────────────────────
export const otpResend = (body) =>
  apiFetch('/otp/resend', { method: 'POST', body: JSON.stringify(body) });

// ── Checkout ──────────────────────────────────────────────────────
export const checkoutValidateCart = (body) =>
  apiFetch('/checkout/validate-cart', { method: 'POST', body: JSON.stringify(body) });

export const checkoutPreparePayment = (body) =>
  apiFetch('/checkout/prepare-payment', { method: 'POST', body: JSON.stringify(body) });

// ── Payment ───────────────────────────────────────────────────────
export const paymentGetStatus = (orderId) =>
  apiFetch(`/payment/status/${orderId}`);

export const paymentGetMyOrders = () =>
  apiFetch('/payment/orders');

export const paymentRazorpayVerify = (body) =>
  apiFetch('/payment/razorpay/verify', { method: 'POST', body: JSON.stringify(body) });

export const paymentRazorpayCancel = (orderMongoId) =>
  apiFetch(`/payment/orders/${orderMongoId}/cancel`, { method: 'POST' });

export const paymentRazorpayFail = (orderMongoId, body = {}) =>
  apiFetch(`/payment/orders/${orderMongoId}/fail`, { method: 'POST', body: JSON.stringify(body) });

// ── Portal Status ─────────────────────────────────────────────────
export const getPortalStatus = () => apiFetch('/portal-status');

// ── Alumni ────────────────────────────────────────────────────────
export const submitAlumniForm = (body) =>
  apiFetch('/alumni/submit', { method: 'POST', body: JSON.stringify(body) });

// ── Accommodation ─────────────────────────────────────────────────
export const getAccommodations = () => apiFetch('/accommodation');

// ── Interest Registration (Lakshya 3.0) ───────────────────────────
export const interestRegister = async (body) => {
  const base = BASE_URL || '/api';
  let res;
  try {
    res = await fetch(`${base}/interest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    const err = new Error('Unable to reach the server. Please check your connection and try again.');
    err.status = 0;
    throw err;
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = { message: 'Unexpected server response. Please try again.' };
  }
  if (!res.ok) {
    const err = new Error(data?.message || 'Registration failed. Please try again.');
    err.status = res.status;
    err.errors = data?.errors;
    throw err;
  }
  return data;
};
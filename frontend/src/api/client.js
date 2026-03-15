import axios from 'axios';

const getBase = (key) => {
  const u = import.meta.env[key] || '';
  if (u) return u;
  const port = { VITE_AUTH_API: 3001, VITE_PATIENT_API: 3002, VITE_DOCTOR_API: 3003, VITE_APPOINTMENT_API: 3004 }[key];
  return port ? `http://localhost:${port}` : '';
};

export const authApi = axios.create({
  baseURL: getBase('VITE_AUTH_API') || 'http://localhost:3001',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

export const patientApi = axios.create({
  baseURL: getBase('VITE_PATIENT_API') || 'http://localhost:3002',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

export const doctorApi = axios.create({
  baseURL: getBase('VITE_DOCTOR_API') || 'http://localhost:3003',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

export const appointmentApi = axios.create({
  baseURL: getBase('VITE_APPOINTMENT_API') || 'http://localhost:3004',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

export function setAuthToken(token) {
  const header = token ? { Authorization: `Bearer ${token}` } : {};
  [patientApi, doctorApi, appointmentApi].forEach((api) => {
    api.defaults.headers.common = { ...api.defaults.headers.common, ...header };
  });
}

export function getErrorMessage(err) {
  if (!err) return 'Something went wrong';
  if (err.response?.data?.error && typeof err.response.data.error === 'string') return err.response.data.error;
  if (err.response?.data?.message) return err.response.data.message;
  if (err.message) return err.message;
  if (err.code === 'ECONNABORTED') return 'Request timed out. Please try again.';
  if (err.code === 'ERR_NETWORK') return 'Network error. Check your connection.';
  return 'Something went wrong';
}

let onUnauthorized = () => {};
export function setOnUnauthorized(fn) {
  onUnauthorized = fn;
}

function addResponseInterceptors(api) {
  api.interceptors.response.use(
    (res) => res,
    (err) => {
      if (err.response?.status === 401) onUnauthorized();
      return Promise.reject(err);
    }
  );
}

addResponseInterceptors(patientApi);
addResponseInterceptors(doctorApi);
addResponseInterceptors(appointmentApi);

setAuthToken(typeof localStorage !== 'undefined' ? localStorage.getItem('medops_token') : null);

import axios from 'axios';
import { auth } from '../services/firebase.js';

// Normalize base URL to prevent duplicate '/api/api' pathing if env contains '/api'
const defaultBaseUrl = import.meta.env.DEV
  ? 'http://localhost:5001'
  : 'https://job-hunt-h6h9.vercel.app';
const rawBaseUrl = import.meta.env.VITE_API_URL || defaultBaseUrl;
const baseURL = rawBaseUrl.replace(/\/api\/?$/, '').replace(/\/+$/, '');

const axiosClient = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor to attach Firebase ID token
axiosClient.interceptors.request.use(
  async (config) => {
    if (auth.currentUser) {
      const token = await auth.currentUser.getIdToken();
      config.headers.Authorization = 'Bearer ' + token;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default axiosClient;

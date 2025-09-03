import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';

export const api = axios.create({
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const configureApi = async (baseURL: string) => {
  // Clean up the URL - remove trailing slash if present
  const cleanURL = baseURL.endsWith('/') ? baseURL.slice(0, -1) : baseURL;
  
  api.defaults.baseURL = cleanURL;
  console.log('API configured with baseURL:', cleanURL);
  
  // Save the server URL for future use
  try {
    await AsyncStorage.setItem('serverUrl', cleanURL);
  } catch (error) {
    console.error('Error saving server URL:', error);
  }
};

// Initialize API with saved server URL on app start
(async () => {
  try {
    const savedServerUrl = await AsyncStorage.getItem('serverUrl');
    if (savedServerUrl) {
      api.defaults.baseURL = savedServerUrl;
      console.log('API initialized with saved URL:', savedServerUrl);
    }
  } catch (error) {
    console.error('Error loading saved server URL:', error);
  }
})();

// Request interceptor
api.interceptors.request.use(
  (config) => {
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('API Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    console.log(`API Response: ${response.status} ${response.config.url}`);
    return response;
  },
  (error) => {
    console.error('API Response Error:', error);
    
    if (error.code === 'ECONNABORTED') {
      Alert.alert('Timeout', 'Request timed out. Please check your connection.');
    } else if (error.code === 'ERR_NETWORK') {
      Alert.alert('Network Error', 'Please check your internet connection and server URL.');
    } else if (error.response?.status === 401) {
      Alert.alert('Unauthorized', 'Please login again.');
    } else if (error.response?.status >= 500) {
      Alert.alert('Server Error', 'Server is temporarily unavailable. Please try again later.');
    }
    
    return Promise.reject(error);
  }
);

export default api;
import React, { createContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const themes = {
  light: {
    name: 'light',
    colors: {
      primary: '#4CAF50',
      background: '#ffffff',
      surface: '#f8f9fa',
      text: '#212529',
      textSecondary: '#6c757d',
      border: '#dee2e6',
      disabled: '#e9ecef',
      error: '#dc3545',
      success: '#28a745',
      warning: '#ffc107',
    },
  },
  dark: {
    name: 'dark',
    colors: {
      primary: '#4CAF50',
      background: '#1a1a1a',
      surface: '#2d2d2d',
      text: '#ffffff',
      textSecondary: '#b0b0b0',
      border: '#404040',
      disabled: '#404040',
      error: '#f44336',
      success: '#4CAF50',
      warning: '#ff9800',
    },
  },
  nature: {
    name: 'nature',
    colors: {
      primary: '#2E7D32',
      background: '#f1f8e9',
      surface: '#ffffff',
      text: '#1b5e20',
      textSecondary: '#388e3c',
      border: '#c8e6c9',
      disabled: '#e8f5e8',
      error: '#d32f2f',
      success: '#2e7d32',
      warning: '#f57c00',
    },
  },
  sunset: {
    name: 'sunset',
    colors: {
      primary: '#FF6B35',
      background: '#fff3e0',
      surface: '#ffffff',
      text: '#bf360c',
      textSecondary: '#e65100',
      border: '#ffcc02',
      disabled: '#fff8e1',
      error: '#d84315',
      success: '#2e7d32',
      warning: '#ff8f00',
    },
  },
};

interface ThemeContextType {
  theme: any;
  themes: typeof themes;
  setTheme: (themeName: string) => void;
}

export const ThemeContext = createContext<ThemeContextType>({
  theme: themes.light,
  themes,
  setTheme: () => {},
});

interface ThemeProviderProps {
  children: ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const [currentTheme, setCurrentTheme] = useState(themes.light);

  useEffect(() => {
    loadTheme();
  }, []);

  const loadTheme = async () => {
    try {
      const savedTheme = await AsyncStorage.getItem('theme');
      if (savedTheme && themes[savedTheme as keyof typeof themes]) {
        setCurrentTheme(themes[savedTheme as keyof typeof themes]);
      }
    } catch (error) {
      console.error('Error loading theme:', error);
    }
  };

  const setTheme = async (themeName: string) => {
    try {
      if (themes[themeName as keyof typeof themes]) {
        setCurrentTheme(themes[themeName as keyof typeof themes]);
        await AsyncStorage.setItem('theme', themeName);
      }
    } catch (error) {
      console.error('Error saving theme:', error);
    }
  };

  return (
    <ThemeContext.Provider value={{ theme: currentTheme, themes, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};
import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { v4 as uuidv4 } from 'uuid';

export type TabType = 'map' | 'sos' | 'food' | 'heatmap' | 'globe';

interface AppContextType {
  username: string | null;
  deviceId: string | null;
  location: { lat: number; lng: number } | null;
  locationError: string | null;
  setUsername: (name: string) => void;
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  followedDestination: { lat: number; lng: number; name: string } | null;
  setFollowedDestination: (dest: { lat: number; lng: number; name: string } | null) => void;
  isDarkMode: boolean;
  toggleDarkMode: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [username, setUsernameState] = useState<string | null>(null);
  const [deviceId, setDeviceIdState] = useState<string | null>(null);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('map');
  const [followedDestination, setFollowedDestination] = useState<{ lat: number; lng: number; name: string } | null>(null);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(false);

  // Initialize from localStorage (representing SharedPreferences)
  useEffect(() => {
    const storedUsername = localStorage.getItem('geoaid_username');
    let storedDeviceId = localStorage.getItem('geoaid_device_id');
    
    if (storedUsername) {
      setUsernameState(storedUsername);
    }
    
    if (!storedDeviceId) {
      storedDeviceId = uuidv4();
      localStorage.setItem('geoaid_device_id', storedDeviceId);
    }
    setDeviceIdState(storedDeviceId);

    const storedTheme = localStorage.getItem('geoaid_theme');
    if (storedTheme === 'dark') {
      setIsDarkMode(true);
      document.documentElement.classList.add('dark');
    }
  }, []);

  const toggleDarkMode = () => {
    setIsDarkMode(prev => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('geoaid_theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('geoaid_theme', 'light');
      }
      return next;
    });
  };

  const setUsername = (name: string) => {
    localStorage.setItem('geoaid_username', name);
    setUsernameState(name);
  };

  // Setup location tracking
  useEffect(() => {
    if (!username) return; // Only track after onboarding

    if (!('geolocation' in navigator)) {
      setLocationError('Geolocation is not supported by your browser');
      return;
    }

    const success = (position: GeolocationPosition) => {
      setLocation({
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      });
      setLocationError(null);
    };

    const error = (err: GeolocationPositionError) => {
      setLocationError(err.message);
    };

    // Get initial position
    navigator.geolocation.getCurrentPosition(success, error, {
      enableHighAccuracy: true,
    });

    // Set up continuous tracking
    const watchId = navigator.geolocation.watchPosition(success, error, {
      enableHighAccuracy: true,
      maximumAge: 10000,
      timeout: 5000,
    });

    return () => navigator.geolocation.clearWatch(watchId);
  }, [username]);

  return (
    <AppContext.Provider value={{ username, deviceId, location, locationError, setUsername, activeTab, setActiveTab, followedDestination, setFollowedDestination, isDarkMode, toggleDarkMode }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}

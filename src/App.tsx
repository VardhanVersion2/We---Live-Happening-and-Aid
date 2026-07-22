import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { HomeScreen } from './screens/HomeScreen';
import { SplashScreen } from './components/SplashScreen';

function AppContent() {
  const { username } = useApp();
  const [showSplash, setShowSplash] = useState(true);

  if (showSplash) {
    return <SplashScreen onFinish={() => setShowSplash(false)} />;
  }

  if (!username) {
    return <OnboardingScreen />;
  }

  return <HomeScreen />;
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

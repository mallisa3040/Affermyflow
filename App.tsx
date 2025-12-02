
import React, { useState, useEffect } from 'react';
import { Screen, User } from './types';
import SplashScreen from './components/SplashScreen';
import HomeScreen from './components/HomeScreen';
import JournalScreen from './components/JournalScreen';
import AudioScreen from './components/AudioScreen';
import ProfileScreen from './components/ProfileScreen';
import AuthScreen from './components/AuthScreen';
import BottomNav from './components/BottomNav';
import { authService } from './services/authService';

const App: React.FC = () => {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [activeScreen, setActiveScreen] = useState<Screen>(Screen.Home);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 3000);
    
    // Check for existing session
    const currentUser = authService.getCurrentUser();
    if (currentUser) {
      setUser(currentUser);
    }

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const handleLogin = (user: User) => {
    setUser(user);
  };

  const handleLogout = () => {
    authService.logout();
    setUser(null);
    setActiveScreen(Screen.Home); // Reset screen
  };

  const renderScreen = () => {
    switch (activeScreen) {
      case Screen.Home:
        return <HomeScreen />;
      case Screen.Journal:
        return <JournalScreen />;
      case Screen.Audio:
        return <AudioScreen />;
      case Screen.Profile:
        return <ProfileScreen isDarkMode={isDarkMode} setIsDarkMode={setIsDarkMode} user={user!} onLogout={handleLogout} />;
      default:
        return <HomeScreen />;
    }
  };

  return (
    <div className="bg-gray-200 dark:bg-black min-h-screen flex items-center justify-center p-4 font-sans">
      {/* iPhone 14 Frame */}
      <div className="w-[420px] h-[880px] bg-gray-900 rounded-[60px] p-4 shadow-2xl">
        <div className="w-full h-full bg-white rounded-[40px] overflow-hidden relative">
          {/* Notch */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-40 h-8 bg-gray-900 rounded-b-2xl z-20"></div>
          
          <div className="w-full h-full bg-gradient-to-b from-sky-200 to-cyan-400 dark:from-gray-900 dark:to-slate-800">
            {showSplash ? (
              <SplashScreen />
            ) : !user ? (
               // Auth Screen if not logged in
               <AuthScreen onLogin={handleLogin} />
            ) : (
              // Main App if logged in
              <>
                <main className="h-[calc(100%-80px)] overflow-y-auto pb-4">
                  {renderScreen()}
                </main>
                <BottomNav activeScreen={activeScreen} setActiveScreen={setActiveScreen} />
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;

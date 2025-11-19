
import React, { useState, useEffect } from 'react';
import { Screen } from './types';
import SplashScreen from './components/SplashScreen';
import HomeScreen from './components/HomeScreen';
import JournalScreen from './components/JournalScreen';
import AudioScreen from './components/AudioScreen';
import ProfileScreen from './components/ProfileScreen';
import BottomNav from './components/BottomNav';

const App: React.FC = () => {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [activeScreen, setActiveScreen] = useState<Screen>(Screen.Home);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 3000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const renderScreen = () => {
    switch (activeScreen) {
      case Screen.Home:
        return <HomeScreen />;
      case Screen.Journal:
        return <JournalScreen />;
      case Screen.Audio:
        return <AudioScreen />;
      case Screen.Profile:
        return <ProfileScreen isDarkMode={isDarkMode} setIsDarkMode={setIsDarkMode} />;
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
            ) : (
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

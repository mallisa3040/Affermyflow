
import React from 'react';
import { Screen } from '../types';
import BulbIcon from './icons/BulbIcon';
import BookIcon from './icons/BookIcon';
import HeadphonesIcon from './icons/HeadphonesIcon';
import PersonIcon from './icons/PersonIcon';

interface BottomNavProps {
  activeScreen: Screen;
  setActiveScreen: (screen: Screen) => void;
}

const NavItem: React.FC<{
  screen: Screen;
  activeScreen: Screen;
  setActiveScreen: (screen: Screen) => void;
  children: React.ReactNode;
}> = ({ screen, activeScreen, setActiveScreen, children }) => {
  const isActive = activeScreen === screen;
  const activeClass = 'text-cyan-500 dark:text-cyan-300';
  const inactiveClass = 'text-gray-500 dark:text-gray-400';

  return (
    <button
      onClick={() => setActiveScreen(screen)}
      className={`flex flex-col items-center justify-center w-1/4 transition-colors duration-200 ${isActive ? activeClass : inactiveClass}`}
    >
      {children}
      <span className={`text-xs mt-1 ${isActive ? 'font-semibold' : 'font-normal'}`}>{screen}</span>
    </button>
  );
};

const BottomNav: React.FC<BottomNavProps> = ({ activeScreen, setActiveScreen }) => {
  return (
    <nav className="absolute bottom-0 left-0 right-0 h-20 bg-white/50 dark:bg-gray-800/50 backdrop-blur-lg border-t border-black/5 dark:border-white/5 flex justify-around items-center rounded-b-[40px]">
      <NavItem screen={Screen.Home} activeScreen={activeScreen} setActiveScreen={setActiveScreen}>
        <BulbIcon className="w-7 h-7" />
      </NavItem>
      <NavItem screen={Screen.Journal} activeScreen={activeScreen} setActiveScreen={setActiveScreen}>
        <BookIcon className="w-7 h-7" />
      </NavItem>
      <NavItem screen={Screen.Audio} activeScreen={activeScreen} setActiveScreen={setActiveScreen}>
        <HeadphonesIcon className="w-7 h-7" />
      </NavItem>
      <NavItem screen={Screen.Profile} activeScreen={activeScreen} setActiveScreen={setActiveScreen}>
        <PersonIcon className="w-7 h-7" />
      </NavItem>
    </nav>
  );
};

export default BottomNav;

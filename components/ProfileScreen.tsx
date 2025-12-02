
import React, { useState } from 'react';
import BellIcon from './icons/BellIcon';
import MicrophoneIcon from './icons/MicrophoneIcon';
import CrownIcon from './icons/CrownIcon';
import LogoutIcon from './icons/LogoutIcon';
import InsightsWidget from './InsightsWidget';
import { User } from '../types';

interface ProfileScreenProps {
  isDarkMode: boolean;
  setIsDarkMode: (isDark: boolean) => void;
  user: User;
  onLogout: () => void;
}

const Toggle: React.FC<{ label: string; enabled: boolean; onToggle: () => void; children: React.ReactNode }> = ({ label, enabled, onToggle, children }) => (
    <div className="flex items-center justify-between py-3">
        <div className="flex items-center space-x-3">
            {children}
            <span className="text-slate-700 dark:text-slate-200 font-medium">{label}</span>
        </div>
        <button
            onClick={onToggle}
            aria-label={`Toggle ${label}`}
            className={`w-12 h-7 rounded-full flex items-center transition-colors duration-300 focus:outline-none shadow-inner ${enabled ? 'bg-cyan-500' : 'bg-gray-300 dark:bg-gray-600'}`}
        >
            <span
                className={`w-5 h-5 bg-white rounded-full shadow-md transform transition-transform duration-300 ${enabled ? 'translate-x-6' : 'translate-x-1'}`}
            />
        </button>
    </div>
);

const ProfileScreen: React.FC<ProfileScreenProps> = ({ isDarkMode, setIsDarkMode, user, onLogout }) => {
    const [notificationsEnabled, setNotificationsEnabled] = useState(true);
    const [voicePrefs, setVoicePrefs] = useState(false);

    return (
        <div className="p-6 pt-16 h-full overflow-y-auto text-slate-800 dark:text-slate-100">
            <h1 className="text-3xl font-bold mb-6">Profile</h1>
            
            {/* Profile Section */}
            <div className="flex flex-col items-center mb-8 relative">
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-cyan-400 to-sky-500 flex items-center justify-center shadow-lg mb-4 ring-4 ring-white/30 dark:ring-white/10 text-white font-bold text-4xl">
                    {user.name.charAt(0).toUpperCase()}
                </div>
                <h2 className="text-2xl font-semibold">{user.name}</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">{user.email}</p>
                <div className="flex items-center text-sm text-yellow-600 dark:text-yellow-400 mt-2 bg-yellow-100/50 dark:bg-yellow-900/40 px-3 py-1 rounded-full">
                    <CrownIcon className="w-4 h-4 mr-1.5" />
                    <span>Premium Subscriber</span>
                </div>
            </div>

            {/* Integrated Insights Widget (Replaces simple stats) */}
            <div className="mb-8">
                <h2 className="text-xl font-bold mb-4 ml-1">Your Activity</h2>
                <InsightsWidget />
            </div>

            {/* Settings Section */}
            <h2 className="text-xl font-bold mb-4 ml-1">Settings</h2>
            <div className="bg-white/30 dark:bg-gray-800/50 backdrop-blur-sm rounded-xl shadow-lg p-2 divide-y divide-slate-300/50 dark:divide-slate-700/50 mb-8">
                <div className="px-3">
                    <Toggle label="Dark Mode" enabled={isDarkMode} onToggle={() => setIsDarkMode(!isDarkMode)}>
                        <div className="w-6 h-6 rounded-full bg-slate-400 dark:bg-slate-500 flex items-center justify-center">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
                        </div>
                    </Toggle>
                </div>
                 <div className="px-3">
                    <Toggle label="Notifications" enabled={notificationsEnabled} onToggle={() => setNotificationsEnabled(!notificationsEnabled)}>
                       <BellIcon className="w-6 h-6 text-slate-600 dark:text-slate-300" />
                    </Toggle>
                </div>
                 <div className="px-3">
                    <Toggle label="Voice Preferences" enabled={voicePrefs} onToggle={() => setVoicePrefs(!voicePrefs)}>
                        <MicrophoneIcon className="w-6 h-6 text-slate-600 dark:text-slate-300" />
                    </Toggle>
                </div>
            </div>

            {/* Logout Button */}
            <button 
                onClick={onLogout}
                className="w-full flex items-center justify-center space-x-2 py-3 mb-8 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-colors font-bold"
            >
                <LogoutIcon className="w-5 h-5" />
                <span>Log Out</span>
            </button>
        </div>
    );
};

export default ProfileScreen;

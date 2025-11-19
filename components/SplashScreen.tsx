
import React from 'react';

const Soundwave: React.FC = () => (
  <div className="flex justify-center items-center space-x-2 h-16">
    <div className="w-1.5 h-4 bg-white/80 rounded-full animate-soundwave" style={{ animationDelay: '0s' }}></div>
    <div className="w-1.5 h-8 bg-white/80 rounded-full animate-soundwave" style={{ animationDelay: '0.2s' }}></div>
    <div className="w-1.5 h-12 bg-white/80 rounded-full animate-soundwave" style={{ animationDelay: '0.4s' }}></div>
    <div className="w-1.5 h-8 bg-white/80 rounded-full animate-soundwave" style={{ animationDelay: '0.6s' }}></div>
    <div className="w-1.5 h-4 bg-white/80 rounded-full animate-soundwave" style={{ animationDelay: '0.8s' }}></div>
    <div className="w-1.5 h-12 bg-white/80 rounded-full animate-soundwave" style={{ animationDelay: '1s' }}></div>
    <div className="w-1.5 h-4 bg-white/80 rounded-full animate-soundwave" style={{ animationDelay: '1.2s' }}></div>
  </div>
);


const SplashScreen: React.FC = () => {
  return (
    <div className="flex flex-col items-center justify-center h-full text-white text-center">
      <div className="flex-grow flex flex-col items-center justify-center">
        <Soundwave />
        <h1 className="text-3xl font-light mt-8 tracking-wider">Your voice, your power</h1>
      </div>
      <p className="text-lg font-bold mb-8">AffirmFlow</p>
    </div>
  );
};

export default SplashScreen;

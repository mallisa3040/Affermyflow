
import React, { useState } from 'react';
import { authService } from '../services/authService';
import { User } from '../types';

interface AuthScreenProps {
  onLogin: (user: User) => void;
}

const AuthScreen: React.FC<AuthScreenProps> = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      let user: User;
      if (isLogin) {
        user = await authService.login(email, password);
      } else {
        if (!name) throw new Error('Name is required');
        user = await authService.signup(name, email, password);
      }
      onLogin(user);
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="h-full flex flex-col justify-center items-center p-6 text-slate-800 dark:text-white">
      <div className="w-full max-w-sm">
        {/* Header */}
        <div className="text-center mb-10">
           <div className="inline-block p-4 rounded-full bg-white/30 dark:bg-white/10 backdrop-blur-md mb-4 shadow-lg animate-bloom">
                <span className="text-4xl">✨</span>
           </div>
           <h1 className="text-3xl font-bold mb-2">Welcome to AffirmFlow</h1>
           <p className="text-slate-600 dark:text-slate-300">Your daily dose of positivity.</p>
        </div>

        {/* Form */}
        <div className="bg-white/50 dark:bg-gray-800/50 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border border-white/20">
          <div className="flex justify-center mb-6 border-b border-gray-200 dark:border-gray-700 pb-2">
            <button
              onClick={() => { setIsLogin(true); setError(''); }}
              className={`pb-2 px-4 font-bold transition-colors relative ${isLogin ? 'text-cyan-600 dark:text-cyan-400' : 'text-gray-400'}`}
            >
              Sign In
              {isLogin && <div className="absolute bottom-[-1px] left-0 right-0 h-0.5 bg-cyan-500 rounded-t-full"></div>}
            </button>
            <button
              onClick={() => { setIsLogin(false); setError(''); }}
              className={`pb-2 px-4 font-bold transition-colors relative ${!isLogin ? 'text-cyan-600 dark:text-cyan-400' : 'text-gray-400'}`}
            >
              Sign Up
              {!isLogin && <div className="absolute bottom-[-1px] left-0 right-0 h-0.5 bg-cyan-500 rounded-t-full"></div>}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400 ml-1">Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-white/50 dark:bg-black/20 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-cyan-400 transition-all"
                  placeholder="Your Name"
                  required={!isLogin}
                />
              </div>
            )}
            
            <div className="space-y-1">
               <label className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400 ml-1">Email</label>
               <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white/50 dark:bg-black/20 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-cyan-400 transition-all"
                placeholder="hello@example.com"
                required
              />
            </div>

            <div className="space-y-1">
               <label className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400 ml-1">Password</label>
               <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white/50 dark:bg-black/20 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-cyan-400 transition-all"
                placeholder="••••••••"
                required
              />
            </div>

            {error && (
              <div className="bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-300 text-xs p-3 rounded-lg text-center font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-cyan-500/30 transition-all transform hover:scale-[1.02] flex items-center justify-center mt-6"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                isLogin ? 'Log In' : 'Create Account'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AuthScreen;

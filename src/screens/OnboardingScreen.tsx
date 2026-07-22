import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

export function OnboardingScreen() {
  const { setUsername } = useApp();
  const [inputValue, setInputValue] = useState('');
  const [error, setError] = useState('');

  const handleContinue = () => {
    const trimmed = inputValue.trim();
    if (!trimmed) {
      setError('Username cannot be empty');
      return;
    }
    
    // Check location permission before continuing if possible,
    // though the browser handles the prompt when we actually request it.
    setUsername(trimmed);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-900 px-6 transition-colors duration-300">
      <div className="w-full max-w-sm flex flex-col items-center bg-white dark:bg-slate-800 p-8 rounded-3xl m3-shadow border border-slate-100 dark:border-slate-700">
        <div className="w-16 h-16 bg-[#0B2149] rounded-xl flex items-center justify-center mb-6 m3-shadow">
          <svg className="w-10 h-10" viewBox="0 0 100 100">
            <defs>
              <linearGradient id="tricolor_onboarding" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#25A5F5" />
                <stop offset="50%" stopColor="#FFFFFF" />
                <stop offset="100%" stopColor="#68B936" />
              </linearGradient>
            </defs>
            <path d="M 20 30 L 35 70 L 50 40 L 65 70 L 80 30" fill="none" stroke="url(#tricolor_onboarding)" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        
        <h1 className="text-3xl font-semibold mb-2 text-slate-800 dark:text-white tracking-tight" style={{ fontFamily: "'Playfair Display', serif" }}>We</h1>
        <p className="text-slate-500 dark:text-slate-400 mb-8 text-center text-sm">
          Enter your name to connect to emergency services.
        </p>

        <div className="w-full mb-6">
          <input
            type="text"
            placeholder="Username"
            value={inputValue}
            onChange={(e) => {
              setInputValue(e.target.value);
              setError('');
            }}
            className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent text-slate-900 dark:text-white transition-shadow text-sm placeholder-slate-400 dark:placeholder-slate-500"
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleContinue();
            }}
          />
          {error && <p className="text-red-500 text-xs mt-2 ml-1">{error}</p>}
        </div>

        <button
          onClick={handleContinue}
          className="w-full py-3 bg-blue-600 dark:bg-blue-500 hover:bg-blue-700 dark:hover:bg-blue-600 active:bg-blue-800 text-white font-medium rounded-xl transition-colors text-sm shadow-sm"
        >
          Continue
        </button>
      </div>
    </div>
  );
}

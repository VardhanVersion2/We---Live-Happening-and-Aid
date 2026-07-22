import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldAlert, Activity, Users, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ApiService } from '../services/ApiService';

export function SosScreen() {
  const { location, deviceId, username } = useApp();
  const [step, setStep] = useState<'initial' | 'options' | 'sending' | 'success'>('initial');
  const [error, setError] = useState<string | null>(null);
  const [sosMessage, setSosMessage] = useState<string>('');

  const handleSosTrigger = () => {
    setStep('options');
  };

  const confirmSos = async (type: 'MEDICAL' | 'GENERAL') => {
    if (!location || !deviceId || !username) {
      setError('Missing location or user data');
      return;
    }
    
    setStep('sending');
    setError(null);
    
    try {
      await ApiService.sendSos({
        deviceId,
        username,
        latitude: location.lat,
        longitude: location.lng,
        type,
        message: sosMessage.trim()
      });
      setStep('success');
      
      // Reset after 3 seconds
      setTimeout(() => {
        setStep('initial');
        setSosMessage('');
      }, 3000);
    } catch (err) {
      setError('Failed to send SOS. Try again.');
      setStep('options');
    }
  };

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-slate-50 dark:bg-slate-900 transition-colors duration-300">
      <AnimatePresence mode="wait">
        {step === 'initial' && (
          <motion.div
            key="initial"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="flex flex-col items-center"
          >
            <div className="bg-red-50 dark:bg-red-950/30 p-6 rounded-3xl border border-red-100 dark:border-red-900/50 flex flex-col items-center gap-6 max-w-sm w-full shadow-sm">
              <button
                onClick={handleSosTrigger}
                className="w-48 h-48 bg-red-600 hover:bg-red-700 active:bg-red-800 rounded-full flex flex-col items-center justify-center text-white m3-shadow transition-transform active:scale-95 shrink-0"
              >
                <ShieldAlert size={48} className="mb-2" />
                <span className="text-3xl font-bold tracking-wider">SOS</span>
              </button>
              <div className="text-center">
                <p className="text-sm font-bold text-red-800 dark:text-red-400 mb-1">EMERGENCY SOS</p>
                <p className="text-[10px] text-red-600 dark:text-red-500 leading-tight uppercase tracking-wide">
                  Tap to alert emergency teams
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {step === 'options' && (
          <motion.div
            key="options"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            className="w-full max-w-sm flex flex-col gap-4"
          >
            <h2 className="text-2xl font-semibold text-center mb-4 dark:text-white">What kind of help?</h2>
            
            <button
              onClick={() => confirmSos('MEDICAL')}
              className="w-full bg-white dark:bg-zinc-900 border border-red-200 dark:border-red-900/50 p-6 rounded-3xl shadow-sm flex items-center gap-4 hover:border-red-500 transition-colors"
            >
              <div className="bg-red-100 dark:bg-red-900/30 p-3 rounded-full text-red-600 dark:text-red-400">
                <Activity size={32} />
              </div>
              <div className="text-left">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Medical</h3>
                <p className="text-gray-500 dark:text-zinc-400 text-sm">Require immediate medical attention</p>
              </div>
            </button>

            <button
              onClick={() => confirmSos('GENERAL')}
              className="w-full bg-white dark:bg-zinc-900 border border-blue-200 dark:border-blue-900/50 p-6 rounded-3xl shadow-sm flex items-center gap-4 hover:border-blue-500 transition-colors"
            >
              <div className="bg-blue-100 dark:bg-blue-900/30 p-3 rounded-full text-blue-600 dark:text-blue-400">
                <Users size={32} />
              </div>
              <div className="text-left">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white">General Help</h3>
                <p className="text-gray-500 dark:text-zinc-400 text-sm">Need rescue, supplies, or assistance</p>
              </div>
            </button>

            <div className="w-full mt-2">
              <label className="block text-xs font-semibold text-gray-500 dark:text-zinc-400 mb-2 uppercase tracking-wider">
                Optional Message (Max 50 words)
              </label>
              <textarea
                value={sosMessage}
                onChange={(e) => setSosMessage(e.target.value)}
                placeholder="E.g. Trapped on 2nd floor, need boat..."
                className="w-full bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-2xl p-4 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 resize-none h-24"
              />
              <div className="text-[10px] text-right text-gray-400 mt-1">
                {sosMessage.trim().split(/\s+/).filter(Boolean).length}/50 words
              </div>
            </div>

            <button
              onClick={() => setStep('initial')}
              className="mt-6 text-gray-500 dark:text-zinc-400 font-medium py-3 hover:text-gray-900 dark:hover:text-white transition-colors"
            >
              Cancel
            </button>

            {error && <p className="text-red-500 text-center text-sm">{error}</p>}
          </motion.div>
        )}

        {step === 'sending' && (
          <motion.div
            key="sending"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="flex flex-col items-center"
          >
            <div className="w-16 h-16 border-4 border-red-600 border-t-transparent rounded-full animate-spin mb-6"></div>
            <p className="text-lg font-medium text-gray-900 dark:text-white">Broadcasting SOS...</p>
          </motion.div>
        )}

        {step === 'success' && (
          <motion.div
            key="success"
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="flex flex-col items-center text-center"
          >
            <div className="w-24 h-24 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mb-6">
              <CheckCircle2 size={48} className="text-green-600 dark:text-green-400" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">SOS Sent Successfully</h2>
            <p className="text-gray-500 dark:text-zinc-400 max-w-[260px]">
              Help is on the way. Please stay at your current location if safe.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

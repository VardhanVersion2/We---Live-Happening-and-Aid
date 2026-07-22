import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

export function SplashScreen({ onFinish }: { onFinish: () => void }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onFinish();
    }, 2500);
    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.5 }}
        className="fixed inset-0 z-[9999] bg-slate-900 flex flex-col items-center justify-center"
      >
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{
            duration: 0.8,
            ease: "easeOut",
          }}
          className="flex flex-col items-center"
        >
          {/* Logo container. If the user uploaded a logo.png to public, it will show. 
              We also provide a fallback styling that looks good. */}
          <div className="w-32 h-32 mb-6 rounded-3xl overflow-hidden shadow-2xl relative border-4 border-slate-800">
             <img 
               src="/logo.png" 
               alt="We Logo" 
               className="w-full h-full object-cover"
               onError={(e) => {
                 // Fallback if logo.png is not found
                 e.currentTarget.style.display = 'none';
                 e.currentTarget.nextElementSibling?.classList.remove('hidden');
               }}
             />
             {/* Fallback SVG matching the description in case logo.png isn't available yet */}
             <div className="hidden absolute inset-0 bg-[#0B2149] flex items-center justify-center">
               <div className="relative w-full h-full">
                 <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100">
                    <defs>
                      <linearGradient id="tricolor" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#25A5F5" />
                        <stop offset="50%" stopColor="#FFFFFF" />
                        <stop offset="100%" stopColor="#68B936" />
                      </linearGradient>
                    </defs>
                    {/* W shape */}
                    <path d="M 20 30 L 35 70 L 50 40 L 65 70 L 80 30" fill="none" stroke="url(#tricolor)" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/>
                 </svg>
               </div>
             </div>
          </div>
          
          <motion.h1 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.8 }}
            className="text-4xl font-bold text-white tracking-tight"
            style={{ fontFamily: "'Playfair Display', serif" }}
          >
            We
          </motion.h1>
          <motion.p
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.8 }}
            className="text-blue-200 mt-2 text-sm font-medium"
          >
            Emergency & Resource Mapping
          </motion.p>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1, duration: 0.5 }}
            className="text-white/60 mt-8 text-xs font-serif italic absolute bottom-12"
          >
            "with you" - VK
          </motion.p>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

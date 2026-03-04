"use client";
import React from 'react';
import { motion } from 'framer-motion';

export default function LiquidGlassButton({ children, onClick, className = '' }: any) {
  const liquidVariants = {
    animate: (i: number) => ({
      x: [0, 15 * (i % 2 === 0 ? 1 : -1), 0], y: [0, 10 * (i % 3 === 0 ? 1 : -1), 0],
      scale: [1, 1.1 + (i * 0.02), 1], rotate: [0, 5 * (i % 2 === 0 ? 1 : -1), 0],
      transition: { duration: 8 + (i * 2), repeat: Infinity, ease: "linear" as const },
    }),
  };
  return (
    <motion.button onClick={onClick} className={`relative overflow-hidden group py-3 px-6 font-bold tracking-wide text-white [text-shadow:_0_2px_4px_rgba(0,0,0,0.5)] bg-[#007AFF]/25 backdrop-blur-2xl rounded-2xl border border-white/20 border-t-white/50 border-l-white/30 shadow-[inset_0_2px_3px_rgba(255,255,255,0.3),_inset_0_-3px_5px_rgba(0,0,0,0.1),_0_10px_25px_rgba(0,122,255,0.3)] transition-all duration-300 ease-out transform-gpu hover:scale-[1.04] hover:shadow-[inset_0_2px_4px_rgba(255,255,255,0.6),_inset_0_-3px_5px_rgba(0,0,0,0.1),_0_20px_40px_rgba(0,122,255,0.4)] active:scale-[0.96] ${className}`}>
      <div className="absolute inset-0 z-0 opacity-60 group-hover:opacity-100 transition-opacity duration-300 ease-out blur-xl pointer-events-none overflow-hidden scale-110">
        <motion.div custom={1} variants={liquidVariants} animate="animate" className="absolute -top-1/2 -left-1/2 w-full h-full bg-[#00A2FF]/30 rounded-full" />
        <motion.div custom={2} variants={liquidVariants} animate="animate" className="absolute top-0 right-0 w-[80%] h-[80%] bg-white/20 rounded-full" />
        <motion.div custom={3} variants={liquidVariants} animate="animate" className="absolute bottom-0 left-0 w-[60%] h-[60%] bg-[#0055FF]/40 rounded-full" />
      </div>
      <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/20 to-transparent z-1 pointer-events-none rounded-t-2xl"></div>
      <span className="relative z-10 flex items-center justify-center gap-2 text-[17px]">{children}</span>
    </motion.button>
  );
}

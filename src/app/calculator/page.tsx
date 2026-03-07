"use client";
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import LiquidGlassButton from '@/components/LiquidGlassButton';

const modalSpring = { type: "spring" as const, damping: 30, stiffness: 200, mass: 0.5 };

export default function Calculator() {
    const router = useRouter();
    const [activeTab, setActiveTab] = useState<'profit' | 'price'>('profit');

    // Profit Tab State
    const [salesPrice, setSalesPrice] = useState<string>('');
    const [cost, setCost] = useState<string>('');

    // Price Tab State
    const [targetCost, setTargetCost] = useState<string>('');
    const [targetMargin, setTargetMargin] = useState<string>('30'); // Default 30% margin

    // Derived Values
    const profitNet = (Number(salesPrice) || 0) - (Number(cost) || 0);
    const profitMargin = salesPrice && Number(salesPrice) > 0
        ? ((profitNet / Number(salesPrice)) * 100).toFixed(1)
        : '0.0';

    const suggestedPrice = (Number(targetCost) || 0) / (1 - ((Number(targetMargin) || 0) / 100));
    const targetProfit = suggestedPrice - (Number(targetCost) || 0);

    return (
        <motion.main
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="min-h-screen bg-[#F5F5F7] p-6 md:p-8 pb-32 font-sans selection:bg-[#007AFF] selection:text-white relative flex flex-col items-center justify-center"
        >
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-[#007AFF]/5 rounded-full blur-3xl pointer-events-none"></div>

            <button
                onClick={() => router.back()}
                className="absolute top-6 left-8 text-[#86868B] hover:text-[#1D1D1F] transition-colors duration-500 text-[15px] font-medium flex items-center gap-1 z-50"
            >
                ← Volver
            </button>

            <div className="w-full max-w-lg z-10">
                <header className="mb-10 text-center">
                    <h1 className="text-[40px] md:text-[56px] font-bold text-[#1D1D1F] tracking-tight leading-none mb-4">Calculadora</h1>
                    <p className="text-[#86868B] text-[17px] font-medium">Proyecta y analiza tu rentabilidad al instante.</p>
                </header>

                {/* Tab Switcher */}
                <div className="flex bg-gray-200/50 backdrop-blur-md rounded-2xl p-1 mb-8 shadow-inner relative">
                    <button
                        onClick={() => setActiveTab('profit')}
                        className={`flex-1 py-3 text-[15px] font-medium rounded-xl transition-all duration-300 relative z-10 ${activeTab === 'profit' ? 'text-[#1D1D1F]' : 'text-[#86868B] hover:text-[#1D1D1F]'}`}
                    >
                        Ganancia Neta
                    </button>
                    <button
                        onClick={() => setActiveTab('price')}
                        className={`flex-1 py-3 text-[15px] font-medium rounded-xl transition-all duration-300 relative z-10 ${activeTab === 'price' ? 'text-[#1D1D1F]' : 'text-[#86868B] hover:text-[#1D1D1F]'}`}
                    >
                        Sugerir Precio
                    </button>

                    {/* Active indicator */}
                    <div
                        className="absolute top-1 bottom-1 w-[calc(50%-4px)] bg-white rounded-xl shadow-sm transition-transform duration-500 cubic-bezier(0.16, 1, 0.3, 1)"
                        style={{
                            transform: `translateX(${activeTab === 'profit' ? '0' : '100%'})`,
                        }}
                    />
                </div>

                {/* Content Container */}
                <div className="bg-white/80 backdrop-blur-2xl rounded-[32px] p-8 shadow-xl border border-white">
                    <AnimatePresence mode="wait">
                        {activeTab === 'profit' ? (
                            <motion.div
                                key="profit"
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 20 }}
                                transition={modalSpring}
                                className="space-y-6"
                            >
                                <div>
                                    <label className="block text-[13px] font-bold text-[#86868B] uppercase tracking-wider mb-2">Precio de Venta ($)</label>
                                    <input
                                        type="number"
                                        value={salesPrice}
                                        onChange={(e) => setSalesPrice(e.target.value)}
                                        placeholder="0"
                                        className="w-full bg-transparent border-b border-gray-200 focus:border-[#007AFF] text-[32px] font-semibold text-[#1D1D1F] pb-2 outline-none transition-colors placeholder:text-gray-300"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[13px] font-bold text-[#86868B] uppercase tracking-wider mb-2">Costo ($)</label>
                                    <input
                                        type="number"
                                        value={cost}
                                        onChange={(e) => setCost(e.target.value)}
                                        placeholder="0"
                                        className="w-full bg-transparent border-b border-gray-200 focus:border-[#007AFF] text-[32px] font-semibold text-[#1D1D1F] pb-2 outline-none transition-colors placeholder:text-gray-300"
                                    />
                                </div>

                                <div className="pt-8 mt-2 border-t border-gray-100 flex flex-col md:flex-row justify-between items-end gap-6">
                                    <div>
                                        <span className="block text-[13px] font-bold text-[#86868B] uppercase tracking-wider mb-1">Ganancia Neta</span>
                                        <span className={`text-[48px] font-bold tracking-tighter leading-none ${profitNet >= 0 ? 'text-[#34C759]' : 'text-[#FF3B30]'}`}>
                                            ${profitNet.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                                        </span>
                                    </div>
                                    <div className="text-right md:pb-2">
                                        <span className="block text-[13px] font-bold text-[#86868B] uppercase tracking-wider mb-1">Margen</span>
                                        <span className="text-[24px] font-semibold text-[#1D1D1F]">{profitMargin}%</span>
                                    </div>
                                </div>
                            </motion.div>
                        ) : (
                            <motion.div
                                key="price"
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 20 }}
                                transition={modalSpring}
                                className="space-y-6"
                            >
                                <div>
                                    <label className="block text-[13px] font-bold text-[#86868B] uppercase tracking-wider mb-2">Costo Total ($)</label>
                                    <input
                                        type="number"
                                        value={targetCost}
                                        onChange={(e) => setTargetCost(e.target.value)}
                                        placeholder="0"
                                        className="w-full bg-transparent border-b border-gray-200 focus:border-[#007AFF] text-[32px] font-semibold text-[#1D1D1F] pb-2 outline-none transition-colors placeholder:text-gray-300"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[13px] font-bold text-[#86868B] uppercase tracking-wider mb-2">Margen Deseado (%)</label>
                                    <input
                                        type="number"
                                        value={targetMargin}
                                        onChange={(e) => setTargetMargin(e.target.value)}
                                        placeholder="30"
                                        className="w-full bg-transparent border-b border-gray-200 focus:border-[#007AFF] text-[32px] font-semibold text-[#1D1D1F] pb-2 outline-none transition-colors placeholder:text-gray-300"
                                    />
                                </div>

                                <div className="pt-8 mt-2 border-t border-gray-100 flex flex-col md:flex-row justify-between items-end gap-6">
                                    <div>
                                        <span className="block text-[13px] font-bold text-[#86868B] uppercase tracking-wider mb-1">Precio Sugerido</span>
                                        <span className="text-[48px] font-bold tracking-tighter leading-none text-[#007AFF]">
                                            ${(isFinite(suggestedPrice) ? suggestedPrice : 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                                        </span>
                                    </div>
                                    <div className="text-right md:pb-2">
                                        <span className="block text-[13px] font-bold text-[#86868B] uppercase tracking-wider mb-1">Ganancia</span>
                                        <span className="text-[24px] font-semibold text-[#34C759]">
                                            ${(isFinite(targetProfit) ? targetProfit : 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                                        </span>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </motion.main>
    );
}

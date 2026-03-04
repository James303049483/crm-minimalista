"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { createClient } from '@/utils/supabase/client';
import LiquidGlassButton from './LiquidGlassButton';

export default function LoginForm() {
    const router = useRouter();
    const supabase = createClient();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    // To handle initial mode parameter 
    const [isSignUp, setIsSignUp] = useState(false);
    useEffect(() => {
        if (typeof window !== 'undefined' && window.location.search.includes('signup=true')) {
            setIsSignUp(true);
        }
    }, []);

    const handleAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            if (isSignUp) {
                const { error: signUpError } = await supabase.auth.signUp({
                    email,
                    password,
                });
                if (signUpError) throw signUpError;
                // Optionally handle email confirmation notice here
                router.push('/');
            } else {
                const { error: signInError } = await supabase.auth.signInWithPassword({
                    email,
                    password,
                });
                if (signInError) throw signInError;
                router.push('/'); // Go back to the CRM main page
            }
        } catch (err: any) {
            setError(err.message || 'Se produjo un error durante la autenticación.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white/80 backdrop-blur-2xl rounded-[32px] p-8 shadow-2xl shadow-blue-500/5 border border-white"
        >
            <form onSubmit={handleAuth} className="space-y-6">
                <div>
                    <label className="block text-[13px] font-medium text-[#86868B] mb-2 ml-1">
                        Correo Electrónico
                    </label>
                    <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-transparent border-b border-gray-200 focus:border-[#007AFF] text-[17px] text-[#1D1D1F] pb-2 outline-none transition-colors"
                        placeholder="tu@email.com"
                    />
                </div>

                <div>
                    <label className="block text-[13px] font-medium text-[#86868B] mb-2 ml-1">
                        Contraseña
                    </label>
                    <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-transparent border-b border-gray-200 focus:border-[#007AFF] text-[17px] text-[#1D1D1F] pb-2 outline-none transition-colors"
                        placeholder="••••••••"
                    />
                </div>

                {error && (
                    <div className="text-[#FF3B30] text-[13px] font-medium bg-red-50 p-3 rounded-xl border border-red-100">
                        {error}
                    </div>
                )}

                <div className="pt-4 flex flex-col gap-4">
                    <LiquidGlassButton
                        className="w-full justify-center disabled:opacity-50"
                    >
                        {loading ? 'Cargando...' : isSignUp ? 'Crear Cuenta' : 'Iniciar Sesión'}
                    </LiquidGlassButton>

                    <button
                        type="button"
                        onClick={() => { setIsSignUp(!isSignUp); setError(null); }}
                        className="text-[14px] font-medium text-[#86868B] hover:text-[#1D1D1F] transition-colors"
                    >
                        {isSignUp ? '¿Ya tienes cuenta? Inicia sesión' : '¿No tienes cuenta? Regístrate'}
                    </button>
                </div>
            </form>
        </motion.div>
    );
}

import { useState } from 'react';
import { motion } from 'framer-motion';
import LiquidGlassButton from '@/components/LiquidGlassButton';
import { createClient } from '@/utils/supabase/client';

const modalSpring = { type: "spring" as const, damping: 30, stiffness: 200, mass: 0.5 };

interface OnboardingModalProps {
    userEmail: string;
    onSuccess: () => void;
}

export default function OnboardingModal({ userEmail, onSuccess }: OnboardingModalProps) {
    const [companyName, setCompanyName] = useState('');
    const [companyEmail, setCompanyEmail] = useState(userEmail || '');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const supabase = createClient();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!companyName.trim() || !companyEmail.trim()) return;

        setIsSubmitting(true);
        const { data: { user } } = await supabase.auth.getUser();

        if (user) {
            const { error } = await supabase
                .from('profiles')
                .upsert({
                    id: user.id, // Primary key required for upsert
                    company_name: companyName.trim(),
                    company_email: companyEmail.trim(),
                    email: user.email, // Best-effort backfill
                    subscription_status: 'trialing' // Required by schema constraint if new row
                });

            if (!error) {
                onSuccess();
            } else {
                console.error('Error saving company info:', JSON.stringify(error, null, 2));
                alert(`Error guardando datos: ${error.message}`);
            }
        }
        setIsSubmitting(false);
    };

    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center px-4">
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute inset-0 bg-black/40 backdrop-blur-md"
            />

            <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 30 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={modalSpring}
                className="bg-white/90 backdrop-blur-2xl w-full max-w-md rounded-[32px] p-8 shadow-2xl border border-white relative z-10"
            >
                <div className="mb-8 text-center">
                    <h2 className="text-3xl font-bold text-[#1D1D1F] tracking-tight mb-2">¡Bienvenido!</h2>
                    <p className="text-[#86868B] text-[15px] leading-relaxed">
                        Antes de empezar a generar cotizaciones maravillosas, necesitamos saber el nombre de tu empresa.
                    </p>
                </div>

                <form className="space-y-6" onSubmit={handleSubmit}>
                    <div>
                        <label className="block text-[13px] font-bold text-[#86868B] uppercase tracking-wider mb-2 ml-1">
                            Nombre de la Empresa o Marca
                        </label>
                        <input
                            type="text"
                            required
                            value={companyName}
                            onChange={(e) => setCompanyName(e.target.value)}
                            placeholder="Ej: Minimalista Studio"
                            className="w-full bg-white border border-gray-200 focus:border-[#007AFF] focus:ring-4 focus:ring-[#007AFF]/10 rounded-2xl p-4 text-[17px] text-[#1D1D1F] outline-none transition-all"
                        />
                    </div>

                    <div>
                        <label className="block text-[13px] font-bold text-[#86868B] uppercase tracking-wider mb-2 ml-1">
                            Email de Contacto (Para Cotizaciones)
                        </label>
                        <input
                            type="email"
                            required
                            value={companyEmail}
                            onChange={(e) => setCompanyEmail(e.target.value)}
                            className="w-full bg-white border border-gray-200 focus:border-[#007AFF] focus:ring-4 focus:ring-[#007AFF]/10 rounded-2xl p-4 text-[17px] text-[#1D1D1F] outline-none transition-all"
                        />
                        <p className="text-[12px] text-[#86868B] mt-2 ml-1">
                            Este correo aparecerá públicamente en los PDFs y enlaces de cotización que envíes.
                        </p>
                    </div>

                    <div className="pt-4">
                        <LiquidGlassButton
                            className="w-full justify-center py-4 text-[16px]"
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? 'Guardando...' : 'Comenzar a usar el CRM'}
                        </LiquidGlassButton>
                    </div>
                </form>
            </motion.div>
        </div>
    );
}

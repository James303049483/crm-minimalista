"use client";
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import KanbanBoard from '@/components/KanbanBoard';
import DashboardStats from '@/components/DashboardStats';
import LiquidGlassButton from '@/components/LiquidGlassButton';
import OnboardingModal from '@/components/OnboardingModal';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';

const modalSpring = { type: "spring" as const, damping: 30, stiffness: 200, mass: 0.5 };

const INITIAL_BOARD_DATA = {
  columns: {
    NUEVA: { id: 'NUEVA', title: 'Nueva', color: 'bg-blue-50/50', dot: 'bg-blue-500' },
    SEGUIMIENTO: { id: 'SEGUIMIENTO', title: 'Seguimiento', color: 'bg-orange-50/50', dot: 'bg-orange-400' },
    CERRADA: { id: 'CERRADA', title: 'Cerrada', color: 'bg-green-50/50', dot: 'bg-[#34C759]' },
    PERDIDA: { id: 'PERDIDA', title: 'Perdida', color: 'bg-red-50/50', dot: 'bg-[#FF3B30]' },
  },
  cards: {} as Record<string, any>,
  columnOrder: ['NUEVA', 'SEGUIMIENTO', 'CERRADA', 'PERDIDA'],
  cardState: { NUEVA: [], SEGUIMIENTO: [], CERRADA: [], PERDIDA: [] } as Record<string, string[]>
};

export default function Home() {
  const [hasEntered, setHasEntered] = useState(false);
  const [boardData, setBoardData] = useState(INITIAL_BOARD_DATA);

  const [servicesList, setServicesList] = useState<any[]>([]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [clientName, setClientName] = useState('');
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [editSelectedServiceIds, setEditSelectedServiceIds] = useState<string[]>([]);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showServicesModal, setShowServicesModal] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [isPaywallVisible, setIsPaywallVisible] = useState(false);
  const [isCheckoutLoading, setIsCheckoutLoading] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [userEmailForOnboarding, setUserEmailForOnboarding] = useState('');
  const supabase = createClient();
  const router = useRouter();

  // Handle direct entry from Quote page
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.search.includes('entered=true')) {
      setHasEntered(true);
      // Optional: Clean up the URL cosmetically
      window.history.replaceState({}, '', '/');
    }
  }, []);

  // Load Data
  useEffect(() => {
    async function loadData() {
      // Force empty state on every load so ghosts of previous users don't persist in Next.js Client Cache
      setBoardData(INITIAL_BOARD_DATA);
      setServicesList([]);

      // Get current user first
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserId(user.id);
        const { data: profile } = await supabase.from('profiles').select('subscription_status, company_name, email').eq('id', user.id).single();
        if (profile) {
          // Si no tiene nombre de empresa, mostramos el modal Onboarding
          if (!profile.company_name) {
            setUserEmailForOnboarding(profile.email || user.email || '');
            setShowOnboarding(true);
          }

          // Hard paywall: No active subscription means no access. No trials.
          if (profile.subscription_status !== 'active') {
            // setIsPaywallVisible(true); // Temporarily commented out for testing
          }
        } else {
          // Si no hay perfil en la base de datos (usuario viejo), debemos obligar el Modal
          setUserEmailForOnboarding(user.email || '');
          setShowOnboarding(true);
          // If profile table hasn't populated yet for this user, block by default
          // setIsPaywallVisible(true); // Temporarily commented out for testing
        }

        const { data: services } = await supabase.from('services').select('*').eq('user_id', user.id).order('created_at', { ascending: true });
        if (services) setServicesList(services);

        const { data: opps } = await supabase.from('opportunities').select('*, opportunity_services(service_id)').eq('user_id', user.id).order('created_at', { ascending: true });

        if (opps && services) {
          const newCards: Record<string, any> = {};
          const newCardState = { NUEVA: [], SEGUIMIENTO: [], CERRADA: [], PERDIDA: [] } as Record<string, string[]>;

          opps.forEach(opp => {
            const sIds = opp.opportunity_services.map((os: any) => os.service_id);
            newCards[opp.id] = {
              id: opp.id,
              client: opp.client,
              amount: Number(opp.amount) || 0,
              status: opp.status,
              serviceIds: sIds,
              services: services.filter(s => sIds.includes(s.id)).map(s => s.name).join(', ')
            };
            // Group by status
            if (newCardState[opp.status]) {
              newCardState[opp.status].push(opp.id);
            }
          });

          setBoardData(prev => ({ ...prev, cards: newCards, cardState: newCardState }));
        }
      } else {
        setUserId(null);
      }
    }
    loadData();
  }, []);

  const toggleService = (id: string, isEditing = false) => {
    if (isEditing) setEditSelectedServiceIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
    else setSelectedServiceIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const handleCreateOpportunity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName || selectedServiceIds.length === 0) return;
    const selectedServices = servicesList.filter(s => selectedServiceIds.includes(s.id));
    const amount = selectedServices.reduce((sum, s) => sum + Number(s.price), 0);

    // Insert into Supabase
    // RLS and trigger will automatically set user_id if we don't pass it, but we pass it explicitly just in case for insert
    const { data: opp, error } = await supabase.from('opportunities').insert({
      client: clientName,
      status: 'NUEVA',
      amount,
      user_id: userId
    }).select().single();

    if (opp) {
      // Insert links
      if (selectedServiceIds.length > 0) {
        const links = selectedServiceIds.map(sId => ({ opportunity_id: opp.id, service_id: sId }));
        await supabase.from('opportunity_services').insert(links);
      }

      const newCard = { id: opp.id, client: clientName, services: selectedServices.map(s => s.name).join(', '), amount, serviceIds: selectedServiceIds };
      setBoardData(prev => ({ ...prev, cards: { ...prev.cards, [opp.id]: newCard }, cardState: { ...prev.cardState, NUEVA: [opp.id, ...prev.cardState.NUEVA] } }));
    }
    setIsModalOpen(false); setClientName(''); setSelectedServiceIds([]);
  };

  const handleUpdateOpportunity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCardId || editSelectedServiceIds.length === 0) return;
    const selectedServices = servicesList.filter(s => editSelectedServiceIds.includes(s.id));
    const amount = selectedServices.reduce((sum, s) => sum + Number(s.price), 0);

    // Update in Supabase
    await supabase.from('opportunities').update({ amount }).eq('id', editingCardId);
    // Delete old links and insert new
    await supabase.from('opportunity_services').delete().eq('opportunity_id', editingCardId);
    const links = editSelectedServiceIds.map(sId => ({ opportunity_id: editingCardId, service_id: sId }));
    if (links.length > 0) await supabase.from('opportunity_services').insert(links);

    setBoardData(prev => ({
      ...prev, cards: { ...prev.cards, [editingCardId]: { ...prev.cards[editingCardId], services: selectedServices.map(s => s.name).join(', '), amount, serviceIds: editSelectedServiceIds } }
    }));
    setEditingCardId(null);
  };

  const handleCardMove = async (id: string, newStatus: string) => {
    await supabase.from('opportunities').update({ status: newStatus }).eq('id', id);
  };

  const handleSaveServices = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    for (const service of servicesList) {
      const isNew = String(service.id).startsWith('s-');
      if (isNew) {
        if (service.name.trim() !== '') {
          await supabase.from('services').insert({ name: service.name, price: Number(service.price) || 0, user_id: user.id });
        }
      } else {
        await supabase.from('services').update({ name: service.name, price: Number(service.price) || 0 }).eq('id', service.id);
      }
    }
    // Instead of reloading the page, fetch the updated list and close the modal
    const { data: services } = await supabase.from('services').select('*').eq('user_id', user.id).order('name');
    if (services) setServicesList(services);

    setShowServicesModal(false);
  };

  const handleDeleteService = async (id: string) => {
    if (!String(id).startsWith('s-')) {
      await supabase.from('services').delete().eq('id', id);
    }
    setServicesList(prev => prev.filter(s => s.id !== id));
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    window.location.href = '/login'; // Hard refresh instead of router.push to destroy React State tree
  };

  const handleAdminLogin = async () => {
    try {
      if (typeof window !== 'undefined' && window.PublicKeyCredential) {
        // Try to trigger a local biometric prompt by attempting to create a dummy passkey
        const challenge = new Uint8Array(32);
        crypto.getRandomValues(challenge);
        await navigator.credentials.create({
          publicKey: {
            challenge,
            rp: { name: "Lose Less CRM", id: window.location.hostname },
            user: {
              id: new Uint8Array(16),
              name: "santi@admin",
              displayName: "Santi"
            },
            pubKeyCredParams: [{ type: "public-key", alg: -7 }],
            authenticatorSelection: {
              authenticatorAttachment: "platform",
              userVerification: "required"
            },
            timeout: 60000
          }
        });
        // Biometrics passed
        setIsPaywallVisible(false);
        return;
      }
    } catch (e) {
      console.log('Biometric failed or cancelled, falling back to password');
    }

    // Fallback standard password prompt
    const pwd = prompt("Ingresa la contraseña maestra:");
    if (pwd === "admin123") {
      setIsPaywallVisible(false);
    } else if (pwd !== null) {
      alert("Contraseña incorrecta.");
    }
  };

  const handleCheckout = async (planType: 'mensual' | 'anual') => {
    setIsCheckoutLoading(true);
    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: planType })
      });

      const text = await response.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (e) {
        throw new Error(`Respuesta no válida del servidor: ${text}`);
      }

      if (response.ok && data.url) {
        window.location.href = data.url;
      } else {
        console.error('Error del servidor:', data);
        alert(`Error al generar el pago: ${data.error || 'Intenta de nuevo más tarde.'}`);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsCheckoutLoading(false);
    }
  };

  return (
    <>
      <AnimatePresence mode="wait">
        {!hasEntered ? (
          <motion.main key="welcome" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.95, filter: "blur(10px)" }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }} className="min-h-screen bg-[#F5F5F7] flex flex-col items-center justify-center font-sans selection:bg-[#007AFF] selection:text-white relative overflow-hidden">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#007AFF]/5 rounded-full blur-3xl pointer-events-none"></div>
            <div className="text-center max-w-md px-6 relative z-10">
              <motion.h1 initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }} className="text-[40px] md:text-[56px] font-bold text-[#1D1D1F] tracking-tight leading-tight mb-10">
                Te doy la bienvenida a <br /><span className="text-[#007AFF]">Lose less</span>
              </motion.h1>
              <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2, duration: 1 }}>
                <LiquidGlassButton onClick={() => setHasEntered(true)} className="px-12 py-4 rounded-full text-[18px]">Avanzar</LiquidGlassButton>
              </motion.div>
            </div>
          </motion.main>
        ) : (
          <motion.main key="dashboard" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }} className="min-h-screen bg-[#F5F5F7] p-6 md:p-8 pb-32 font-sans selection:bg-[#007AFF] selection:text-white relative flex flex-col">
            <button onClick={() => setHasEntered(false)} className="absolute top-6 left-8 text-[#86868B] hover:text-[#1D1D1F] transition-colors duration-500 text-[15px] font-medium flex items-center gap-1 z-50">← Volver al inicio</button>

            <AnimatePresence>
              {showOnboarding && (
                <OnboardingModal
                  userEmail={userEmailForOnboarding}
                  onSuccess={() => setShowOnboarding(false)}
                />
              )}
            </AnimatePresence>

            {isPaywallVisible ? (
              <div className="flex-1 flex flex-col items-center justify-center pt-10 pb-32 px-4 text-center">
                <motion.div initial={{ scale: 0.9, y: 20, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }} className="max-w-4xl w-full">
                  <h2 className="text-[44px] md:text-[56px] font-bold text-[#1D1D1F] tracking-tight leading-tight mb-4">Elige tu plan.</h2>
                  <p className="text-[20px] md:text-[22px] text-[#86868B] leading-relaxed mb-12 font-medium max-w-2xl mx-auto">Toda la información y flujos de tus clientes están a salvo aquí adentro. Reactiva tu acceso para seguir gestionando tu imperio.</p>

                  <div className="flex flex-col md:flex-row gap-6 justify-center items-stretch mb-10 text-left">
                    {/* Tarjeta Plan Mensual */}
                    <div className="flex-1 bg-white/80 backdrop-blur-2xl p-10 rounded-[32px] shadow-xl border border-white flex flex-col justify-between hover:shadow-2xl transition-shadow duration-500">
                      <div>
                        <h3 className="text-[24px] font-semibold text-[#1D1D1F] tracking-tight mb-2">Mensual</h3>
                        <p className="text-[#86868B] text-[16px] mb-8">Pago flexible, cancela cuando quieras.</p>
                        <div className="mb-8">
                          <span className="text-[48px] font-bold text-[#1D1D1F] tracking-tighter">$15.000</span>
                          <span className="text-[16px] text-[#86868B] font-medium ml-1">ARS / mes</span>
                        </div>
                      </div>
                      <LiquidGlassButton onClick={() => handleCheckout('mensual')} className="w-full justify-center !from-gray-100 !to-gray-50 !text-[#1D1D1F] ![text-shadow:none] hover:!from-gray-200 border border-gray-200 shadow-sm py-4">
                        Elegir Mensual
                      </LiquidGlassButton>
                    </div>

                    {/* Tarjeta Plan Anual (Destacada) */}
                    <div className="flex-1 bg-[#1D1D1F] p-10 rounded-[32px] shadow-2xl relative overflow-hidden flex flex-col justify-between transform md:-translate-y-4">
                      <div className="absolute top-0 right-0 bg-gradient-to-l from-[#007AFF] to-[#00A2FF] text-white text-[12px] font-bold px-4 py-1.5 rounded-bl-xl tracking-wider uppercase">Mejor valor</div>
                      <div>
                        <h3 className="text-[24px] font-semibold text-white tracking-tight mb-2">Anual</h3>
                        <p className="text-gray-400 text-[16px] mb-8">Ahorra 2 meses de suscripción al año.</p>
                        <div className="mb-8">
                          <span className="text-[48px] font-bold text-white tracking-tighter">$150.000</span>
                          <span className="text-[16px] text-gray-400 font-medium ml-1">ARS / año</span>
                        </div>
                      </div>
                      <LiquidGlassButton onClick={() => handleCheckout('anual')} className="w-full justify-center py-4 bg-[#007AFF]/80 border border-white/20">
                        {isCheckoutLoading ? 'Conectando...' : 'Elegir Anual'}
                      </LiquidGlassButton>
                    </div>
                  </div>
                  <div className="flex flex-col items-center gap-4 mt-8">
                    <button onClick={handleSignOut} className="text-[#86868B] hover:text-[#1D1D1F] transition-colors duration-300 font-medium text-[15px] underline underline-offset-4">
                      Cerrar sesión y salir por ahora
                    </button>
                    <button onClick={handleAdminLogin} className="text-gray-300/80 hover:text-gray-400 text-[12px] opacity-50 hover:opacity-100 transition-all tracking-wider uppercase font-semibold">
                      Soy Santi
                    </button>
                  </div>
                </motion.div>
              </div>
            ) : (
              <div className="max-w-[1600px] mx-auto mt-10 w-full">
                <header className="mb-6 flex flex-col md:flex-row md:justify-between md:items-end gap-6">
                  <div>
                    <h1 className="text-[40px] font-bold text-[#1D1D1F] tracking-tight leading-none">Resumen</h1>
                    <p className="text-[#86868B] mt-3 text-[17px]">Control de métricas y oportunidades activas.</p>
                  </div>
                  <div className="flex flex-wrap xl:flex-nowrap gap-3 md:gap-4">
                    <LiquidGlassButton onClick={handleSignOut} className="!px-4 md:!px-6 !from-red-500/10 !to-red-500/5 !text-white ![text-shadow:_0_0_2px_rgba(239,68,68,1),_0_0_4px_rgba(239,68,68,0.8)] hover:!from-red-500/20 !shadow-[inset_0_2px_3px_rgba(255,255,255,0.3),_inset_0_-3px_5px_rgba(0,0,0,0.1),_0_10px_25px_rgba(239,68,68,0.3)] hover:!shadow-[inset_0_2px_4px_rgba(255,255,255,0.6),_inset_0_-3px_5px_rgba(0,0,0,0.1),_0_20px_40px_rgba(239,68,68,0.4)] border border-red-100/50 whitespace-nowrap">Cerrar Sesión</LiquidGlassButton>
                    <LiquidGlassButton onClick={() => router.push('/calculator')} className="!px-4 md:!px-6 !from-blue-500/10 !to-blue-500/5 !text-[#007AFF] border border-blue-100/50 whitespace-nowrap">Calculadora</LiquidGlassButton>
                    <LiquidGlassButton onClick={() => setShowServicesModal(true)} className="!px-4 md:!px-6 !from-gray-500/50 !to-gray-500/30 whitespace-nowrap">Cargar servicios</LiquidGlassButton>
                    <LiquidGlassButton onClick={() => setIsModalOpen(true)} className="!px-4 md:!px-6 whitespace-nowrap">+ Nueva Oportunidad</LiquidGlassButton>
                  </div>
                </header>
                <DashboardStats boardData={boardData} />
                <KanbanBoard boardData={boardData} setBoardData={setBoardData} onEditCard={(id) => { setEditingCardId(id); setEditSelectedServiceIds(boardData.cards[id].serviceIds || []); }} onCardMove={handleCardMove} />
              </div>
            )}
          </motion.main>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsModalOpen(false)} className="absolute inset-0 bg-black/20 backdrop-blur-md" />
            <motion.div initial={{ opacity: 0, scale: 0.9, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} transition={modalSpring} className="bg-white/90 backdrop-blur-2xl w-full max-w-md rounded-[32px] p-8 shadow-2xl border border-white relative z-10">
              <div className="flex justify-between items-center mb-8"><h2 className="text-2xl font-bold text-[#1D1D1F] tracking-tight">Nueva Oportunidad</h2><button onClick={() => setIsModalOpen(false)} className="w-8 h-8 rounded-full bg-gray-100 text-[#86868B] hover:bg-gray-200">✕</button></div>
              <form className="space-y-6" onSubmit={handleCreateOpportunity}>
                <div><label className="block text-[13px] font-medium text-[#86868B] mb-2">Cliente</label><input type="text" required value={clientName} onChange={(e) => setClientName(e.target.value)} className="w-full bg-transparent border-b border-gray-200 focus:border-[#007AFF] text-[17px] text-[#1D1D1F] pb-2 outline-none" /></div>
                <div>
                  <label className="block text-[13px] font-medium text-[#86868B] mb-3 flex justify-between">Servicios <span className="text-[#007AFF]">{selectedServiceIds.length} seleccionados</span></label>
                  <div className="space-y-2 max-h-[250px] overflow-y-auto pr-2">
                    {servicesList.map(s => (
                      <label key={s.id} className="flex items-center gap-3 p-4 rounded-2xl border border-gray-100 hover:bg-gray-50/50 cursor-pointer"><input type="checkbox" checked={selectedServiceIds.includes(s.id)} onChange={() => toggleService(s.id)} className="w-5 h-5 accent-[#007AFF] rounded" /><span className="text-[#1D1D1F] text-[15px] flex-1">{s.name}</span><span className="text-[#86868B]">${s.price}</span></label>
                    ))}
                  </div>
                </div>
                <div className="pt-4 flex flex-col gap-2"><div className="flex justify-between items-center px-1 mb-2"><span className="text-[#86868B] text-[13px]">Total estimado</span><span className="text-[20px] font-bold text-[#1D1D1F]">${servicesList.filter(s => selectedServiceIds.includes(s.id)).reduce((a, c) => a + Number(c.price), 0).toLocaleString()}</span></div><LiquidGlassButton className="w-full justify-center">Crear Oportunidad</LiquidGlassButton></div>
              </form>
            </motion.div>
          </div>
        )}

        {editingCardId && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setEditingCardId(null)} className="absolute inset-0 bg-black/20 backdrop-blur-md" />
            <motion.div initial={{ opacity: 0, scale: 0.9, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} transition={modalSpring} className="bg-white/90 backdrop-blur-2xl w-full max-w-md rounded-[32px] p-8 shadow-2xl border border-white relative z-10">
              <div className="flex justify-between items-center mb-8"><h2 className="text-2xl font-bold text-[#1D1D1F] tracking-tight">Editar Tarjeta</h2><button onClick={() => setEditingCardId(null)} className="w-8 h-8 rounded-full bg-gray-100 text-[#86868B] hover:bg-gray-200">✕</button></div>
              <form className="space-y-6" onSubmit={handleUpdateOpportunity}>
                <div><label className="block text-[13px] font-medium text-[#86868B] mb-2">Cliente (Lectura)</label><input type="text" disabled value={boardData.cards[editingCardId].client} className="w-full bg-transparent border-b border-gray-100 text-[17px] text-[#86868B] pb-2 outline-none cursor-not-allowed opacity-70" /></div>
                <div>
                  <label className="block text-[13px] font-medium text-[#86868B] mb-3 flex justify-between">Cambiar servicios <span className="text-[#007AFF]">{editSelectedServiceIds.length} seleccionados</span></label>
                  <div className="space-y-2 max-h-[250px] overflow-y-auto pr-2">
                    {servicesList.map(s => (
                      <label key={s.id} className="flex items-center gap-3 p-4 rounded-2xl border border-gray-100 hover:bg-gray-50/50 cursor-pointer"><input type="checkbox" checked={editSelectedServiceIds.includes(s.id)} onChange={() => toggleService(s.id, true)} className="w-5 h-5 accent-[#007AFF] rounded" /><span className="text-[#1D1D1F] text-[15px] flex-1">{s.name}</span><span className="text-[#86868B]">${s.price}</span></label>
                    ))}
                  </div>
                </div>
                <div className="pt-4 flex flex-col gap-2"><div className="flex justify-between items-center px-1 mb-2"><span className="text-[#86868B] text-[13px]">Nuevo total</span><span className="text-[20px] font-bold text-[#1D1D1F]">${servicesList.filter(s => editSelectedServiceIds.includes(s.id)).reduce((a, c) => a + Number(c.price), 0).toLocaleString()}</span></div><LiquidGlassButton className="w-full justify-center">Guardar cambios</LiquidGlassButton></div>
              </form>
            </motion.div>
          </div>
        )}

        {showServicesModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowServicesModal(false)} className="absolute inset-0 bg-black/40 backdrop-blur-md" />
            <motion.div initial={{ opacity: 0, scale: 0.9, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} transition={modalSpring} className="bg-white/90 backdrop-blur-2xl w-full max-w-2xl rounded-[32px] p-8 shadow-2xl border border-white relative z-10 max-h-[90vh] flex flex-col">
              <div className="flex justify-between items-center mb-6"><h2 className="text-3xl font-bold text-[#1D1D1F]">Servicios</h2><button onClick={() => setShowServicesModal(false)} className="w-8 h-8 rounded-full bg-gray-100 text-[#86868B] hover:bg-gray-200">✕</button></div>
              <div className="flex-1 overflow-y-auto space-y-4 pr-2 mb-6">
                {servicesList.map((service) => (
                  <motion.div layout transition={modalSpring} key={service.id} className="flex flex-col sm:flex-row gap-3 bg-white p-4 rounded-2xl shadow-sm border border-gray-100 group">
                    <div className="flex-1"><label className="text-[11px] font-bold text-[#86868B] uppercase ml-1">Nombre</label><input type="text" value={service.name} onChange={(e) => setServicesList(prev => prev.map(s => s.id === service.id ? { ...s, name: e.target.value } : s))} className="w-full bg-transparent text-[17px] font-medium p-1 border-b border-transparent focus:border-[#007AFF] outline-none" /></div>
                    <div className="w-full sm:w-32"><label className="text-[11px] font-bold text-[#86868B] uppercase ml-1">Precio ($)</label><input type="number" value={service.price || ''} onChange={(e) => setServicesList(prev => prev.map(s => s.id === service.id ? { ...s, price: Number(e.target.value) } : s))} className="w-full bg-transparent text-[17px] font-medium p-1 border-b border-transparent focus:border-[#007AFF] outline-none" /></div>
                    <div className="flex items-end pb-1"><button onClick={() => handleDeleteService(service.id)} className="text-[#FF3B30] p-2 hover:bg-red-50 rounded-xl sm:opacity-0 group-hover:opacity-100 transition-opacity">Eliminar</button></div>
                  </motion.div>
                ))}
              </div>
              <div className="flex justify-between items-center pt-6 border-t border-gray-100">
                <button onClick={() => setServicesList(prev => [...prev, { id: `s-${Date.now()}`, name: '', price: 0 }])} className="text-[#007AFF] font-medium">+ Añadir servicio</button>
                <LiquidGlassButton onClick={handleSaveServices} className="px-8">Guardar y cerrar</LiquidGlassButton>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

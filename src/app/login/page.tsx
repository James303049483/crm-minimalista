import LoginForm from '@/components/LoginForm';

export default function LoginPage() {
    return (
        <main className="min-h-screen bg-[#F5F5F7] flex flex-col items-center justify-center font-sans selection:bg-[#007AFF] selection:text-white relative overflow-hidden px-4">
            {/* Background blur effects */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-[#007AFF]/5 rounded-full blur-3xl pointer-events-none"></div>

            <div className="text-center mb-8 relative z-10">
                <h1 className="text-[40px] md:text-[56px] font-bold text-[#1D1D1F] tracking-tight leading-tight">
                    Lose less <br /><span className="text-[#007AFF]">CRM</span>
                </h1>
                <p className="text-[#86868B] mt-3 text-[17px] font-medium">
                    Controla tus métricas de forma minimalista.
                </p>
            </div>

            <div className="w-full max-w-sm relative z-10">
                <LoginForm />
            </div>
        </main>
    );
}

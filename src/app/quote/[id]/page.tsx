import React from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/utils/supabase/server';

export default async function QuotePage(props: { params: Promise<{ id: string }> }) {
    const params = await props.params;
    const supabase = await createClient();

    const { data: opportunity, error } = await supabase
        .from('opportunities')
        .select('*')
        .eq('id', params.id)
        .single();

    if (error || !opportunity) {
        return notFound();
    }

    // Fetch the company info for the user who owns this opportunity
    const { data: profile } = await supabase
        .from('profiles')
        .select('company_name, company_email, email')
        .eq('id', opportunity.user_id)
        .single();

    const companyName = profile?.company_name || 'Agencia Minimalista';
    const companyEmail = profile?.company_email || profile?.email || '';

    // Fetching services (if there was a junction table fetch required, we'd do it here)
    // Since 'services' is stored as a comma-separated string based on your schema right now:
    const servicesArray = opportunity.services ? opportunity.services.split(',').map((s: string) => s.trim()) : ['Servicio general'];

    const invoiceNumber = `INV-${opportunity.id.split('-')[0].toUpperCase()}`;
    const currentDate = new Date().toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' });

    return (
        <div className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F] p-8 md:p-12 font-sans selection:bg-[#007AFF] selection:text-white flex flex-col items-center">

            {/* Top Banner - Print Actions */}
            <div className="w-full max-w-3xl flex justify-between items-center mb-8 print:hidden">
                <Link href="/?entered=true" className="text-sm font-medium text-[#86868B] hover:text-[#1D1D1F] transition-colors flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
                    </svg>
                    Volver al CRM
                </Link>
                <div className="flex gap-3 print:hidden">
                    <Link
                        href="/calculator"
                        className="bg-[#F5F5F7] text-[#1D1D1F] px-5 py-2 rounded-full text-sm font-medium hover:bg-gray-200 transition-colors flex items-center gap-2 border border-gray-200 shadow-sm"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 15.75V18m-7.5-6.75h.008v.008H8.25v-.008zm0 2.25h.008v.008H8.25v-.008zm0 2.25h.008v.008H8.25v-.008zm0 2.25h.008v.008H8.25v-.008zm2.25-6.75h.008v.008H10.5v-.008zm0 2.25h.008v.008H10.5v-.008zm0 2.25h.008v.008H10.5v-.008zm0 2.25h.008v.008H10.5v-.008zm2.25-6.75h.008v.008H12.75v-.008zm0 2.25h.008v.008H12.75v-.008zm0 2.25h.008v.008H12.75v-.008zm0 2.25h.008v.008H12.75v-.008zm2.25-6.75h.008v.008H15v-.008zm0 2.25h.008v.008H15v-.008zm0 2.25h.008v.008H15v-.008zm0 2.25h.008v.008H15v-.008z" />
                        </svg>
                        Calculadora
                    </Link>
                    <button
                        className="bg-[#007AFF] text-white px-5 py-2 rounded-full text-sm font-medium shadow-sm hover:scale-105 active:scale-95 transition-all flex items-center gap-2"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                        </svg>
                        Guardar PDF
                    </button>
                </div>
            </div>

            {/* Invoice Document */}
            <div id="invoice-document" className="bg-white w-full max-w-3xl rounded-[2rem] p-10 md:p-16 shadow-[0_8px_30px_rgb(0,0,0,0.04)] print:shadow-none print:p-0">

                {/* Header */}
                <div className="mb-20">
                    <div className="flex justify-between items-start mb-8">
                        <h1 className="text-4xl font-bold tracking-tight mb-2">Cotización</h1>
                        <p className="text-[#86868B] text-sm tracking-widest uppercase mt-2">{invoiceNumber}</p>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-black rounded-full shrink-0"></div> {/* Logo Placeholder */}
                        <div>
                            <h2 className="font-semibold text-lg">{companyName}</h2>
                            <p className="text-[#86868B] text-sm">{companyEmail}</p>
                        </div>
                    </div>
                </div>

                {/* Client & Date Info */}
                <div className="flex justify-between items-end border-b border-gray-100 pb-10 mb-10">
                    <div>
                        <p className="text-sm text-[#86868B] mb-1">Para:</p>
                        <h3 className="text-xl font-semibold">{opportunity.client}</h3>
                    </div>
                    <div className="text-right">
                        <p className="text-sm text-[#86868B] mb-1">Fecha de expedición:</p>
                        <p className="font-medium">{currentDate}</p>
                    </div>
                </div>

                {/* Services Table */}
                <div className="mb-10 min-h-[200px]">
                    <div className="grid grid-cols-12 gap-4 text-xs font-semibold text-[#86868B] uppercase tracking-wider mb-4 px-2">
                        <div className="col-span-8">Descripción del Servicio</div>
                        <div className="col-span-4 text-right">Importe</div>
                    </div>

                    {servicesArray.map((service: string, index: number) => (
                        <div key={index} className="grid grid-cols-12 gap-4 items-center py-4 px-2 border-b border-gray-50 group hover:bg-gray-50/50 transition-colors rounded-lg">
                            <div className="col-span-8 font-medium text-[15px]">{service}</div>
                            <div className="col-span-4 text-right text-[15px] text-[#86868B]">
                                {/* For minimalism, we divide the total evenly across services if there's more than one, or just show total if 1 */}
                                {servicesArray.length === 1
                                    ? `$${opportunity.amount.toLocaleString()}`
                                    : `$${(opportunity.amount / servicesArray.length).toLocaleString()}`}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Totals */}
                <div className="flex justify-end pt-6">
                    <div className="w-1/2 max-w-[300px]">
                        <div className="flex justify-between py-2 text-[15px]">
                            <span className="text-[#86868B]">Subtotal</span>
                            <span>${opportunity.amount.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between py-4 text-2xl font-bold mt-2 border-t border-gray-100">
                            <span>Total</span>
                            <span>${opportunity.amount.toLocaleString()}</span>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="mt-32 text-center text-xs text-[#86868B]">
                    <p>Gracias por confiar en nosotros.</p>
                    <p className="mt-1">Los montos expresados están en la moneda acordada. Validez de 15 días.</p>
                </div>

            </div>

            {/* Script to handle native print synchronously without Android Webview block or iOS WebKit crashes */}
            <script dangerouslySetInnerHTML={{
                __html: `
        document.querySelector('button').addEventListener('click', () => {
             // Solicitud de impresión 100% sincrónica para evitar bloqueos de seguridad en Xiaomi/Android
             window.print();
        });
      `}} />
        </div>
    );
}

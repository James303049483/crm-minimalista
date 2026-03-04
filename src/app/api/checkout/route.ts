import { NextResponse } from 'next/server';
import { MercadoPagoConfig, PreApproval } from 'mercadopago';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

const client = new MercadoPagoConfig({ accessToken: process.env.MP_ACCESS_TOKEN! });
const preapproval = new PreApproval(client);

export async function POST(req: Request) {
    try {
        const cookieStore = await cookies();
        const supabase = createServerClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            {
                cookies: {
                    getAll() {
                        return cookieStore.getAll();
                    },
                    setAll(cookiesToSet) {
                        cookiesToSet.forEach(({ name, value, options }) =>
                            cookieStore.set(name, value, options)
                        );
                    },
                },
            }
        );

        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return new NextResponse('No autorizado', { status: 401 });
        }

        const bodyData = await req.json();
        const plan = bodyData.plan || 'mensual';

        // Set tentative prices: $15,000 monthly, $150,000 annual
        let autoRecurringStr: any = {
            frequency: 1,
            frequency_type: 'months',
            transaction_amount: 15000,
            currency_id: 'ARS',
        };

        if (plan === 'anual') {
            autoRecurringStr = {
                frequency: 12,
                frequency_type: 'months',
                transaction_amount: 150000, // 2 months off
                currency_id: 'ARS',
            };
        }

        // Define the subscription logic
        const body: any = {
            back_url: 'https://loseless.vercel.app/', // MP strict validation requires a public HTTPS URL
            reason: `Suscripción ${plan === 'anual' ? 'Anual' : 'Mensual'} Lose Less`,
            auto_recurring: autoRecurringStr,
            payer_email: 'test_user_1092660594921894421@testuser.com', // Official MP Test User for MLA
            external_reference: user.id, // Linking our internal Supabase User ID with MP
            status: 'pending',
        };
        const response = await preapproval.create({ body });
        // init_point is the URL to redirect the user to finish the payment flow
        return NextResponse.json({ url: response.init_point });

    } catch (error: any) {
        console.error('Error creando la suscripción de Mercado Pago:', error);
        return NextResponse.json({ error: error.message || 'Error interno del servidor', details: error }, { status: 500 });
    }
}

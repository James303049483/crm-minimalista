import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Initialize inside POST handler to avoid Next.js build-time static evaluation errors.

export async function POST(req: Request) {
    try {
        const body = await req.json();
        console.log("MP Webhook recibido:", body);

        // Filter relevant notifications
        if (body.type === 'subscription_preapproval' && body.action === 'created') {
            const { data } = body;

            // We must fetch the full preapproval object from MP to verify and get the external_reference securely.
            const response = await fetch(`https://api.mercadopago.com/preapproval/${data.id}`, {
                headers: {
                    Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}`
                }
            });

            if (response.ok) {
                const preapproval = await response.json();
                const userId = preapproval.external_reference; // Our Supabase user.id!
                const status = preapproval.status;

                if (userId && status === 'authorized') {
                    const supabaseAdmin = createClient(
                        process.env.NEXT_PUBLIC_SUPABASE_URL!,
                        process.env.SUPABASE_SERVICE_ROLE_KEY!
                    );
                    await supabaseAdmin
                        .from('profiles')
                        .update({ subscription_status: 'active' })
                        .eq('id', userId);
                    console.log(`✅ User ${userId} payment confirmed. Profile updated.`);
                }
            }
        }

        return new NextResponse('OK', { status: 200 });
    } catch (error) {
        console.error('Error procesando webhook de MP:', error);
        return new NextResponse('Error webhook', { status: 500 });
    }
}

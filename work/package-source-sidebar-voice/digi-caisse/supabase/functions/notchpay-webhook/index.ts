import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { verifyPayment } from '../_shared/notchpay.ts';

// The webhook body is only a notification. We fetch the canonical transaction
// from NotchPay before touching subscription state.
Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  try {
    const event = await req.json();
    if (event?.event !== 'payment.complete') return new Response('ok', { status: 200 });
    const reference = event?.data?.reference;
    if (typeof reference !== 'string') return new Response('Missing reference', { status: 400 });
    const url = Deno.env.get('SUPABASE_URL')!, service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const admin = createClient(url, service);
    const { data: payment } = await admin.from('subscription_payments').select('reference,provider_reference,status,user_id').eq('provider_reference', reference).single();
    if (!payment) return new Response('ok', { status: 200 });
    const provider = await verifyPayment(payment.provider_reference!);
    if (provider?.status !== 'complete' || Number(provider?.amount) !== 25000 || provider?.currency !== 'XAF') return new Response('ok', { status: 200 });
    if (payment.status === 'ACTIVE') return new Response('ok', { status: 200 });
    const now = new Date().toISOString();
    await admin.from('subscription_payments').update({ provider_status: 'complete', last_verified_at: now }).eq('reference', payment.reference).eq('status', 'PENDING');
    const { error } = await admin.rpc('activate_verified_subscription', { p_user_id: payment.user_id, p_reference: payment.reference, p_verified_at: now });
    if (error) throw error;
    return new Response('ok', { status: 200 });
  } catch { return new Response('Verification unavailable', { status: 500 }); }
});

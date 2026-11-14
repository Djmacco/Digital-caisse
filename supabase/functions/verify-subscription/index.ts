import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { verifyPayment } from '../_shared/notchpay.ts';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Content-Type': 'application/json' };
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const auth = req.headers.get('Authorization');
    if (!auth) return new Response(JSON.stringify({ error: 'Authentication required' }), { status: 401, headers: cors });
    const url = Deno.env.get('SUPABASE_URL')!, anon = Deno.env.get('SUPABASE_ANON_KEY')!, service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const caller = createClient(url, anon, { global: { headers: { Authorization: auth } } });
    const { data: { user } } = await caller.auth.getUser(); if (!user) return new Response(JSON.stringify({ error: 'Invalid session' }), { status: 401, headers: cors });
    const { reference } = await req.json(); if (typeof reference !== 'string' || !/^DC-[\w-]{20,}$/.test(reference)) return new Response(JSON.stringify({ error: 'Invalid reference' }), { status: 400, headers: cors });
    const admin = createClient(url, service);
    const { data: payment, error } = await admin.from('subscription_payments').select('*').eq('reference', reference).eq('user_id', user.id).single();
    if (error || !payment) return new Response(JSON.stringify({ error: 'Payment reference not found' }), { status: 404, headers: cors });
    // Idempotent: never grant another year when a verified reference is replayed.
    if (payment.status === 'ACTIVE') return new Response(JSON.stringify({ status: 'ACTIVE', starts_at: payment.starts_at, expires_at: payment.expires_at, reference, last_verified_at: payment.last_verified_at }), { headers: cors });
    if (!payment.provider_reference) return new Response(JSON.stringify({ status: 'PENDING', reference }), { headers: cors });
    const provider = await verifyPayment(payment.provider_reference);
    const verified = provider?.status === 'complete' && Number(provider?.amount) === 25000 && provider?.currency === 'XAF' && (provider?.merchant_reference === reference || provider?.trxref === reference);
    const now = new Date().toISOString();
    if (!verified) {
      await admin.from('subscription_payments').update({ provider_status: String(provider?.status ?? 'unknown'), last_verified_at: now }).eq('reference', reference);
      return new Response(JSON.stringify({ status: 'PENDING', last_verified_at: now }), { headers: cors });
    }
    const { error: statusError } = await admin.from('subscription_payments').update({ provider_status: 'complete', last_verified_at: now }).eq('reference', reference).eq('status', 'PENDING');
    if (statusError) throw statusError;
    const { data: activated, error: activateError } = await admin.rpc('activate_verified_subscription', { p_user_id: user.id, p_reference: reference, p_verified_at: now });
    if (activateError) throw activateError;
    return new Response(JSON.stringify({ status: activated.status, starts_at: activated.start_date, expires_at: activated.expires_at, last_verified_at: now, reference }), { headers: cors });
  } catch (e) { return new Response(JSON.stringify({ error: e instanceof Error ? e.message : 'Verification failed' }), { status: 500, headers: cors }); }
});

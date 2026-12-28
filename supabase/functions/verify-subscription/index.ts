import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { activateVerifiedPayment, getFapshiPayment } from '../_shared/fapshi.ts';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Content-Type': 'application/json' };
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const auth = req.headers.get('Authorization');
    if (!auth) return new Response(JSON.stringify({ error: 'Authentication required' }), { status: 401, headers: cors });
    const url = Deno.env.get('SUPABASE_URL')!, anon = Deno.env.get('SUPABASE_ANON_KEY')!, service = Deno.env.get('SERVICE_ROLE_KEY') || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!service) throw new Error('SERVICE_ROLE_KEY is not configured for Supabase Edge Functions.');
    const caller = createClient(url, anon, { global: { headers: { Authorization: auth } } });
    const { data: { user } } = await caller.auth.getUser();
    if (!user) return new Response(JSON.stringify({ error: 'Invalid session' }), { status: 401, headers: cors });
    const { reference } = await req.json();
    if (typeof reference !== 'string' || !/^DC-[\w-]{20,}$/.test(reference)) return new Response(JSON.stringify({ error: 'Invalid reference' }), { status: 400, headers: cors });
    const admin = createClient(url, service);
    const { data: payment, error } = await admin.from('subscription_payments').select('*').eq('reference', reference).eq('user_id', user.id).single();
    if (error || !payment) return new Response(JSON.stringify({ error: 'Payment reference not found' }), { status: 404, headers: cors });
    if (payment.status === 'ACTIVE') return new Response(JSON.stringify({ status: 'ACTIVE', starts_at: payment.starts_at, expires_at: payment.expires_at, reference, last_verified_at: payment.last_verified_at }), { headers: cors });
    if (!payment.provider_reference) return new Response(JSON.stringify({ status: 'PENDING', reference }), { headers: cors });
    const lastCheck = payment.last_verified_at ? Date.now() - new Date(payment.last_verified_at).getTime() : Infinity;
    if (lastCheck < 12000) return new Response(JSON.stringify({ status: 'PENDING', reference, retry_after_seconds: Math.ceil((12000 - lastCheck) / 1000) }), { headers: cors });
    const transaction = await getFapshiPayment(payment.provider_reference);
    const result = await activateVerifiedPayment(admin, payment, transaction);
    if (!result.active) return new Response(JSON.stringify({ status: transaction?.status === 'FAILED' || transaction?.status === 'EXPIRED' ? transaction.status : 'PENDING', reference, last_verified_at: result.now }), { headers: cors });
    const sub: any = result.subscription;
    return new Response(JSON.stringify({ status: sub.status, starts_at: sub.start_date, expires_at: sub.expires_at, reference, last_verified_at: result.now }), { headers: cors });
  } catch (e) { return new Response(JSON.stringify({ error: e instanceof Error ? e.message : 'Verification failed' }), { status: 500, headers: cors }); }
});

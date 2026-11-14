import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const API = (Deno.env.get('NOTCHPAY_API_URL') ?? 'https://api.notchpay.co').replace(/\/$/, '');

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Content-Type': 'application/json' };
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const auth = req.headers.get('Authorization');
    if (!auth) return new Response(JSON.stringify({ error: 'Authentication required' }), { status: 401, headers: cors });
    const url = Deno.env.get('SUPABASE_URL')!, anon = Deno.env.get('SUPABASE_ANON_KEY')!, service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, key = Deno.env.get('NOTCHPAY_API_KEY');
    if (!key) return new Response(JSON.stringify({ error: 'Payment provider is not configured' }), { status: 503, headers: cors });
    const caller = createClient(url, anon, { global: { headers: { Authorization: auth } } });
    const { data: { user }, error: authError } = await caller.auth.getUser();
    if (authError || !user) return new Response(JSON.stringify({ error: 'Invalid session' }), { status: 401, headers: cors });
    const { phone, network } = await req.json();
    const normalizedPhone = typeof phone === 'string' ? phone.replace(/[^0-9+]/g, '') : '';
    if (!/^\+?\d{8,15}$/.test(normalizedPhone) || !['mtn', 'orange'].includes(network)) {
      return new Response(JSON.stringify({ error: 'Enter a valid Mobile Money number and operator.' }), { status: 400, headers: cors });
    }
    const admin = createClient(url, service);
    const reference = `DC-${crypto.randomUUID()}`;
    const { error: insertError } = await admin.from('subscription_payments').insert({ reference, user_id: user.id, amount: 25000, currency: 'XAF', status: 'PENDING' });
    if (insertError) throw insertError;
    const result = await fetch(`${API}/payments`, { method: 'POST', headers: { Authorization: key, 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ amount: 25000, currency: 'XAF', reference, description: 'Abonnement annuel Digi-Caisse', customer: { email: user.email, phone: normalizedPhone } }) });
    const body = await result.json();
    const providerReference = body.transaction?.reference;
    if (!result.ok || typeof providerReference !== 'string') throw new Error(body.message || `NotchPay initialization failed (${result.status})`);
    const { error: referenceError } = await admin.from('subscription_payments').update({ provider_reference: providerReference }).eq('reference', reference).eq('status', 'PENDING');
    if (referenceError) throw referenceError;
    const charge = await fetch(`${API}/payments/${encodeURIComponent(providerReference)}`, { method: 'POST', headers: { Authorization: key, 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ channel: network === 'mtn' ? 'cm.mtn' : 'cm.orange', phone: normalizedPhone }) });
    const chargeBody = await charge.json();
    if (!charge.ok) throw new Error(chargeBody.message || `Mobile Money request failed (${charge.status})`);
    return new Response(JSON.stringify({ reference, status: 'PENDING' }), { headers: cors });
  } catch (e) { return new Response(JSON.stringify({ error: e instanceof Error ? e.message : 'Payment initialization failed' }), { status: 500, headers: cors }); }
});

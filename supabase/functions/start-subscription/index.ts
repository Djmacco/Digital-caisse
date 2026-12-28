import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { findFapshiTransaction, requestFapshi } from '../_shared/fapshi.ts';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Content-Type': 'application/json' };
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const auth = req.headers.get('Authorization');
    if (!auth) return new Response(JSON.stringify({ error: 'Authentication required' }), { status: 401, headers: cors });
    const url = Deno.env.get('SUPABASE_URL')!, anon = Deno.env.get('SUPABASE_ANON_KEY')!, service = Deno.env.get('SERVICE_ROLE_KEY') || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!service) throw new Error('SERVICE_ROLE_KEY is not configured for Supabase Edge Functions.');
    const caller = createClient(url, anon, { global: { headers: { Authorization: auth } } });
    const { data: { user }, error: authError } = await caller.auth.getUser();
    if (authError || !user) return new Response(JSON.stringify({ error: 'Invalid session' }), { status: 401, headers: cors });
    const { phone, network } = await req.json();
    const normalizedPhone = typeof phone === 'string' ? phone.replace(/[^0-9]/g, '').replace(/^237/, '') : '';
    if (!/^6\d{8}$/.test(normalizedPhone) || !['mtn', 'orange'].includes(network)) {
      return new Response(JSON.stringify({ error: 'Saisissez un numéro Mobile Money camerounais valide.' }), { status: 400, headers: cors });
    }
    const admin = createClient(url, service);
    const reference = `DC-${crypto.randomUUID()}`;
    const { error: insertError } = await admin.from('subscription_payments').insert({ reference, user_id: user.id, amount: 25000, currency: 'XAF', status: 'PENDING' });
    if (insertError) throw insertError;
    try {
      let result: any;
      try {
        result = await requestFapshi('/direct-pay', { method: 'POST', body: JSON.stringify({ amount: 25000, phone: normalizedPhone, medium: network === 'mtn' ? 'mobile money' : 'orange money', email: user.email, userId: user.id, externalId: reference, message: 'Abonnement annuel Digi-Caisse' }) });
      } catch (initializationError) {
        // Fapshi has no idempotency key. Recover a payment created before a
        // network timeout instead of sending a second charge prompt.
        const recovered = await findFapshiTransaction(user.id, reference).catch(() => null);
        if (!recovered?.transId) throw initializationError;
        result = recovered;
      }
      if (typeof result?.transId !== 'string' || !result.transId) throw new Error(result?.message || 'Fapshi n’a pas retourné d’identifiant de transaction.');
      const { error: updateError } = await admin.from('subscription_payments').update({ provider_reference: result.transId, provider_status: 'created' }).eq('reference', reference).eq('status', 'PENDING');
      if (updateError) throw updateError;
      return new Response(JSON.stringify({ reference, status: 'PENDING' }), { headers: cors });
    } catch (error) {
      await admin.from('subscription_payments').update({ status: 'FAILED', provider_status: 'failed' }).eq('reference', reference).eq('status', 'PENDING');
      throw error;
    }
  } catch (e) { return new Response(JSON.stringify({ error: e instanceof Error ? e.message : 'Payment initialization failed' }), { status: 500, headers: cors }); }
});

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { activateVerifiedPayment, getFapshiPayment } from '../_shared/fapshi.ts';

function constantTimeEqual(a: string, b: string) {
  const encoder = new TextEncoder(); const left = encoder.encode(a); const right = encoder.encode(b);
  let diff = left.length ^ right.length; const size = Math.max(left.length, right.length);
  for (let i = 0; i < size; i++) diff |= (left[i] || 0) ^ (right[i] || 0);
  return diff === 0;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const expected = Deno.env.get('FAPSHI_WEBHOOK_SECRET');
  if (!expected) return new Response('Webhook secret is not configured', { status: 503 });
  const supplied = req.headers.get('x-wh-secret') || '';
  if (!constantTimeEqual(supplied, expected)) return new Response('Unauthorized', { status: 401 });
  try {
    const event = await req.json();
    const transId = event?.transId;
    if (typeof transId !== 'string' || !transId) return new Response('Missing transaction ID', { status: 400 });
    const url = Deno.env.get('SUPABASE_URL')!, service = Deno.env.get('SERVICE_ROLE_KEY') || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!service) throw new Error('SERVICE_ROLE_KEY is not configured for Supabase Edge Functions.');
    const admin = createClient(url, service);
    const { data: payment } = await admin.from('subscription_payments').select('*').eq('provider_reference', transId).maybeSingle();
    if (!payment || payment.status === 'ACTIVE') return new Response('ok', { status: 200 });
    const transaction = await getFapshiPayment(transId);
    await activateVerifiedPayment(admin, payment, transaction);
    return new Response('ok', { status: 200 });
  } catch { return new Response('Verification unavailable', { status: 500 }); }
});

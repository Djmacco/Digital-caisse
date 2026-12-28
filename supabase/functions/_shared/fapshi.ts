const base = (Deno.env.get('FAPSHI_API_URL') || 'https://live.fapshi.com').replace(/\/$/, '');

function credentials() {
  const apiuser = Deno.env.get('FAPSHI_API_USER');
  const apikey = Deno.env.get('FAPSHI_API_KEY');
  if (!apiuser || !apikey) throw new Error('FAPSHI_API_USER and FAPSHI_API_KEY must be configured as Edge Function secrets.');
  return { apiuser, apikey };
}

export async function requestFapshi(path: string, init: RequestInit = {}) {
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers: { ...credentials(), 'Content-Type': 'application/json' },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof body?.message === 'string' ? body.message : `Fapshi request failed (${response.status}).`);
  return body;
}

export async function getFapshiPayment(transId: string) {
  return requestFapshi(`/payment-status/${encodeURIComponent(transId)}`, { method: 'GET' });
}

export async function findFapshiTransaction(userId: string, externalId: string) {
  const transactions = await requestFapshi(`/transaction/${encodeURIComponent(userId)}`, { method: 'GET' });
  return Array.isArray(transactions) ? transactions.find((item: any) => item?.externalId === externalId) ?? null : null;
}

export async function activateVerifiedPayment(admin: any, payment: any, transaction: any) {
  const valid = transaction?.status === 'SUCCESSFUL'
    && Number(transaction?.amount) === 25000
    && transaction?.transType === 'Collection'
    && transaction?.transId === payment.provider_reference
    && transaction?.externalId === payment.reference
    && transaction?.userId === payment.user_id
    && ['mobile money', 'orange money'].includes(transaction?.medium);
  const now = new Date().toISOString();
  if (!valid) {
    const providerStatus = String(transaction?.status || 'UNKNOWN').toUpperCase();
    const terminalStatus = providerStatus === 'FAILED' || providerStatus === 'EXPIRED' ? providerStatus : 'PENDING';
    await admin.from('subscription_payments').update({ status: terminalStatus, provider_status: providerStatus.toLowerCase(), last_verified_at: now }).eq('reference', payment.reference).eq('status', 'PENDING');
    return { active: false, now };
  }
  const { error: paymentError } = await admin.from('subscription_payments').update({ provider_status: 'complete', last_verified_at: now }).eq('reference', payment.reference).eq('status', 'PENDING');
  if (paymentError) throw paymentError;
  const { data, error } = await admin.rpc('activate_verified_subscription', { p_user_id: payment.user_id, p_reference: payment.reference, p_verified_at: now });
  if (error) throw error;
  return { active: true, now, subscription: data };
}

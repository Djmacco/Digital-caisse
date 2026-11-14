const configuredApi = Deno.env.get('NOTCHPAY_API_URL') ?? 'https://api.notchpay.co';
export const API = configuredApi.replace(/\/$/, '');
export async function verifyPayment(reference: string) {
  const key = Deno.env.get('NOTCHPAY_API_KEY');
  if (!key) throw new Error('NOTCHPAY_API_KEY is not configured');
  const response = await fetch(`${API}/payments/${encodeURIComponent(reference)}`, {
    headers: { Authorization: key, Accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`NotchPay verification failed (${response.status})`);
  const body = await response.json();
  return body.payment ?? body.transaction ?? null;
}

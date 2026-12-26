// Supabase Edge Function: paddle-webhook
// Save as supabase/functions/paddle-webhook/index.ts and deploy with JWT verification OFF (it checks Paddle's signature).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const PADDLE_API = Deno.env.get('PADDLE_ENV') === 'production'
  ? 'https://api.paddle.com'
  : 'https://sandbox-api.paddle.com';
const MAX_AGE_SECONDS = 300;

function reply(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

async function validSignature(rawBody: string, header: string, secret: string): Promise<boolean> {
  const parts = header.split(';').map((p) => p.trim());
  const ts = parts.find((p) => p.startsWith('ts='))?.slice(3) ?? '';
  const signatures = parts.filter((p) => p.startsWith('h1=')).map((p) => p.slice(3));
  if (!/^\d+$/.test(ts) || Math.abs(Date.now() / 1000 - Number(ts)) > MAX_AGE_SECONDS) return false;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  for (const sig of signatures) {
    if (!/^[0-9a-f]{64}$/i.test(sig)) continue;
    const bytes = new Uint8Array(sig.match(/../g)!.map((h) => parseInt(h, 16)));
    if (await crypto.subtle.verify('HMAC', key, bytes, enc.encode(`${ts}:${rawBody}`))) return true;
  }
  return false;
}

async function paddle(method: string, path: string, body?: unknown) {
  const res = await fetch(`${PADDLE_API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${Deno.env.get('PADDLE_API_KEY')}`, 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const payload = await res.json().catch(() => ({}));
  return { ok: res.ok, data: payload.data, error: payload.error };
}

// Solo runs to the end of the period already paid for, then stops
async function cancelSolo(sub: { id: string; status: string }) {
  const effective_from = sub.status === 'active' ? 'next_billing_period' : 'immediately';
  const res = await paddle('POST', `/subscriptions/${sub.id}/cancel`, { effective_from });
  if (res.ok) return;
  const current = await paddle('GET', `/subscriptions/${sub.id}`);
  const done = current.data?.status === 'canceled' || current.data?.scheduled_change?.action === 'cancel';
  if (!done) throw new Error(`Could not cancel ${sub.id}: ${JSON.stringify(res.error)}`);
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return reply({ ok: false }, 405);
  try {
    const secret = Deno.env.get('PADDLE_WEBHOOK_SECRET');
    if (!secret) return reply({ ok: false, error: 'Missing PADDLE_WEBHOOK_SECRET' }, 500);
    const rawBody = await req.text();
    if (!(await validSignature(rawBody, req.headers.get('paddle-signature') ?? '', secret))) {
      return reply({ ok: false, error: 'Invalid signature' }, 401);
    }
    const event = JSON.parse(rawBody);
    if (!String(event.event_type).startsWith('subscription.')) return reply({ ok: true, ignored: true });

    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await admin.rpc('apply_paddle_subscription', { p_event: event });
    if (error) throw error;
    if (!data.user_id) console.error(`No Vesper user for Paddle subscription ${event.data?.id}`);
    if (data.intro_repeat) console.warn(`Repeat Team intro: user ${data.user_id}, subscription ${event.data?.id}`);
    for (const sub of data.cancel) await cancelSolo(sub);
    return reply({ ok: true });
  } catch (err) {
    // A non-2xx reply makes Paddle retry
    console.error(err instanceof Error ? err.message : JSON.stringify(err));
    return reply({ ok: false }, 500);
  }
});

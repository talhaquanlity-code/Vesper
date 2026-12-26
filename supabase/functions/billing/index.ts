// Supabase Edge Function: billing
// Save as supabase/functions/billing/index.ts and deploy with JWT verification OFF (it checks the user itself).
// Actions: { action: 'checkout', plan: 'solo'|'team', interval: 'month'|'year' } and { action: 'portal' }
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const PADDLE_ENV = Deno.env.get('PADDLE_ENV') === 'production' ? 'production' : 'sandbox';
const PADDLE_API = PADDLE_ENV === 'production' ? 'https://api.paddle.com' : 'https://sandbox-api.paddle.com';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

async function paddle(method: string, path: string, body?: unknown) {
  const res = await fetch(`${PADDLE_API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${Deno.env.get('PADDLE_API_KEY')}`,
      'Content-Type': 'application/json',
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const payload = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data: payload.data, error: payload.error };
}

async function findOrCreateCustomer(email: string): Promise<string> {
  const created = await paddle('POST', '/customers', { email });
  if (created.ok) return created.data.id;
  if (created.error?.code === 'customer_already_exists') {
    const found = await paddle('GET', `/customers?email=${encodeURIComponent(email)}&status=active,archived`);
    if (found.ok && found.data?.[0]?.id) return found.data[0].id;
  }
  throw new Error(`Paddle customer failed: ${JSON.stringify(created.error)}`);
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS });
  if (req.method !== 'POST') return json({ ok: false, code: 'METHOD_NOT_ALLOWED' }, 405);
  try {
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
    const { data: auth } = token ? await admin.auth.getUser(token) : { data: null };
    const user = auth?.user;
    if (!user?.email) return json({ ok: false, code: 'UNAUTHORIZED' }, 401);

    const body = await req.json().catch(() => ({}));

    if (body.action === 'portal') {
      const { data: account, error } = await admin
        .from('billing_accounts').select('paddle_customer_id').eq('user_id', user.id).maybeSingle();
      if (error) throw error;
      if (!account?.paddle_customer_id) return json({ ok: false, code: 'NO_PADDLE_CUSTOMER' }, 404);
      const session = await paddle('POST', `/customers/${account.paddle_customer_id}/portal-sessions`, {});
      if (!session.ok) throw new Error(`Paddle portal failed: ${JSON.stringify(session.error)}`);
      return json({ ok: true, url: session.data.urls.general.overview });
    }

    if (body.action !== 'checkout' || !['solo', 'team'].includes(body.plan) || !['month', 'year'].includes(body.interval)) {
      return json({ ok: false, code: 'BAD_REQUEST' }, 400);
    }

    const { data: ctx, error: ctxError } = await admin.rpc('checkout_context', {
      p_user: user.id, p_environment: PADDLE_ENV, p_plan: body.plan, p_interval: body.interval,
    });
    if (ctxError) throw ctxError;
    if (ctx.error) return json({ ok: false, code: ctx.error }, 409);

    let customerId = ctx.customer_id as string | null;
    if (!customerId) {
      customerId = await findOrCreateCustomer(user.email);
      const { error } = await admin
        .from('billing_accounts').update({ paddle_customer_id: customerId }).eq('user_id', user.id);
      if (error) throw error;
    }

    const txn = await paddle('POST', '/transactions', {
      items: [{ price_id: ctx.price_id, quantity: 1 }],
      customer_id: customerId,
      custom_data: { user_id: user.id },
    });
    if (!txn.ok) throw new Error(`Paddle transaction failed: ${JSON.stringify(txn.error)}`);
    return json({ ok: true, transactionId: txn.data.id, isIntro: ctx.is_intro });
  } catch (err) {
    console.error(err instanceof Error ? err.message : JSON.stringify(err));
    return json({ ok: false, code: 'BILLING_ERROR' }, 500);
  }
});

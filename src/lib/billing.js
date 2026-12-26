// Save as src/lib/billing.js.  Install first: npm install @paddle/paddle-js
// Vercel + .env.local need: VITE_PADDLE_ENV=sandbox and VITE_PADDLE_CLIENT_TOKEN (client-side token, safe in the browser)
import { initializePaddle } from '@paddle/paddle-js';

let paddlePromise;
let onCompleted = () => {};

function getPaddle() {
  paddlePromise ??= initializePaddle({
    environment: import.meta.env.VITE_PADDLE_ENV === 'production' ? 'production' : 'sandbox',
    token: import.meta.env.VITE_PADDLE_CLIENT_TOKEN,
    eventCallback: (event) => {
      if (event.name === 'checkout.completed') onCompleted();
    },
  });
  return paddlePromise;
}

async function callBilling(supabase, body) {
  const { data, error } = await supabase.functions.invoke('billing', { body });
  if (!error) return data;
  const details = await error.context?.json?.().catch(() => null);
  throw new Error(details?.code ?? 'BILLING_ERROR');
}

export async function getBilling(supabase) {
  const { data, error } = await supabase.rpc('my_billing');
  if (error) throw error;
  return data;
}

// plan: 'solo' | 'team', interval: 'month' | 'year'. onActive(billing | null) runs after payment:
// null means payment went through but the plan has not updated yet, so ask the user to refresh shortly.
export async function startCheckout(supabase, { plan, interval, onActive }) {
  const { transactionId } = await callBilling(supabase, { action: 'checkout', plan, interval });
  const paddle = await getPaddle();
  if (!paddle) throw new Error('PADDLE_NOT_LOADED');
  onCompleted = async () => {
    for (let i = 0; i < 15; i += 1) {
      const billing = await getBilling(supabase).catch(() => null);
      if (billing?.plan === plan) return onActive?.(billing);
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
    return onActive?.(null);
  };
  paddle.Checkout.open({ transactionId });
}

// Opens Paddle's page for invoices, card changes and cancellation
export async function openBillingPortal(supabase) {
  const { url } = await callBilling(supabase, { action: 'portal' });
  window.location.assign(url);
}


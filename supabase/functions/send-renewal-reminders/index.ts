import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const RESEND_API_URL = 'https://api.resend.com/emails';
// Optional secrets: EMAIL_FROM (once your domain is verified in Resend) and APP_URL
const EMAIL_FROM = Deno.env.get('EMAIL_FROM') || 'Vesper Radar <onboarding@resend.dev>';
const APP_URL = Deno.env.get('APP_URL') || '';
const PAGE_SIZE = 1000;
const ACTIVE_THRESHOLDS = [60, 30, 14, 7, 1];
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
interface ExpiredNotice {
  user_id: string;
  email: string;
  had_subscription: boolean;
  tracked_contracts: number;
  next_vendor: string | null;
  next_deadline: string | null;
}
interface ReminderRow {
  id: string;
  workspace_id: string;
  contract_id: string;
  threshold_days: number;
  scheduled_for: string;
  contracts: {
    id: string;
    vendor_name: string;
    contract_name: string | null;
    owner_name: string;
    owner_email: string | null;
    owner_user_id: string | null;
    billing_cycle: 'monthly' | 'quarterly' | 'annual';
    amount_cents: number;
    end_date: string;
    drop_dead_date: string;
    notice_period_days: number;
    status: string;
    cancellation_url: string | null;
    cancellation_instructions: string | null;
  };
  workspaces: {
    id: string;
    name: string;
    currency: string;
    created_by: string | null;
  };
}
function getTodayUTC(): string {
  return new Date().toISOString().slice(0, 10);
}
function diffDaysUTC(targetDate: string, fromDate: string): number {
  const a = Date.parse(`${targetDate}T00:00:00Z`);
  const b = Date.parse(`${fromDate}T00:00:00Z`);
  return Math.round((a - b) / 86_400_000);
}
function formatDate(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
function annualAmountCents(amountCents: number, cycle: string): number {
  const multiplier = cycle === 'monthly' ? 12 : cycle === 'quarterly' ? 4 : 1;
  return Math.round((Number(amountCents) || 0) * multiplier);
}
function formatMoney(cents: number, currency = 'USD'): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
      maximumFractionDigits: 0,
    }).format((cents || 0) / 100);
  } catch {
    return `${currency || 'USD'} ${Math.round((cents || 0) / 100).toLocaleString('en-US')}`;
  }
}
function escapeHtml(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
function buildReminderHtml(params: {
  vendorName: string;
  contractName?: string | null;
  workspaceName: string;
  renewalDate: string;
  dropDeadDate: string;
  daysUntilNotice: number;
  annualCost: string;
  instructions?: string | null;
  cancellationUrl?: string | null;
  isTest?: boolean;
}): string {
  const urgencyLabel =
    params.daysUntilNotice <= 1
      ? 'Final Notice'
      : params.daysUntilNotice <= 7
        ? 'Urgent'
        : params.daysUntilNotice <= 14
          ? 'Action Window'
          : 'Heads Up';
  const daysText =
    params.daysUntilNotice === 0
      ? 'Today is the last day to cancel'
      : params.daysUntilNotice === 1
        ? '1 day left to send notice'
        : `${params.daysUntilNotice} days left to send notice`;
  const actionNote = params.instructions
    ? `<div style="margin-top:20px;padding:14px 16px;border-radius:12px;background:#F4F5F7;font-size:13px;line-height:1.5;color:#374151;">
        <div style="font-size:11px;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;color:#6B7280;margin-bottom:4px;">Cancellation Instructions</div>
        ${escapeHtml(params.instructions)}
      </div>`
    : '';
  const ctaButton = params.cancellationUrl
    ? `<div style="margin-top:22px;">
        <a href="${escapeHtml(params.cancellationUrl)}" style="display:inline-block;padding:12px 22px;border-radius:999px;background:#D4F83C;color:#111111;font-size:13px;font-weight:800;text-decoration:none;">
          Open Cancellation Portal
        </a>
      </div>`
    : '';
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Vesper Renewal Alert</title>
  </head>
  <body style="margin:0;padding:32px 16px;background:#EEF1F5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Plus Jakarta Sans',sans-serif;color:#111111;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;margin:0 auto;">
      <tr>
        <td>
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:16px;">
            <span style="font-size:17px;font-weight:800;letter-spacing:-0.02em;color:#111111;">Vesper</span>
            <span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:#D4F83C;"></span>
            <span style="font-size:12px;color:#6B7280;margin-left:auto;">${escapeHtml(params.workspaceName)}</span>
          </div>
          <div style="background:#FFFFFF;border:1px solid #E5E7EB;border-radius:24px;padding:28px;box-shadow:0 8px 24px rgba(17,17,17,0.05);">
            <div style="display:inline-block;padding:5px 11px;border-radius:999px;background:#D4F83C;color:#111111;font-size:11px;font-weight:800;letter-spacing:0.03em;text-transform:uppercase;">
              ${escapeHtml(urgencyLabel)}${params.isTest ? ' · TEST' : ''}
            </div>
            <h1 style="margin:14px 0 6px 0;font-size:22px;line-height:1.25;font-weight:800;letter-spacing:-0.02em;color:#111111;">
              ${escapeHtml(params.vendorName)}
            </h1>
            ${params.contractName && params.contractName !== params.vendorName
              ? `<p style="margin:0 0 8px 0;font-size:13.5px;color:#6B7280;">${escapeHtml(params.contractName)}</p>`
              : ''}
            <p style="margin:0 0 22px 0;font-size:14px;font-weight:600;color:#374151;">
              ${escapeHtml(daysText)}
            </p>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-top:1px solid #ECEEF2;border-bottom:1px solid #ECEEF2;">
              <tr>
                <td style="padding:14px 0;font-size:13px;color:#6B7280;">Notice Deadline</td>
                <td align="right" style="padding:14px 0;font-size:13.5px;font-weight:700;color:#111111;">${escapeHtml(formatDate(params.dropDeadDate))}</td>
              </tr>
              <tr>
                <td style="padding:14px 0;border-top:1px solid #F3F4F6;font-size:13px;color:#6B7280;">Renewal Date</td>
                <td align="right" style="padding:14px 0;border-top:1px solid #F3F4F6;font-size:13.5px;font-weight:600;color:#111111;">${escapeHtml(formatDate(params.renewalDate))}</td>
              </tr>
              <tr>
                <td style="padding:14px 0;border-top:1px solid #F3F4F6;font-size:13px;color:#6B7280;">Annual Cost</td>
                <td align="right" style="padding:14px 0;border-top:1px solid #F3F4F6;font-size:15px;font-weight:800;color:#111111;">${escapeHtml(params.annualCost)}/yr</td>
              </tr>
            </table>
            ${actionNote}
            ${ctaButton}
          </div>
          <p style="margin:16px 4px 0 4px;font-size:11.5px;line-height:1.5;color:#9CA3AF;text-align:center;">
            Sent by Vesper Renewal Radar. Cancel or renegotiate before the notice deadline to avoid unwanted auto-renewal.
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
function buildExpiredHtml(n: ExpiredNotice): string {
  const ended = n.had_subscription ? 'Your Vesper plan has ended' : 'Your 40-day trial has ended';
  const count = Number(n.tracked_contracts) || 0;
  const next = n.next_vendor && n.next_deadline
    ? `<p style="margin:0 0 14px 0;font-size:14px;line-height:1.6;color:#374151;">
        You have ${count} upcoming notice ${count === 1 ? 'deadline' : 'deadlines'}. The next is
        <strong>${escapeHtml(n.next_vendor)}</strong> on <strong>${escapeHtml(formatDate(n.next_deadline))}</strong>.
        Add it to your own calendar if you are not upgrading.
      </p>`
    : '';
  const button = APP_URL
    ? `<a href="${escapeHtml(APP_URL)}" style="display:inline-block;margin-top:8px;padding:12px 22px;border-radius:999px;background:#D4F83C;color:#111111;font-size:13px;font-weight:800;text-decoration:none;">Open Vesper</a>`
    : '';
  return `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><title>${ended}</title></head>
  <body style="margin:0;padding:32px 16px;background:#EEF1F5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#111111;">
    <div style="max-width:520px;margin:0 auto;">
      <div style="margin-bottom:16px;font-size:17px;font-weight:800;">Vesper</div>
      <div style="background:#FFFFFF;border:1px solid #E5E7EB;border-radius:24px;padding:28px;">
        <h1 style="margin:0 0 14px 0;font-size:22px;line-height:1.25;font-weight:800;">${ended}. Automated reminders are now paused.</h1>
        <p style="margin:0 0 14px 0;font-size:14px;line-height:1.6;color:#374151;">
          Vesper will no longer email you before contract notice deadlines.
        </p>
        ${next}
        <p style="margin:0 0 14px 0;font-size:14px;line-height:1.6;color:#374151;">
          Your contracts are saved and you can still view them. Choose a plan to edit them and turn reminders back on.
        </p>
        ${button}
      </div>
    </div>
  </body>
</html>`;
}
async function sendResendEmail(params: {
  apiKey: string;
  to: string;
  subject: string;
  html: string;
  idempotencyKey?: string;
}): Promise<{ id: string }> {
  const send = () => fetch(RESEND_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.apiKey}`,
      'Content-Type': 'application/json',
      // Resend drops a repeat with the same key for 24 hours
      ...(params.idempotencyKey ? { 'Idempotency-Key': params.idempotencyKey } : {}),
    },
    body: JSON.stringify({
      from: EMAIL_FROM,
      to: [params.to],
      subject: params.subject,
      html: params.html,
    }),
  });
  let res = await send();
  // Resend limits requests per second: wait and retry
  for (let attempt = 1; res.status === 429 && attempt <= 3; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
    res = await send();
  }
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`Resend API error (${res.status}): ${JSON.stringify(payload)}`);
  }
  return { id: payload.id };
}
function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    if (!resendApiKey) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Missing RESEND_API_KEY secret.' }),
        { status: 500, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      );
    }
    const cronSecret = Deno.env.get('CRON_SECRET');
    if (!supabaseUrl || !serviceRoleKey || !cronSecret) {
      return json({ ok: false, error: 'Missing SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY or CRON_SECRET.' }, 500);
    }
    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
    let testEmail = typeof body?.testEmail === 'string' ? body.testEmail.trim() : '';

    // Only the daily job may run this. A signed-in user may send a test, but only to themselves.
    if (req.headers.get('x-cron-secret') !== cronSecret) {
      const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
      const { data } = testEmail && token ? await admin.auth.getUser(token) : { data: null };
      if (!data?.user?.email) return json({ ok: false, error: 'Unauthorized' }, 401);
      testEmail = data.user.email;
    }

    // 1. Test mode: send a single preview alert immediately
    if (testEmail) {
      const today = getTodayUTC();
      const noticeDate = new Date(Date.parse(`${today}T00:00:00Z`) + 14 * 86_400_000).toISOString().slice(0, 10);
      const renewalDate = new Date(Date.parse(`${today}T00:00:00Z`) + 44 * 86_400_000).toISOString().slice(0, 10);
      const html = buildReminderHtml({
        vendorName: 'Acme Cloud Enterprise',
        contractName: 'Annual Compute Commit',
        workspaceName: 'Vesper Test Workspace',
        renewalDate,
        dropDeadDate: noticeDate,
        daysUntilNotice: 14,
        annualCost: '$24,000',
        instructions: 'Submit written non-renewal notice to renewals@acmecloud.example 30 days prior to term end.',
        isTest: true,
      });
      const sent = await sendResendEmail({
        apiKey: resendApiKey,
        to: testEmail,
        subject: '[Action Required] Acme Cloud Enterprise renews in 14 days (Test)',
        html,
      });
      return new Response(
        JSON.stringify({ ok: true, mode: 'test', sentTo: testEmail, resendId: sent.id }),
        { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      );
    }
    // 2. Daily run: due, unsent reminders, skipping expired accounts
    const today = getTodayUTC();
    const { data: allowedIds, error: planError } = await admin.rpc('reminder_workspace_ids');
    if (planError) throw planError;
    const allowed = new Set<string>(allowedIds ?? []);
    const fetched: ReminderRow[] = [];
    for (let from = 0; ; from += PAGE_SIZE) {
      const { data: reminders, error: queryError } = await admin
      .from('reminders')
      .select(`
        id,
        workspace_id,
        contract_id,
        threshold_days,
        scheduled_for,
        contracts!inner (
          id,
          vendor_name,
          contract_name,
          owner_name,
          owner_email,
          owner_user_id,
          billing_cycle,
          amount_cents,
          end_date,
          drop_dead_date,
          notice_period_days,
          status,
          cancellation_url,
          cancellation_instructions
        ),
        workspaces!inner (
          id,
          name,
          currency,
          created_by
        )
      `)
      .eq('status', 'pending')
      .is('email_sent_at', null)
      .in('threshold_days', ACTIVE_THRESHOLDS)
      .lte('scheduled_for', today)
      .eq('contracts.status', 'active')
      .gte('contracts.drop_dead_date', today)
      .order('scheduled_for', { ascending: true })
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
      if (queryError) throw queryError;
      fetched.push(...((reminders ?? []) as unknown as ReminderRow[]));
      if ((reminders ?? []).length < PAGE_SIZE) break;
    }
    // Several thresholds can be due at once (new contract, or an account that just upgraded).
    // Send one email per contract and mark all of its due reminders as handled.
    const byContract = new Map<string, ReminderRow[]>();
    let paused = 0;
    for (const row of fetched) {
      if (!allowed.has(row.workspace_id)) {
        paused += 1;
        continue;
      }
      byContract.set(row.contract_id, [...(byContract.get(row.contract_id) ?? []), row]);
    }
    const groups = Array.from(byContract.values(), (g) =>
      g.sort((a, b) => a.threshold_days - b.threshold_days)
    );
    const rows = groups.map((g) => g[0]);
    // Batch-lookup recipient emails from public.profiles
    const userIds = Array.from(
      new Set(
        rows
          .flatMap((r) => [r.contracts.owner_user_id, r.workspaces.created_by])
          .filter((id): id is string => Boolean(id))
      )
    );
    const emailByUserId = new Map<string, string>();
    if (userIds.length > 0) {
      const { data: profiles, error: profileError } = await admin
        .from('profiles')
        .select('id, email')
        .in('id', userIds);
      if (profileError) throw profileError;
      for (const p of profiles ?? []) {
        if (p.id && p.email) emailByUserId.set(p.id, p.email);
      }
    }
    let sent = 0;
    let skipped = 0;
    let errors = 0;
    const results: Array<{ reminderId: string; status: string; reason?: string }> = [];
    for (const group of groups) {
      const row = group[0];
      const contract = row.contracts;
      const workspace = row.workspaces;
      const recipientEmail =
        contract.owner_email?.trim() ||
        (contract.owner_user_id ? emailByUserId.get(contract.owner_user_id) : undefined) ||
        (workspace.created_by ? emailByUserId.get(workspace.created_by) : undefined);
      if (!recipientEmail) {
        skipped += 1;
        results.push({ reminderId: row.id, status: 'skipped', reason: 'No recipient email found' });
        continue;
      }
      const daysUntilNotice = Math.max(0, diffDaysUTC(contract.drop_dead_date, today));
      const daysUntilRenewal = Math.max(0, diffDaysUTC(contract.end_date, today));
      const annualCost = formatMoney(
        annualAmountCents(contract.amount_cents, contract.billing_cycle),
        workspace.currency
      );
      const subject =
        daysUntilNotice <= 1
          ? `[Action Required] ${contract.vendor_name} notice deadline is ${daysUntilNotice === 0 ? 'today' : 'tomorrow'}`
          : `[Action Required] ${contract.vendor_name} renews in ${daysUntilRenewal} days (${daysUntilNotice}d notice left)`;
      const html = buildReminderHtml({
        vendorName: contract.vendor_name,
        contractName: contract.contract_name,
        workspaceName: workspace.name,
        renewalDate: contract.end_date,
        dropDeadDate: contract.drop_dead_date,
        daysUntilNotice,
        annualCost,
        instructions: contract.cancellation_instructions,
        cancellationUrl: contract.cancellation_url,
      });
      try {
        await sendResendEmail({
          apiKey: resendApiKey,
          to: recipientEmail,
          subject,
          html,
          idempotencyKey: `reminder-${row.id}`,
        });
        const { error: stampError } = await admin
          .from('reminders')
          .update({ email_sent_at: new Date().toISOString() })
          .in('id', group.map((g) => g.id));
        if (stampError) throw stampError;
        sent += 1;
        results.push({ reminderId: row.id, status: 'sent' });
      } catch (err) {
        errors += 1;
        results.push({
          reminderId: row.id,
          status: 'error',
          reason: err instanceof Error ? err.message : JSON.stringify(err),
        });
      }
    }

    // 3. Tell newly expired users, once, that reminders are paused
    const { data: noticeRows, error: noticeError } = await admin.rpc('due_expired_notices');
    if (noticeError) throw noticeError;
    let noticesSent = 0;
    for (const n of (noticeRows ?? []) as ExpiredNotice[]) {
      try {
        await sendResendEmail({
          apiKey: resendApiKey,
          to: n.email,
          subject: n.had_subscription
            ? 'Your Vesper plan has ended: reminders are now paused'
            : 'Your 40-day Vesper trial has ended: reminders are now paused',
          html: buildExpiredHtml(n),
          idempotencyKey: `expired-${n.user_id}-${today}`,
        });
        const { error: stampError } = await admin
          .from('billing_accounts')
          .update({ expired_notice_sent_at: new Date().toISOString() })
          .eq('user_id', n.user_id);
        if (stampError) throw stampError;
        noticesSent += 1;
      } catch (err) {
        errors += 1;
        results.push({
          reminderId: `expired-notice:${n.user_id}`,
          status: 'error',
          reason: err instanceof Error ? err.message : JSON.stringify(err),
        });
      }
    }
    return json({ ok: true, mode: 'cron', today, processed: rows.length, sent, skipped, paused, noticesSent, errors, results });
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: err instanceof Error ? err.message : JSON.stringify(err) }),
      { status: 500, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
    );
  }
});

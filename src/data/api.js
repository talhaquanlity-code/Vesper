import { supabase } from '../lib/supabase.js';
import { addCalendarDays } from '../engine/dateUtils.js';

export const dollarsToCents = (amount) => Math.round((Number(amount) || 0) * 100);
export const centsToDollars = (cents) => Number(cents || 0) / 100;

const CYCLE_TO_DB = {
  Monthly: 'monthly',
  Quarterly: 'quarterly',
  Annual: 'annual',
  monthly: 'monthly',
  quarterly: 'quarterly',
  annual: 'annual'
};

const DB_TO_CYCLE = {
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  annual: 'Annual'
};

const STATUS_TO_DB = {
  Active: 'active',
  'In Review': 'active',
  Cancelled: 'cancelled',
  Renegotiated: 'renegotiated',
  'Locked In': 'locked_in',
  active: 'active',
  cancelled: 'cancelled',
  renegotiated: 'renegotiated',
  locked_in: 'locked_in'
};

const DB_TO_STATUS = {
  active: 'Active',
  cancelled: 'Cancelled',
  renegotiated: 'Active',
  locked_in: 'Active'
};

const ACTION_TO_DB = {
  Cancelled: 'cancelled',
  Renegotiated: 'renegotiated',
  Renewed: 'renewed',
  cancelled: 'cancelled',
  renegotiated: 'renegotiated',
  renewed: 'renewed'
};

const DB_TO_ACTION = {
  cancelled: 'Cancelled',
  renegotiated: 'Renegotiated',
  renewed: 'Renewed'
};

export function dbContractToUi(row) {
  if (!row) return null;
  const amountCents = Number(row.amount_cents || 0);
  return {
    id: row.id,
    workspace_id: row.workspace_id,
    vendor_name: row.vendor_name,
    contract_name: row.contract_name || row.vendor_name,
    category: row.category || 'SaaS',
    owner_name: row.owner_name || 'Unassigned',
    owner_email: row.owner_email || '',
    owner_user_id: row.owner_user_id || null,
    billing_cycle: DB_TO_CYCLE[row.billing_cycle] || 'Annual',
    cost_amount: centsToDollars(amountCents),
    amount_cents: amountCents,
    start_date: row.start_date || (row.created_at ? row.created_at.slice(0, 10) : row.end_date),
    end_date: row.end_date,
    notice_period_days: Number(row.notice_period_days ?? 30),
    drop_dead_date: row.drop_dead_date,
    status: DB_TO_STATUS[row.status] || 'Active',
    auto_renews: row.auto_renew !== false,
    vendor_email: row.vendor_email || '',
    cancellation_url: row.cancellation_url || '',
    cancellation_instructions: row.cancellation_instructions || row.cancellation_url || '',
    document_reference: row.document_reference || '',
    notes: row.notes || '',
    is_demo: Boolean(row.is_demo),
    created_by: row.created_by,
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

export function uiContractToDb(data, workspaceId, userId) {
  const payload = {
    workspace_id: workspaceId,
    vendor_name: (data.vendor_name || '').trim(),
    contract_name: (data.contract_name || data.vendor_name || '').trim() || null,
    category: data.category || 'SaaS',
    owner_name: (data.owner_name || 'Unassigned').trim(),
    owner_email: data.owner_email || null,
    owner_user_id: data.owner_user_id || null,
    billing_cycle: CYCLE_TO_DB[data.billing_cycle] || 'annual',
    amount_cents: data.amount_cents !== undefined ? Number(data.amount_cents) : dollarsToCents(data.cost_amount),
    start_date: data.start_date || null,
    end_date: data.end_date,
    notice_period_days: Math.max(0, parseInt(data.notice_period_days, 10) || 0),
    status: STATUS_TO_DB[data.status] || 'active',
    auto_renew: data.auto_renews !== undefined ? Boolean(data.auto_renews) : true,
    vendor_email: data.vendor_email || null,
    cancellation_url: data.cancellation_url || null,
    cancellation_instructions: data.cancellation_instructions || null,
    document_reference: data.document_reference || null,
    notes: data.notes || null,
    is_demo: Boolean(data.is_demo)
  };
  if (userId) payload.created_by = userId;
  return payload;
}

export function dbDecisionToUi(row) {
  if (!row) return null;
  const savedCents = Number(row.saved_annual_cents || 0);
  return {
    id: row.id,
    workspace_id: row.workspace_id,
    contract_id: row.contract_id,
    vendor_name: row.vendor_name,
    action_taken: DB_TO_ACTION[row.action] || 'Renewed',
    action: row.action,
    previous_annual_cents: Number(row.previous_annual_cents || 0),
    new_annual_cents: Number(row.new_annual_cents || 0),
    saved_annual_cents: savedCents,
    cost_saved: centsToDollars(savedCents),
    decided_by: row.decided_by,
    decided_by_name: row.decided_by_name || '',
    notes: row.notes || '',
    is_demo: Boolean(row.is_demo),
    timestamp: (row.decided_at || '').slice(0, 10),
    decided_at: row.decided_at
  };
}

export function dbReminderToUi(row) {
  if (!row) return null;
  const stateMap = {
    pending: 'Due',
    snoozed: 'Snoozed',
    handled: 'Sent',
    dismissed: 'Dismissed'
  };
  return {
    id: row.id,
    workspace_id: row.workspace_id,
    key: `${row.contract_id}__${row.threshold_days}`,
    contract_id: row.contract_id,
    threshold: row.threshold_days,
    threshold_days: row.threshold_days,
    scheduled_for: row.scheduled_for,
    status: row.status,
    state: stateMap[row.status] || 'Due',
    snoozed_until: row.snoozed_until,
    handled_by: row.handled_by,
    handled_at: row.handled_at
  };
}

export const api = {
  // Profiles & Preferences
  async getProfile(userId) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();
    if (error) throw error;
    return data;
  },

  async updateProfile(userId, updates) {
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', userId)
      .select('*')
      .single();
    if (error) throw error;
    return data;
  },

  async updatePreferences(userId, preferences) {
    const { data, error } = await supabase
      .from('profiles')
      .update({ preferences })
      .eq('id', userId)
      .select('preferences')
      .single();
    if (error) throw error;
    return data?.preferences || preferences;
  },

  // Workspaces
  async listMyWorkspaces(userId) {
    const { data, error } = await supabase
      .from('workspace_members')
      .select('role, job_title, joined_at, workspaces(id, name, currency, created_by, created_at)')
      .eq('user_id', userId)
      .order('joined_at', { ascending: true });
    if (error) throw error;
    return (data || [])
      .filter(row => row.workspaces)
      .map(row => ({
        id: row.workspaces.id,
        name: row.workspaces.name,
        currency: row.workspaces.currency || 'USD',
        created_by: row.workspaces.created_by,
        created_at: row.workspaces.created_at,
        role: row.role,
        job_title: row.job_title
      }));
  },

  async createWorkspace({ name, currency = 'USD', creatorTitle = 'Founder' }) {
    const { data, error } = await supabase.rpc('create_workspace', {
      ws_name: name,
      ws_currency: currency,
      creator_title: creatorTitle
    });
    if (error) throw error;
    return data;
  },

  async updateWorkspace(workspaceId, updates) {
    const { data, error } = await supabase
      .from('workspaces')
      .update(updates)
      .eq('id', workspaceId)
      .select('*')
      .single();
    if (error) throw error;
    return data;
  },

  async deleteWorkspace(workspaceId) {
    const { error } = await supabase
      .from('workspaces')
      .delete()
      .eq('id', workspaceId);
    if (error) throw error;
    return { success: true };
  },

  // Members
  async getWorkspaceMembers(workspaceId, currentUserId) {
    const { data, error } = await supabase
      .from('workspace_members')
      .select('workspace_id, user_id, role, job_title, joined_at, profiles(id, email, full_name, avatar_url)')
      .eq('workspace_id', workspaceId)
      .order('joined_at', { ascending: true });
    if (error) throw error;
    return (data || []).map(row => {
      const profile = row.profiles || {};
      const fullName = profile.full_name || (profile.email ? profile.email.split('@')[0] : 'Team Member');
      return {
        id: row.user_id,
        user_id: row.user_id,
        workspace_id: row.workspace_id,
        name: fullName,
        full_name: fullName,
        email: profile.email || '',
        avatar: profile.avatar_url || null,
        initials: fullName.split(/\s+/).map(p => p[0]).join('').slice(0, 2).toUpperCase() || 'TM',
        role: row.role,
        job_title: row.job_title || 'Team Member',
        title: row.job_title || 'Team Member',
        status: 'active',
        joined_at: row.joined_at,
        is_current_user: row.user_id === currentUserId
      };
    });
  },

  async updateWorkspaceMember(workspaceId, userId, updates) {
    const { data, error } = await supabase
      .from('workspace_members')
      .update(updates)
      .eq('workspace_id', workspaceId)
      .eq('user_id', userId)
      .select('*')
      .single();
    if (error) throw error;
    return data;
  },

  async removeWorkspaceMember(workspaceId, userId) {
    const { error } = await supabase
      .from('workspace_members')
      .delete()
      .eq('workspace_id', workspaceId)
      .eq('user_id', userId);
    if (error) throw error;
    return { success: true };
  },

  // Invites
  async getWorkspaceInvites(workspaceId) {
    const { data, error } = await supabase
      .from('workspace_invites')
      .select('*')
      .eq('workspace_id', workspaceId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async createWorkspaceInvite({ workspaceId, email, role = 'member', jobTitle = 'Team Member', invitedBy }) {
    const { data, error } = await supabase
      .from('workspace_invites')
      .insert({
        workspace_id: workspaceId,
        email: email.trim().toLowerCase(),
        role: role === 'admin' ? 'admin' : 'member',
        job_title: (jobTitle || 'Team Member').trim(),
        invited_by: invitedBy
      })
      .select('*')
      .single();
    if (error) throw error;
    return data;
  },

  async revokeWorkspaceInvite(inviteId) {
    const { error } = await supabase
      .from('workspace_invites')
      .update({ status: 'revoked' })
      .eq('id', inviteId);
    if (error) throw error;
    return { success: true };
  },

  async getMyPendingInvites() {
    const { data, error } = await supabase.rpc('get_my_pending_invites');
    if (error) throw error;
    return data || [];
  },

  async getInviteByToken(token) {
    const { data, error } = await supabase.rpc('get_invite_by_token', { invite_token: token });
    if (error) throw error;
    return Array.isArray(data) ? data[0] || null : data;
  },

  async acceptWorkspaceInvite(token) {
    const { data, error } = await supabase.rpc('accept_workspace_invite', { invite_token: token });
    if (error) throw error;
    return data;
  },

  async declineWorkspaceInvite(token) {
    const { data, error } = await supabase.rpc('decline_workspace_invite', { invite_token: token });
    if (error) throw error;
    return data;
  },

  // Contracts
  async getContracts(workspaceId) {
    const { data, error } = await supabase
      .from('contracts')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('drop_dead_date', { ascending: true });
    if (error) throw error;
    return (data || []).map(dbContractToUi);
  },

  async createContract(contractData, workspaceId, userId) {
    const row = uiContractToDb(contractData, workspaceId, userId);
    const { data, error } = await supabase
      .from('contracts')
      .insert(row)
      .select('*')
      .single();
    if (error) throw error;
    return dbContractToUi(data);
  },

  async bulkCreateContracts(contractList, workspaceId, userId) {
    const { data: existing, error: fetchErr } = await supabase
      .from('contracts')
      .select('vendor_name, end_date, amount_cents')
      .eq('workspace_id', workspaceId);
    if (fetchErr) throw fetchErr;

    const existingKeys = new Set(
      (existing || []).map(
        (c) => `${(c.vendor_name || '').trim().toLowerCase()}|${c.end_date}|${Number(c.amount_cents || 0)}`
      )
    );

    const toInsert = [];
    let skippedCount = 0;

    for (const item of contractList) {
      const dbRow = uiContractToDb(item, workspaceId, userId);
      const key = `${dbRow.vendor_name.toLowerCase()}|${dbRow.end_date}|${dbRow.amount_cents}`;
      if (existingKeys.has(key)) {
        skippedCount += 1;
      } else {
        existingKeys.add(key);
        toInsert.push(dbRow);
      }
    }

    if (toInsert.length === 0) {
      return { inserted: [], skippedCount };
    }

    const { data, error } = await supabase
      .from('contracts')
      .insert(toInsert)
      .select('*');
    if (error) throw error;

    return {
      inserted: (data || []).map(dbContractToUi),
      skippedCount
    };
  },

  async updateContract(contractId, updates) {
    const dbPatch = {};
    if (updates.vendor_name !== undefined) dbPatch.vendor_name = updates.vendor_name;
    if (updates.contract_name !== undefined) dbPatch.contract_name = updates.contract_name;
    if (updates.category !== undefined) dbPatch.category = updates.category;
    if (updates.owner_name !== undefined) dbPatch.owner_name = updates.owner_name;
    if (updates.owner_email !== undefined) dbPatch.owner_email = updates.owner_email;
    if (updates.billing_cycle !== undefined) dbPatch.billing_cycle = CYCLE_TO_DB[updates.billing_cycle] || 'annual';
    if (updates.cost_amount !== undefined) dbPatch.amount_cents = dollarsToCents(updates.cost_amount);
    if (updates.amount_cents !== undefined) dbPatch.amount_cents = Number(updates.amount_cents);
    if (updates.start_date !== undefined) dbPatch.start_date = updates.start_date;
    if (updates.end_date !== undefined) dbPatch.end_date = updates.end_date;
    if (updates.notice_period_days !== undefined) dbPatch.notice_period_days = Number(updates.notice_period_days);
    if (updates.status !== undefined) dbPatch.status = STATUS_TO_DB[updates.status] || 'active';
    if (updates.auto_renews !== undefined) dbPatch.auto_renew = Boolean(updates.auto_renews);
    if (updates.cancellation_instructions !== undefined) dbPatch.cancellation_instructions = updates.cancellation_instructions;
    if (updates.notes !== undefined) dbPatch.notes = updates.notes;

    const { data, error } = await supabase
      .from('contracts')
      .update(dbPatch)
      .eq('id', contractId)
      .select('*')
      .single();
    if (error) throw error;
    return dbContractToUi(data);
  },

  async deleteContract(contractId) {
    const { error } = await supabase
      .from('contracts')
      .delete()
      .eq('id', contractId);
    if (error) throw error;
    return { success: true };
  },

  // Decision Logs
  async getDecisionLogs(workspaceId) {
    const { data, error } = await supabase
      .from('decision_logs')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('decided_at', { ascending: false });
    if (error) throw error;
    return (data || []).map(dbDecisionToUi);
  },

  async createDecisionLog({
    workspaceId,
    contractId,
    vendorName,
    action,
    previousAnnualCents = 0,
    newAnnualCents = 0,
    savedAnnualCents = 0,
    decidedBy,
    decidedByName,
    notes = '',
    isDemo = false
  }) {
    const { data, error } = await supabase
      .from('decision_logs')
      .insert({
        workspace_id: workspaceId,
        contract_id: contractId || null,
        vendor_name: vendorName,
        action: ACTION_TO_DB[action] || 'renewed',
        previous_annual_cents: Math.round(previousAnnualCents),
        new_annual_cents: Math.round(newAnnualCents),
        saved_annual_cents: Math.round(savedAnnualCents),
        decided_by: decidedBy || null,
        decided_by_name: decidedByName || null,
        notes,
        is_demo: Boolean(isDemo)
      })
      .select('*')
      .single();
    if (error) throw error;
    return dbDecisionToUi(data);
  },

  async deleteDecisionLog(logId) {
    const { error } = await supabase
      .from('decision_logs')
      .delete()
      .eq('id', logId);
    if (error) throw error;
    return { success: true };
  },

  // Reminders
  async getReminders(workspaceId) {
    const { data, error } = await supabase
      .from('reminders')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('scheduled_for', { ascending: true });
    if (error) throw error;
    return (data || []).map(dbReminderToUi);
  },

  async updateReminderStatus(reminderId, status, userId = null, snoozedUntil = null) {
    const patch = {
      status,
      handled_by: status === 'handled' || status === 'dismissed' ? userId : null,
      handled_at: status === 'handled' || status === 'dismissed' ? new Date().toISOString() : null,
      snoozed_until: snoozedUntil
    };
    const { data, error } = await supabase
      .from('reminders')
      .update(patch)
      .eq('id', reminderId)
      .select('*')
      .single();
    if (error) throw error;
    return dbReminderToUi(data);
  },

  // Demo Data Seeding & Clearing (Real Postgres Records)
  async seedWorkspaceDemoData(workspaceId, todayStr, userId, ownerName = 'Founder') {
    const demoContracts = [
      {
        vendor_name: 'Snowflake Data Cloud',
        contract_name: 'Enterprise Data Warehouse',
        category: 'InfraMix',
        owner_name: ownerName,
        billing_cycle: 'annual',
        amount_cents: 6400000,
        start_date: addCalendarDays(todayStr, -330),
        end_date: addCalendarDays(todayStr, 35),
        notice_period_days: 30,
        status: 'active',
        auto_renew: true,
        cancellation_instructions: 'Submit written non-renewal notice to account-exec@snowflake.com 30 days prior.',
        is_demo: true
      },
      {
        vendor_name: 'Datadog APM',
        contract_name: 'Pro Observability Suite',
        category: 'SaaS',
        owner_name: ownerName,
        billing_cycle: 'annual',
        amount_cents: 3240000,
        start_date: addCalendarDays(todayStr, -325),
        end_date: addCalendarDays(todayStr, 40),
        notice_period_days: 30,
        status: 'active',
        auto_renew: true,
        cancellation_instructions: 'Cancel via Datadog Billing Portal or email billing@datadoghq.com.',
        is_demo: true
      },
      {
        vendor_name: 'Salesforce Enterprise',
        contract_name: 'CRM 45-Seat License',
        category: 'SaaS',
        owner_name: 'Marcus Vance',
        billing_cycle: 'annual',
        amount_cents: 5400000,
        start_date: addCalendarDays(todayStr, -305),
        end_date: addCalendarDays(todayStr, 60),
        notice_period_days: 30,
        status: 'active',
        auto_renew: true,
        cancellation_instructions: 'Notice required via Salesforce Order Form portal 30 days before term end.',
        is_demo: true
      },
      {
        vendor_name: 'Figma Organization',
        contract_name: 'Design System Seats',
        category: 'SaaS',
        owner_name: 'Priya Patel',
        billing_cycle: 'annual',
        amount_cents: 1440000,
        start_date: addCalendarDays(todayStr, -290),
        end_date: addCalendarDays(todayStr, 75),
        notice_period_days: 30,
        status: 'active',
        auto_renew: true,
        cancellation_instructions: 'Toggle auto-renew off inside Figma Admin -> Billing.',
        is_demo: true
      },
      {
        vendor_name: 'AWS Enterprise Support',
        contract_name: 'Cloud Infrastructure Commitment',
        category: 'InfraMix',
        owner_name: ownerName,
        billing_cycle: 'monthly',
        amount_cents: 850000,
        start_date: addCalendarDays(todayStr, -260),
        end_date: addCalendarDays(todayStr, 105),
        notice_period_days: 30,
        status: 'active',
        auto_renew: true,
        cancellation_instructions: 'Open AWS Billing Support case 30 days before EDP anniversary.',
        is_demo: true
      },
      {
        vendor_name: 'HubSpot Marketing Hub',
        contract_name: 'Growth Automation Tier',
        category: 'SaaS',
        owner_name: 'Sarah Jenkins',
        billing_cycle: 'annual',
        amount_cents: 2160000,
        start_date: addCalendarDays(todayStr, -340),
        end_date: addCalendarDays(todayStr, 25),
        notice_period_days: 30,
        status: 'active',
        auto_renew: true,
        cancellation_instructions: 'Cancel in HubSpot Account & Billing -> Subscriptions.',
        is_demo: true
      },
      {
        vendor_name: 'Vanguard Legal LLP',
        contract_name: 'Corporate Counsel Retainer',
        category: 'Vendor Retainer',
        owner_name: ownerName,
        billing_cycle: 'quarterly',
        amount_cents: 900000,
        start_date: addCalendarDays(todayStr, -60),
        end_date: addCalendarDays(todayStr, 120),
        notice_period_days: 30,
        status: 'active',
        auto_renew: true,
        cancellation_instructions: 'Email managing partner 30 days prior to quarter end.',
        is_demo: true
      },
      {
        vendor_name: 'Slack Business+',
        contract_name: 'Workspace Messaging',
        category: 'SaaS',
        owner_name: 'Priya Patel',
        billing_cycle: 'annual',
        amount_cents: 1800000,
        start_date: addCalendarDays(todayStr, -200),
        end_date: addCalendarDays(todayStr, 165),
        notice_period_days: 30,
        status: 'active',
        auto_renew: true,
        cancellation_instructions: 'Downgrade in Slack Workspace Settings -> Billing.',
        is_demo: true
      },
      {
        vendor_name: 'Zoom Enterprise',
        contract_name: 'Video Conferencing',
        category: 'SaaS',
        owner_name: 'Marcus Vance',
        billing_cycle: 'annual',
        amount_cents: 1200000,
        start_date: addCalendarDays(todayStr, -365),
        end_date: addCalendarDays(todayStr, 90),
        notice_period_days: 30,
        status: 'cancelled',
        auto_renew: false,
        cancellation_instructions: 'Cancelled in Zoom Billing Portal.',
        is_demo: true
      }
    ].map(c => ({ ...c, workspace_id: workspaceId, created_by: userId }));

    const { data: insertedContracts, error: cErr } = await supabase
      .from('contracts')
      .insert(demoContracts)
      .select('*');
    if (cErr) throw cErr;

    const zoom = (insertedContracts || []).find(c => c.vendor_name === 'Zoom Enterprise');
    const snowflake = (insertedContracts || []).find(c => c.vendor_name === 'Snowflake Data Cloud');

    const demoLogs = [
      {
        workspace_id: workspaceId,
        contract_id: zoom?.id || null,
        vendor_name: 'Zoom Enterprise',
        action: 'cancelled',
        previous_annual_cents: 1200000,
        new_annual_cents: 0,
        saved_annual_cents: 1200000,
        decided_by: userId,
        decided_by_name: ownerName,
        notes: 'Consolidated video conferencing onto Google Meet.',
        is_demo: true
      },
      {
        workspace_id: workspaceId,
        contract_id: snowflake?.id || null,
        vendor_name: 'Snowflake Data Cloud',
        action: 'renegotiated',
        previous_annual_cents: 7600000,
        new_annual_cents: 6400000,
        saved_annual_cents: 1200000,
        decided_by: userId,
        decided_by_name: ownerName,
        notes: 'Negotiated 16% volume discount on annual compute commit.',
        is_demo: true
      },
      {
        workspace_id: workspaceId,
        contract_id: null,
        vendor_name: 'Legacy BI Tool',
        action: 'cancelled',
        previous_annual_cents: 1850000,
        new_annual_cents: 0,
        saved_annual_cents: 1850000,
        decided_by: userId,
        decided_by_name: ownerName,
        notes: 'Replaced by internal analytics.',
        is_demo: true
      }
    ];

    const { error: lErr } = await supabase.from('decision_logs').insert(demoLogs);
    if (lErr) throw lErr;

    return {
      contracts: (insertedContracts || []).map(dbContractToUi)
    };
  },

  async clearWorkspaceDemoData(workspaceId) {
    const { error: lErr } = await supabase
      .from('decision_logs')
      .delete()
      .eq('workspace_id', workspaceId)
      .eq('is_demo', true);
    if (lErr) throw lErr;

    const { error: cErr } = await supabase
      .from('contracts')
      .delete()
      .eq('workspace_id', workspaceId)
      .eq('is_demo', true);
    if (cErr) throw cErr;

    return { success: true };
  }
};

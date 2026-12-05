import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
export const getWorkspace = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const s = context.supabase; const uid = context.userId;
  const results = await Promise.all([
    s.from('profiles').select('*').eq('id', uid).single(),
    s.from('user_approvals').select('*').eq('user_id', uid).single(),
    s.from('user_roles').select('role').eq('user_id', uid),
    s.from('trading_accounts').select('*').eq('user_id', uid).order('created_at', { ascending: false }),
    s.from('bot_instances').select('*').eq('user_id', uid),
    s.from('account_snapshots').select('*').eq('user_id', uid).order('confirmed_at', { ascending: false }).limit(30),
    s.from('open_positions').select('*').eq('user_id', uid),
    s.from('trade_events').select('*').eq('user_id', uid).order('occurred_at', { ascending: false }).limit(100),
    s.from('profit_targets').select('*').eq('user_id', uid).order('created_at'),
    s.from('notifications').select('*').eq('user_id', uid).order('created_at', { ascending: false }).limit(100),
    s.from('ai_decisions').select('*').eq('user_id', uid).order('created_at', { ascending: false }).limit(30),
    s.from('platform_settings').select('*').single(),
    s.from('notification_preferences').select('*').eq('user_id', uid).single(),
  ]);
  for (const result of results) if (result.error) throw new Error('Unable to load your workspace. Please try again.');
  return { profile: results[0]?.data, approval: results[1]?.data, roles: results[2]?.data ?? [], accounts: results[3]?.data ?? [], bots: results[4]?.data ?? [], snapshots: results[5]?.data ?? [], positions: results[6]?.data ?? [], trades: results[7]?.data ?? [], targets: results[8]?.data ?? [], notifications: results[9]?.data ?? [], decisions: results[10]?.data ?? [], settings: results[11]?.data, preferences: results[12]?.data };
});
export const requestAccess = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { error } = await context.supabase.rpc('request_access'); if (error) throw new Error(error.message); return { ok: true };
});
export const saveAccount = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ login: z.string().regex(/^\d{4,20}$/), server: z.string().trim().min(3).max(100), symbol: z.string().regex(/^XAUUSD[A-Za-z0-9._-]*$/) })).handler(async ({ context, data }) => {
  const { error } = await context.supabase.from('trading_accounts').insert({ user_id: context.userId, account_login_masked: `••••${data.login.slice(-4)}`, server_name: data.server, broker_symbol: data.symbol });
  if (error) throw new Error('Account could not be saved. It may already exist.'); return { ok: true };
});
export const saveTarget = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ period: z.enum(['daily', 'weekly', 'monthly', 'custom']), amount: z.number().positive().max(10000000), basis: z.enum(['realized', 'total']), dailyLossLimit: z.number().positive().max(10000000).nullable() })).handler(async ({ context, data }) => {
  const { error } = await context.supabase.from('profit_targets').insert({ user_id: context.userId, period: data.period, amount: data.amount, basis: data.basis, daily_loss_limit: data.dailyLossLimit }); if (error) throw new Error('Unable to save target.'); return { ok: true };
});
export const deleteTarget = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ id: z.string().uuid() })).handler(async ({ context, data }) => { const { error } = await context.supabase.from('profit_targets').delete().eq('id', data.id).eq('user_id', context.userId); if (error) throw new Error('Unable to remove target'); return { ok: true }; });
export const markRead = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => { const { error } = await context.supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('user_id', context.userId).is('read_at', null); if (error) throw new Error('Unable to update notifications'); return { ok: true }; });
export const saveProfile = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ name: z.string().trim().min(1).max(80) })).handler(async ({ context, data }) => { const { error } = await context.supabase.from('profiles').update({ display_name: data.name, updated_at: new Date().toISOString() }).eq('id', context.userId); if (error) throw new Error('Unable to update profile'); return { ok: true }; });
export const setAuthorization = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ accountId: z.string().uuid(), authorized: z.boolean() })).handler(async ({ context, data }) => { const { error } = await context.supabase.rpc('authorize_trading', { _account_id: data.accountId, _authorized: data.authorized }); if (error) throw new Error(error.message); return { ok: true }; });
export const setBot = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ botId: z.string().uuid(), status: z.enum(['active', 'paused', 'stopped']) })).handler(async ({ context, data }) => { const { error } = await context.supabase.rpc('set_bot_status', { _bot_id: data.botId, _status: data.status }); if (error) throw new Error(error.message); return { ok: true }; });
export const getOwnerWorkspace = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
 const s = context.supabase; const { data: owner } = await s.rpc('has_role', { _user_id: context.userId, _role: 'owner' }); if (!owner) throw new Error('Owner access only');
 const r = await Promise.all([s.from('profiles').select('*'), s.from('user_approvals').select('*'), s.from('trading_accounts').select('*'), s.from('bot_instances').select('*'), s.from('audit_logs').select('*').order('created_at',{ascending:false}).limit(100), s.from('system_heartbeats').select('*').order('received_at',{ascending:false}).limit(20), s.from('strategy_versions').select('*')]);
 for (const x of r) if(x.error) throw new Error('Unable to load administration');
 return { profiles: r[0]?.data ?? [], approvals: r[1]?.data ?? [], accounts: r[2]?.data ?? [], bots: r[3]?.data ?? [], audit: r[4]?.data ?? [], heartbeats: r[5]?.data ?? [], strategies: r[6]?.data ?? [] };
});
export const setApproval = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ userId: z.string().uuid(), status: z.enum(['approved','rejected','suspended','pending']) })).handler(async ({ context, data }) => { const { error } = await context.supabase.rpc('owner_set_approval', { _user_id: data.userId, _status: data.status }); if (error) throw new Error(error.message); return { ok: true }; });
export const emergencyStop = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ enabled: z.boolean() })).handler(async ({ context, data }) => { const { error } = await context.supabase.rpc('owner_emergency_stop', { _enabled: data.enabled }); if(error) throw new Error(error.message); return { ok: true }; });


create type public.app_role as enum ('owner','user');
create type public.approval_status as enum ('pending','approved','rejected','suspended');
create type public.connection_status as enum ('not_ready','pending','connected','stale','disconnected');
create type public.bot_status as enum ('stopped','paused','active','emergency_stopped');
create type public.trade_mode as enum ('demo','simulation','live');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique(user_id, role)
);
create table public.user_approvals (
  user_id uuid primary key,
  status public.approval_status not null default 'pending',
  requested_at timestamptz,
  reviewed_at timestamptz,
  reviewed_by uuid,
  note text,
  updated_at timestamptz not null default now()
);
create table public.trading_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  broker_name text not null default 'Valetax',
  account_login_masked text not null,
  server_name text not null,
  broker_symbol text not null default 'XAUUSD',
  connection_status public.connection_status not null default 'not_ready',
  trading_authorized boolean not null default false,
  authorized_at timestamptz,
  mode public.trade_mode not null default 'demo',
  last_heartbeat_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, account_login_masked, server_name)
);
create table public.bot_instances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  trading_account_id uuid not null references public.trading_accounts(id) on delete cascade,
  status public.bot_status not null default 'stopped',
  owner_disabled boolean not null default false,
  pause_on_target boolean not null default true,
  updated_at timestamptz not null default now(),
  unique(trading_account_id)
);
create table public.strategy_versions (
  id uuid primary key default gen_random_uuid(),
  version text not null unique,
  config jsonb not null,
  status text not null default 'draft' check(status in ('draft','testing','published','retired')),
  created_by uuid,
  created_at timestamptz not null default now(),
  published_at timestamptz
);
create table public.market_observations (
  id uuid primary key default gen_random_uuid(), symbol text not null, timeframe text not null,
  candle_time timestamptz not null, payload jsonb not null, source text not null,
  created_at timestamptz not null default now(), unique(symbol,timeframe,candle_time,source)
);
create table public.ai_decisions (
  id uuid primary key default gen_random_uuid(), user_id uuid not null,
  trading_account_id uuid references public.trading_accounts(id) on delete set null,
  symbol text not null, timeframe text not null, market_observation_id uuid references public.market_observations(id),
  model_version text not null, strategy_version_id uuid references public.strategy_versions(id),
  decision text not null check(decision in ('BUY','SELL','WAIT')), confidence numeric check(confidence between 0 and 1),
  confidence_calibrated boolean not null default false, explanation jsonb not null,
  risk_result jsonb, execution_result jsonb, mode public.trade_mode not null, created_at timestamptz not null default now()
);
create table public.execution_commands (
  id uuid primary key default gen_random_uuid(), user_id uuid not null, trading_account_id uuid not null references public.trading_accounts(id),
  idempotency_key text not null unique, command jsonb not null, status text not null default 'queued',
  mode public.trade_mode not null, created_at timestamptz not null default now()
);
create table public.execution_responses (
  id uuid primary key default gen_random_uuid(), command_id uuid not null references public.execution_commands(id),
  user_id uuid not null, response jsonb not null, received_at timestamptz not null default now()
);
create table public.trade_events (
  id uuid primary key default gen_random_uuid(), user_id uuid not null, trading_account_id uuid not null references public.trading_accounts(id),
  event_type text not null, ticket text, payload jsonb not null, mode public.trade_mode not null,
  broker_confirmed boolean not null default false, occurred_at timestamptz not null default now()
);
create table public.open_positions (
  id uuid primary key default gen_random_uuid(), user_id uuid not null, trading_account_id uuid not null references public.trading_accounts(id) on delete cascade,
  ticket text not null, symbol text not null, side text not null check(side in ('BUY','SELL')), volume numeric not null,
  entry_price numeric not null, current_price numeric, stop_loss numeric, take_profit numeric, profit numeric,
  mode public.trade_mode not null, confirmed_at timestamptz not null, unique(trading_account_id,ticket)
);
create table public.account_snapshots (
  id uuid primary key default gen_random_uuid(), user_id uuid not null, trading_account_id uuid not null references public.trading_accounts(id) on delete cascade,
  balance numeric not null, equity numeric not null, floating_pl numeric not null, closed_pl_today numeric not null default 0,
  free_margin numeric, used_margin numeric, margin_level numeric, currency text not null,
  mode public.trade_mode not null, confirmed_at timestamptz not null, created_at timestamptz not null default now()
);
create table public.profit_targets (
  id uuid primary key default gen_random_uuid(), user_id uuid not null,
  period text not null check(period in ('daily','weekly','monthly','custom')),
  amount numeric check(amount > 0), percentage numeric check(percentage > 0),
  basis text not null default 'realized' check(basis in ('realized','total')),
  daily_loss_limit numeric check(daily_loss_limit > 0), enabled boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check(amount is not null or percentage is not null)
);
create table public.target_events (
  id uuid primary key default gen_random_uuid(), user_id uuid not null, target_id uuid not null references public.profit_targets(id) on delete cascade,
  period_key text not null, target_amount numeric not null, actual_amount numeric not null,
  trading_account_id uuid references public.trading_accounts(id), reached_at timestamptz not null default now(),
  unique(target_id, period_key)
);
create table public.notifications (
  id uuid primary key default gen_random_uuid(), user_id uuid not null, kind text not null,
  title text not null, body text not null, read_at timestamptz, dedupe_key text,
  created_at timestamptz not null default now(), unique(user_id, dedupe_key)
);
create table public.notification_preferences (
  user_id uuid primary key, in_app boolean not null default true, email boolean not null default false,
  push boolean not null default false, updated_at timestamptz not null default now()
);
create table public.system_heartbeats (
  id uuid primary key default gen_random_uuid(), service text not null, user_id uuid,
  trading_account_id uuid references public.trading_accounts(id), status text not null,
  details jsonb not null default '{}', received_at timestamptz not null default now()
);
create table public.audit_logs (
  id bigint generated always as identity primary key, actor_id uuid, action text not null,
  target_type text, target_id text, details jsonb not null default '{}', created_at timestamptz not null default now()
);
create table public.platform_settings (
  id boolean primary key default true check(id), live_trading_enabled boolean not null default false,
  emergency_stop boolean not null default false, max_positions_per_symbol int not null default 1 check(max_positions_per_symbol between 1 and 5),
  supported_symbols text[] not null default array['XAUUSD'], timeframes text[] not null default array['M1','M5','M15'],
  max_lot numeric not null default 0.01, ai_provider text, ai_model text,
  trailing_activation_points numeric not null default 100, trailing_distance_points numeric not null default 80,
  trailing_step_points numeric not null default 10, updated_by uuid, updated_at timestamptz not null default now()
);
insert into public.platform_settings(id) values (true);
insert into public.strategy_versions(version, config, status) values ('research-0.1', '{"macd":[12,26,9],"bullsPower":13,"bearsPower":13,"executionTimeframe":"M1","contextTimeframes":["M5","M15"],"profitabilityClaim":false}', 'testing');

create index on public.trading_accounts(user_id); create index on public.bot_instances(user_id);
create index on public.ai_decisions(user_id, created_at desc); create index on public.trade_events(user_id, occurred_at desc);
create index on public.open_positions(user_id); create index on public.account_snapshots(trading_account_id, confirmed_at desc);
create index on public.notifications(user_id, created_at desc); create index on public.audit_logs(created_at desc);
create index on public.system_heartbeats(service, received_at desc);

grant select, update on public.profiles to authenticated; grant select on public.user_roles to authenticated;
grant select on public.user_approvals to authenticated;
grant select, insert, update, delete on public.trading_accounts to authenticated;
grant select on public.bot_instances, public.strategy_versions, public.market_observations, public.ai_decisions, public.execution_commands, public.execution_responses, public.trade_events, public.open_positions, public.account_snapshots, public.target_events, public.system_heartbeats, public.audit_logs, public.platform_settings to authenticated;
grant select, insert, update, delete on public.profit_targets to authenticated;
grant select, update on public.notifications to authenticated;
grant select, insert, update on public.notification_preferences to authenticated;
grant all on all tables in schema public to service_role;

create or replace function public.has_role(_user_id uuid, _role public.app_role) returns boolean
language sql stable security definer set search_path = public as $$ select exists(select 1 from public.user_roles where user_id=_user_id and role=_role) $$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

do $$ declare t text; begin foreach t in array array['profiles','user_roles','user_approvals','trading_accounts','bot_instances','strategy_versions','market_observations','ai_decisions','execution_commands','execution_responses','trade_events','open_positions','account_snapshots','profit_targets','target_events','notifications','notification_preferences','system_heartbeats','audit_logs','platform_settings'] loop execute format('alter table public.%I enable row level security', t); end loop; end $$;

create policy "own profile read" on public.profiles for select to authenticated using (id=auth.uid() or public.has_role(auth.uid(),'owner'));
create policy "own profile update" on public.profiles for update to authenticated using (id=auth.uid()) with check (id=auth.uid());
create policy "own roles read" on public.user_roles for select to authenticated using (user_id=auth.uid() or public.has_role(auth.uid(),'owner'));
create policy "own approval read" on public.user_approvals for select to authenticated using (user_id=auth.uid() or public.has_role(auth.uid(),'owner'));
create policy "own accounts read" on public.trading_accounts for select to authenticated using (user_id=auth.uid() or public.has_role(auth.uid(),'owner'));
create policy "own accounts create" on public.trading_accounts for insert to authenticated with check (user_id=auth.uid() and connection_status='not_ready' and trading_authorized=false and mode='demo');
create policy "own accounts update" on public.trading_accounts for update to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid() and connection_status='not_ready' and mode='demo');
create policy "own accounts delete" on public.trading_accounts for delete to authenticated using (user_id=auth.uid());
create policy "own or owner read bots" on public.bot_instances for select to authenticated using (user_id=auth.uid() or public.has_role(auth.uid(),'owner'));
create policy "auth read strategies" on public.strategy_versions for select to authenticated using (true);
create policy "auth read observations" on public.market_observations for select to authenticated using (true);
create policy "auth read settings" on public.platform_settings for select to authenticated using (true);
create policy "owner reads logs" on public.audit_logs for select to authenticated using (public.has_role(auth.uid(),'owner'));
create policy "owner reads heartbeats" on public.system_heartbeats for select to authenticated using (user_id=auth.uid() or public.has_role(auth.uid(),'owner'));
do $$ declare t text; begin foreach t in array array['ai_decisions','execution_commands','execution_responses','trade_events','open_positions','account_snapshots','target_events','notifications'] loop execute format('create policy "own or owner read" on public.%I for select to authenticated using (user_id=auth.uid() or public.has_role(auth.uid(),''owner''))', t); end loop; end $$;
create policy "own notifications update" on public.notifications for update to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "own targets" on public.profit_targets for all to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "own prefs" on public.notification_preferences for all to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into public.profiles(id, display_name) values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email,'@',1)));
  insert into public.user_roles(user_id, role) values (new.id, 'user');
  insert into public.user_approvals(user_id) values (new.id);
  insert into public.notification_preferences(user_id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.request_access() returns void language plpgsql security definer set search_path=public as $$
begin
  update public.user_approvals set requested_at=coalesce(requested_at, now()), updated_at=now() where user_id=auth.uid() and status='pending';
  insert into public.audit_logs(actor_id, action, target_type, target_id) values (auth.uid(), 'access_requested', 'user', auth.uid()::text);
end $$;
revoke execute on function public.request_access() from public, anon; grant execute on function public.request_access() to authenticated;

create or replace function public.owner_set_approval(_user_id uuid, _status public.approval_status, _note text default null) returns void language plpgsql security definer set search_path=public as $$
begin
  if not public.has_role(auth.uid(),'owner') then raise exception 'Forbidden'; end if;
  if _user_id = auth.uid() then raise exception 'Owner approval cannot be changed here'; end if;
  update public.user_approvals set status=_status, reviewed_at=now(), reviewed_by=auth.uid(), note=_note, updated_at=now() where user_id=_user_id;
  if _status <> 'approved' then update public.bot_instances set status='stopped', updated_at=now() where user_id=_user_id; end if;
  insert into public.notifications(user_id, kind, title, body, dedupe_key) values (_user_id, 'approval', 'Access ' || _status::text, coalesce(_note, 'Your SLYK access status changed.'), 'approval:' || _status::text || ':' || extract(epoch from now())::text);
  insert into public.audit_logs(actor_id, action, target_type, target_id, details) values (auth.uid(), 'approval_changed', 'user', _user_id::text, jsonb_build_object('status', _status, 'note', _note));
end $$;
revoke execute on function public.owner_set_approval(uuid, public.approval_status, text) from public, anon; grant execute on function public.owner_set_approval(uuid, public.approval_status, text) to authenticated;

create or replace function public.owner_emergency_stop(_enabled boolean) returns void language plpgsql security definer set search_path=public as $$
begin
  if not public.has_role(auth.uid(),'owner') then raise exception 'Forbidden'; end if;
  update public.platform_settings set emergency_stop=_enabled, live_trading_enabled=false, updated_by=auth.uid(), updated_at=now() where id;
  if _enabled then update public.bot_instances set status='emergency_stopped', updated_at=now(); end if;
  insert into public.audit_logs(actor_id, action, target_type, details) values (auth.uid(), case when _enabled then 'emergency_stop_enabled' else 'emergency_stop_cleared' end, 'platform', '{}');
end $$;
revoke execute on function public.owner_emergency_stop(boolean) from public, anon; grant execute on function public.owner_emergency_stop(boolean) to authenticated;

create or replace function public.authorize_trading(_account_id uuid, _authorized boolean) returns void language plpgsql security definer set search_path=public as $$
begin
  update public.trading_accounts set trading_authorized=_authorized, authorized_at=case when _authorized then now() else null end, updated_at=now() where id=_account_id and user_id=auth.uid();
  if not found then raise exception 'Account not found'; end if;
  if not _authorized then update public.bot_instances set status='stopped', updated_at=now() where trading_account_id=_account_id; end if;
  insert into public.audit_logs(actor_id, action, target_type, target_id, details) values (auth.uid(), 'trading_authorization_changed', 'trading_account', _account_id::text, jsonb_build_object('authorized', _authorized));
end $$;
revoke execute on function public.authorize_trading(uuid, boolean) from public, anon; grant execute on function public.authorize_trading(uuid, boolean) to authenticated;

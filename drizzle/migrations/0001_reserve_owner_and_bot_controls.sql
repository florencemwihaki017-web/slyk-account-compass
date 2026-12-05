create table public.owner_identity (id boolean primary key default true check(id), email text not null unique);
grant all on public.owner_identity to service_role;
alter table public.owner_identity enable row level security;
insert into public.owner_identity(email) values ('rozaine049@gmail.com');
create unique index sole_platform_owner on public.user_roles(role) where role='owner';
create or replace function public.assign_verified_owner() returns trigger language plpgsql security definer set search_path=public as $$ begin
if new.email_confirmed_at is not null and lower(new.email) = (select email from public.owner_identity where id) then
insert into public.user_roles(user_id,role) values(new.id,'owner') on conflict do nothing;
end if; return new; end $$;
create trigger assign_owner_after_confirmation after insert or update of email_confirmed_at on auth.users for each row execute function public.assign_verified_owner();
revoke update on public.trading_accounts from authenticated;
revoke update on public.notifications from authenticated;
grant update(read_at) on public.notifications to authenticated;
create or replace function public.create_account_bot() returns trigger language plpgsql security definer set search_path=public as $$ begin insert into public.bot_instances(user_id,trading_account_id) values(new.user_id,new.id); return new; end $$;
create trigger create_bot_after_account after insert on public.trading_accounts for each row execute function public.create_account_bot();
create or replace function public.set_bot_status(_bot_id uuid, _status public.bot_status) returns void language plpgsql security definer set search_path=public as $$
declare b public.bot_instances; a public.trading_accounts; p public.platform_settings; s public.approval_status;
begin
select * into b from public.bot_instances where id=_bot_id for update;
if b.id is null or (b.user_id<>auth.uid() and not public.has_role(auth.uid(),'owner')) then raise exception 'Forbidden'; end if;
if _status not in ('active','paused','stopped') then raise exception 'Invalid state'; end if;
select * into a from public.trading_accounts where id=b.trading_account_id;
select * into p from public.platform_settings where id;
select status into s from public.user_approvals where user_id=b.user_id;
if _status='active' then
if s<>'approved' then raise exception 'Owner approval required'; end if;
if a.connection_status<>'connected' or a.last_heartbeat_at is null or a.last_heartbeat_at < now()-interval '60 seconds' then raise exception 'MT5 connection is not ready'; end if;
if not a.trading_authorized then raise exception 'Explicit trading authorization required'; end if;
if p.emergency_stop or b.owner_disabled then raise exception 'Trading is stopped by the owner'; end if;
if a.mode='live' and not p.live_trading_enabled then raise exception 'Live trading is disabled'; end if;
end if;
update public.bot_instances set status=_status,updated_at=now() where id=_bot_id;
insert into public.audit_logs(actor_id,action,target_type,target_id,details) values(auth.uid(),'bot_status_changed','bot',_bot_id::text,jsonb_build_object('status',_status));
insert into public.notifications(user_id,kind,title,body) values(b.user_id,'bot','Bot '||_status::text,'Your bot status was updated.');
end $$;
revoke execute on function public.set_bot_status(uuid,public.bot_status) from public,anon;
grant execute on function public.set_bot_status(uuid,public.bot_status) to authenticated;
create or replace function public.reject_audit_mutation() returns trigger language plpgsql set search_path=public as $$ begin raise exception 'Audit records cannot be changed'; end $$;
create trigger audit_immutable before update or delete on public.audit_logs for each row execute function public.reject_audit_mutation();
create or replace function public.validate_account_owner() returns trigger language plpgsql set search_path=public as $$ begin
if not exists(select 1 from public.trading_accounts where id=new.trading_account_id and user_id=new.user_id) then raise exception 'Account ownership mismatch'; end if;
return new; end $$;
do $$ declare t text; begin foreach t in array array['bot_instances','ai_decisions','execution_commands','trade_events','open_positions','account_snapshots'] loop execute format('create trigger account_ownership_guard before insert or update on public.%I for each row execute function public.validate_account_owner()',t); end loop; end $$;

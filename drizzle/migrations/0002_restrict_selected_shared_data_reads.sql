alter policy "auth read settings" on public.platform_settings to authenticated using (public.has_role(auth.uid(), 'owner'));
alter policy "auth read strategies" on public.strategy_versions to authenticated using (public.has_role(auth.uid(), 'owner'));
alter policy "auth read observations" on public.market_observations to authenticated using (
 public.has_role(auth.uid(), 'owner') or exists (
  select 1 from public.ai_decisions d
  where d.market_observation_id = market_observations.id and d.user_id = auth.uid()
 )
);
create or replace function public.get_account_safety_settings()
returns table (live_trading_enabled boolean, emergency_stop boolean, max_positions_per_symbol integer, max_lot numeric)
language plpgsql stable security definer set search_path = '' as $$
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
 return query select p.live_trading_enabled, p.emergency_stop, p.max_positions_per_symbol, p.max_lot from public.platform_settings p where p.id = true;
end $$;
revoke all on function public.get_account_safety_settings() from public, anon;
grant execute on function public.get_account_safety_settings() to authenticated;
comment on function public.get_account_safety_settings() is 'Authenticated read-only projection of four non-secret safety fields; never exposes provider, strategy or administrative metadata.';
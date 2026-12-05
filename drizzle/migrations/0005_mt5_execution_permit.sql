CREATE OR REPLACE FUNCTION public.mt5_execution_permit(_key_hash text,_command_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT EXISTS(SELECT 1 FROM public.mt5_terminals t JOIN public.trading_accounts a ON a.id=t.account_id JOIN public.bot_instances b ON b.trading_account_id=a.id JOIN public.execution_commands c ON c.trading_account_id=a.id CROSS JOIN public.platform_settings p
 WHERE t.key_hash=_key_hash AND NOT t.revoked AND t.terminal_ready AND t.execution_verified AND t.last_seen_at>now()-interval '60 seconds'
 AND a.trading_authorized AND a.mode='demo' AND b.status='active' AND NOT b.owner_disabled AND NOT p.emergency_stop
 AND c.id=_command_id AND c.status='dispatched' AND c.mode='demo' AND c.expires_at>now());
$$;
REVOKE EXECUTE ON FUNCTION public.mt5_execution_permit(text,uuid) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.mt5_execution_permit(text,uuid) TO service_role;
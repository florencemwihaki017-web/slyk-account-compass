REVOKE ALL ON TABLE public.mt5_terminals FROM public,anon,authenticated;
GRANT SELECT(account_id,user_id,revoked,last_seen_at,observed_bot_status,terminal_ready,execution_verified,last_error,paired_at) ON public.mt5_terminals TO authenticated;
GRANT ALL ON public.mt5_terminals TO service_role;
REVOKE ALL ON TABLE public.mt5_deals FROM public,anon,authenticated;
GRANT SELECT ON public.mt5_deals TO authenticated;
GRANT ALL ON public.mt5_deals TO service_role;
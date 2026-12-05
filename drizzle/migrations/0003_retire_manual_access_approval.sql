CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  INSERT INTO public.profiles(id, display_name) VALUES (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email,'@',1)));
  INSERT INTO public.user_roles(user_id, role) VALUES (new.id, 'user');
  INSERT INTO public.notification_preferences(user_id) VALUES (new.id);
  RETURN new;
END $$;
COMMENT ON TABLE public.user_approvals IS 'DEPRECATED: historical manual approval records retained; workspace access and trading no longer depend on approval.';
CREATE OR REPLACE FUNCTION public.request_access() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN RAISE EXCEPTION 'Manual approval workflow is retired'; END $$;
CREATE OR REPLACE FUNCTION public.owner_set_approval(_user_id uuid, _status public.approval_status, _note text DEFAULT null) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN RAISE EXCEPTION 'Manual approval workflow is retired'; END $$;
REVOKE EXECUTE ON FUNCTION public.request_access() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.owner_set_approval(uuid, public.approval_status, text) FROM public, anon, authenticated;
CREATE OR REPLACE FUNCTION public.set_bot_status(_bot_id uuid, _status public.bot_status) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE b public.bot_instances; a public.trading_accounts; p public.platform_settings;
BEGIN
SELECT * INTO b FROM public.bot_instances WHERE id=_bot_id FOR UPDATE;
IF auth.uid() IS NULL OR b.id IS NULL OR (b.user_id<>auth.uid() AND NOT public.has_role(auth.uid(),'owner')) THEN RAISE EXCEPTION 'Forbidden'; END IF;
IF _status NOT IN ('active','paused','stopped') THEN RAISE EXCEPTION 'Invalid state'; END IF;
SELECT * INTO a FROM public.trading_accounts WHERE id=b.trading_account_id;
SELECT * INTO p FROM public.platform_settings WHERE id;
IF _status='active' THEN
IF a.connection_status<>'connected' OR a.last_heartbeat_at IS NULL OR a.last_heartbeat_at < now()-interval '60 seconds' THEN RAISE EXCEPTION 'MT5 connection is not ready'; END IF;
IF NOT a.trading_authorized THEN RAISE EXCEPTION 'Explicit trading authorization required'; END IF;
IF p.emergency_stop OR b.owner_disabled THEN RAISE EXCEPTION 'Trading is stopped by the owner'; END IF;
IF a.mode='live' AND NOT p.live_trading_enabled THEN RAISE EXCEPTION 'Live trading is disabled'; END IF;
END IF;
UPDATE public.bot_instances SET status=_status,updated_at=now() WHERE id=_bot_id;
INSERT INTO public.audit_logs(actor_id,action,target_type,target_id,details) VALUES(auth.uid(),'bot_status_changed','bot',_bot_id::text,jsonb_build_object('status',_status));
INSERT INTO public.notifications(user_id,kind,title,body) VALUES(b.user_id,'bot','Bot '||_status::text,'Your bot status was updated.');
END $$;
REVOKE EXECUTE ON FUNCTION public.set_bot_status(uuid,public.bot_status) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.set_bot_status(uuid,public.bot_status) TO authenticated;
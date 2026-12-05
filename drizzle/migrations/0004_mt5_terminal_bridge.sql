CREATE TABLE public.mt5_terminals (
 account_id uuid PRIMARY KEY REFERENCES public.trading_accounts(id) ON DELETE CASCADE,
 user_id uuid NOT NULL, login_hash text NOT NULL CHECK(length(login_hash)=64),
 key_hash text NOT NULL UNIQUE CHECK(length(key_hash)=64), revoked boolean NOT NULL DEFAULT false,
 last_sequence bigint NOT NULL DEFAULT 0, last_seen_at timestamptz,
 observed_bot_status text NOT NULL DEFAULT 'stopped', terminal_ready boolean NOT NULL DEFAULT false,
 execution_verified boolean NOT NULL DEFAULT false, last_error text,
 paired_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT(account_id,user_id,revoked,last_seen_at,observed_bot_status,terminal_ready,execution_verified,last_error,paired_at) ON public.mt5_terminals TO authenticated;
GRANT ALL ON public.mt5_terminals TO service_role;
ALTER TABLE public.mt5_terminals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own terminal status" ON public.mt5_terminals FOR SELECT TO authenticated USING(user_id=auth.uid() OR public.has_role(auth.uid(),'owner'));
CREATE TABLE public.mt5_deals (
 account_id uuid NOT NULL REFERENCES public.trading_accounts(id) ON DELETE CASCADE, user_id uuid NOT NULL,
 ticket text NOT NULL, position_ticket text NOT NULL, symbol text NOT NULL, side text NOT NULL,
 entry_kind text NOT NULL, volume numeric NOT NULL, price numeric NOT NULL, profit numeric NOT NULL,
 commission numeric NOT NULL, swap numeric NOT NULL, executed_at timestamptz NOT NULL,
 PRIMARY KEY(account_id,ticket)
);
GRANT SELECT ON public.mt5_deals TO authenticated;
GRANT ALL ON public.mt5_deals TO service_role;
ALTER TABLE public.mt5_deals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own MT5 deal history" ON public.mt5_deals FOR SELECT TO authenticated USING(user_id=auth.uid() OR public.has_role(auth.uid(),'owner'));
ALTER TABLE public.execution_commands ADD COLUMN expires_at timestamptz DEFAULT (now()+interval '30 seconds');
ALTER TABLE public.execution_commands ADD COLUMN dispatched_at timestamptz;
CREATE OR REPLACE FUNCTION public.pair_mt5_terminal(_account_id uuid,_login_hash text,_key_hash text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT EXISTS(SELECT 1 FROM public.trading_accounts WHERE id=_account_id AND user_id=auth.uid()) THEN RAISE EXCEPTION 'Account not found'; END IF;
 IF _login_hash !~ '^[a-f0-9]{64}$' OR _key_hash !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'Invalid pairing'; END IF;
 INSERT INTO public.mt5_terminals(account_id,user_id,login_hash,key_hash) VALUES(_account_id,auth.uid(),_login_hash,_key_hash)
 ON CONFLICT(account_id) DO UPDATE SET login_hash=_login_hash,key_hash=_key_hash,revoked=false,last_sequence=0,last_seen_at=null,terminal_ready=false,observed_bot_status='stopped',execution_verified=false,last_error=null,paired_at=now();
 UPDATE public.trading_accounts SET connection_status='not_ready',trading_authorized=false,last_heartbeat_at=null,updated_at=now() WHERE id=_account_id;
 UPDATE public.bot_instances SET status='stopped',updated_at=now() WHERE trading_account_id=_account_id;
 UPDATE public.execution_commands SET status='cancelled' WHERE trading_account_id=_account_id AND status='queued';
 INSERT INTO public.audit_logs(actor_id,action,target_type,target_id) VALUES(auth.uid(),'terminal_paired','trading_account',_account_id::text);
END $$;
REVOKE EXECUTE ON FUNCTION public.pair_mt5_terminal(uuid,text,text) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.pair_mt5_terminal(uuid,text,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.disconnect_mt5_terminal(_account_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT EXISTS(SELECT 1 FROM public.trading_accounts WHERE id=_account_id AND user_id=auth.uid()) THEN RAISE EXCEPTION 'Account not found'; END IF;
 UPDATE public.mt5_terminals SET revoked=true,terminal_ready=false,observed_bot_status='stopped' WHERE account_id=_account_id;
 UPDATE public.trading_accounts SET connection_status='not_ready',trading_authorized=false,last_heartbeat_at=null,updated_at=now() WHERE id=_account_id;
 UPDATE public.bot_instances SET status='stopped',updated_at=now() WHERE trading_account_id=_account_id;
 UPDATE public.execution_commands SET status='cancelled' WHERE trading_account_id=_account_id AND status='queued';
 INSERT INTO public.audit_logs(actor_id,action,target_type,target_id) VALUES(auth.uid(),'terminal_disconnected','trading_account',_account_id::text);
END $$;
REVOKE EXECUTE ON FUNCTION public.disconnect_mt5_terminal(uuid) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.disconnect_mt5_terminal(uuid) TO authenticated;
CREATE OR REPLACE FUNCTION public.mt5_exchange(_key_hash text,_payload jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE t public.mt5_terminals; a public.trading_accounts; b public.bot_instances; p public.platform_settings; r jsonb; c public.execution_commands; allowed boolean; ready boolean;
BEGIN
 SELECT * INTO t FROM public.mt5_terminals WHERE key_hash=_key_hash AND NOT revoked FOR UPDATE;
 IF t.account_id IS NULL THEN RAISE EXCEPTION 'Invalid terminal credential'; END IF;
 SELECT * INTO a FROM public.trading_accounts WHERE id=t.account_id FOR UPDATE;
 SELECT * INTO b FROM public.bot_instances WHERE trading_account_id=t.account_id FOR UPDATE;
 SELECT * INTO p FROM public.platform_settings WHERE id;
 IF _payload->>'login_hash'<>t.login_hash OR _payload->>'server'<>a.server_name OR _payload->>'mode'<>a.mode::text THEN RAISE EXCEPTION 'Terminal account mismatch'; END IF;
 IF (_payload->>'sequence')::bigint<=t.last_sequence THEN RAISE EXCEPTION 'Stale terminal message'; END IF;
 ready:=(_payload->>'connected')::boolean AND (_payload->>'trade_allowed')::boolean;
 UPDATE public.mt5_terminals SET last_sequence=(_payload->>'sequence')::bigint,last_seen_at=now(),terminal_ready=ready,observed_bot_status=CASE WHEN ready THEN _payload->>'operating_state' ELSE 'stopped' END,last_error=CASE WHEN ready THEN null ELSE 'MT5 connection or Algo Trading is unavailable' END WHERE account_id=a.id;
 UPDATE public.trading_accounts SET connection_status=CASE WHEN ready THEN 'connected'::public.connection_status ELSE 'not_ready'::public.connection_status END,last_heartbeat_at=CASE WHEN ready THEN now() ELSE null END,updated_at=now() WHERE id=a.id;
 IF NOT ready THEN UPDATE public.bot_instances SET status='stopped',updated_at=now() WHERE id=b.id; b.status:='stopped'; END IF;
 IF (_payload->>'connected')::boolean THEN
  IF NOT EXISTS(SELECT 1 FROM public.account_snapshots WHERE trading_account_id=a.id AND created_at>now()-interval '60 seconds') THEN
   INSERT INTO public.account_snapshots(user_id,trading_account_id,balance,equity,floating_pl,closed_pl_today,free_margin,used_margin,currency,mode,confirmed_at)
   VALUES(a.user_id,a.id,(_payload->'account'->>'balance')::numeric,(_payload->'account'->>'equity')::numeric,(_payload->'account'->>'floating_pl')::numeric,(_payload->'account'->>'closed_pl_today')::numeric,(_payload->'account'->>'free_margin')::numeric,(_payload->'account'->>'used_margin')::numeric,_payload->'account'->>'currency',a.mode,now());
  END IF;
  DELETE FROM public.open_positions WHERE trading_account_id=a.id;
  FOR r IN SELECT value FROM jsonb_array_elements(_payload->'positions') LOOP
   INSERT INTO public.open_positions(user_id,trading_account_id,ticket,symbol,side,volume,entry_price,current_price,stop_loss,take_profit,profit,mode,confirmed_at)
   VALUES(a.user_id,a.id,r->>'ticket',r->>'symbol',r->>'side',(r->>'volume')::numeric,(r->>'entry_price')::numeric,(r->>'current_price')::numeric,nullif((r->>'stop_loss')::numeric,0),nullif((r->>'take_profit')::numeric,0),(r->>'profit')::numeric,a.mode,now());
  END LOOP;
  FOR r IN SELECT value FROM jsonb_array_elements(_payload->'deals') LOOP
   INSERT INTO public.mt5_deals(account_id,user_id,ticket,position_ticket,symbol,side,entry_kind,volume,price,profit,commission,swap,executed_at)
   VALUES(a.id,a.user_id,r->>'ticket',r->>'position_ticket',r->>'symbol',r->>'side',r->>'entry_kind',(r->>'volume')::numeric,(r->>'price')::numeric,(r->>'profit')::numeric,(r->>'commission')::numeric,(r->>'swap')::numeric,to_timestamp((r->>'time')::double precision)) ON CONFLICT(account_id,ticket) DO NOTHING;
  END LOOP;
 END IF;
 FOR r IN SELECT value FROM jsonb_array_elements(_payload->'results') LOOP
  SELECT * INTO c FROM public.execution_commands WHERE id=(r->>'command_id')::uuid AND trading_account_id=a.id AND status='dispatched' FOR UPDATE;
  IF c.id IS NOT NULL THEN
   UPDATE public.execution_commands SET status=r->>'status' WHERE id=c.id;
   INSERT INTO public.execution_responses(command_id,user_id,response) VALUES(c.id,a.user_id,r);
   INSERT INTO public.trade_events(user_id,trading_account_id,event_type,ticket,payload,mode,broker_confirmed) VALUES(a.user_id,a.id,r->>'status',r->>'ticket',r,a.mode,r->>'status'='confirmed');
  END IF;
 END LOOP;
 allowed:=ready AND t.execution_verified AND a.mode='demo' AND a.trading_authorized AND b.status='active' AND NOT b.owner_disabled AND NOT p.emergency_stop;
 UPDATE public.execution_commands SET status='cancelled' WHERE trading_account_id=a.id AND status='queued' AND (NOT allowed OR expires_at<=now());
 c.id:=null;
 IF allowed THEN
  SELECT * INTO c FROM public.execution_commands WHERE trading_account_id=a.id AND mode='demo' AND status='queued' AND expires_at>now() ORDER BY created_at LIMIT 1 FOR UPDATE;
  IF c.id IS NOT NULL THEN UPDATE public.execution_commands SET status='dispatched',dispatched_at=now() WHERE id=c.id; END IF;
 END IF;
 RETURN jsonb_build_object('desired_state',CASE WHEN allowed THEN 'active' WHEN b.status='paused' THEN 'paused' ELSE 'stopped' END,'execution_enabled',allowed,'command',CASE WHEN c.id IS NULL THEN null ELSE jsonb_build_object('id',c.id,'payload',c.command,'expires_at',extract(epoch FROM c.expires_at)) END);
END $$;
REVOKE EXECUTE ON FUNCTION public.mt5_exchange(text,jsonb) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.mt5_exchange(text,jsonb) TO service_role;
CREATE OR REPLACE FUNCTION public.set_bot_status(_bot_id uuid,_status public.bot_status) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE b public.bot_instances; a public.trading_accounts; p public.platform_settings; t public.mt5_terminals;
BEGIN
 SELECT * INTO b FROM public.bot_instances WHERE id=_bot_id FOR UPDATE;
 IF auth.uid() IS NULL OR b.id IS NULL OR (b.user_id<>auth.uid() AND NOT public.has_role(auth.uid(),'owner')) THEN RAISE EXCEPTION 'Forbidden'; END IF;
 IF _status NOT IN ('active','paused','stopped') THEN RAISE EXCEPTION 'Invalid state'; END IF;
 SELECT * INTO a FROM public.trading_accounts WHERE id=b.trading_account_id;
 SELECT * INTO p FROM public.platform_settings WHERE id;
 SELECT * INTO t FROM public.mt5_terminals WHERE account_id=a.id;
 IF _status='active' THEN
  IF a.connection_status<>'connected' OR a.last_heartbeat_at IS NULL OR a.last_heartbeat_at<now()-interval '60 seconds' THEN RAISE EXCEPTION 'MT5 connection is not ready'; END IF;
  IF t.account_id IS NULL OR t.revoked OR NOT t.terminal_ready OR NOT t.execution_verified THEN RAISE EXCEPTION 'MT5 demo execution has not been verified'; END IF;
  IF NOT a.trading_authorized THEN RAISE EXCEPTION 'Explicit trading authorization required'; END IF;
  IF p.emergency_stop OR b.owner_disabled THEN RAISE EXCEPTION 'Trading is stopped by the owner'; END IF;
  IF a.mode<>'demo' THEN RAISE EXCEPTION 'Live trading is disabled'; END IF;
 END IF;
 UPDATE public.bot_instances SET status=_status,updated_at=now() WHERE id=_bot_id;
 IF _status<>'active' THEN UPDATE public.execution_commands SET status='cancelled' WHERE trading_account_id=a.id AND status='queued'; END IF;
 INSERT INTO public.audit_logs(actor_id,action,target_type,target_id,details) VALUES(auth.uid(),'bot_status_changed','bot',_bot_id::text,jsonb_build_object('status',_status));
 INSERT INTO public.notifications(user_id,kind,title,body) VALUES(b.user_id,'bot','Bot '||_status::text,'New instructions are blocked when stopped. Existing MT5 positions are unchanged.');
END $$;
REVOKE EXECUTE ON FUNCTION public.set_bot_status(uuid,public.bot_status) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.set_bot_status(uuid,public.bot_status) TO authenticated;
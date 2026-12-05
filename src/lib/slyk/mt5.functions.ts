import {createServerFn} from '@tanstack/react-start';
import {requireSupabaseAuth} from '@/integrations/supabase/auth-middleware';
import {z} from 'zod';
export const pairTerminal=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({accountId:z.string().uuid(),login:z.string().regex(/^\d{4,20}$/)})).handler(async({context,data})=>{
 const hex=(bytes:Uint8Array)=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
 const digest=async(s:string)=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))));
 const key=hex(crypto.getRandomValues(new Uint8Array(32)));
 const {error}=await context.supabase.rpc('pair_mt5_terminal',{_account_id:data.accountId,_login_hash:await digest(data.login),_key_hash:await digest(key)});
 if(error)throw new Error('Terminal pairing failed. Check that this is your account.');
 return {key};
});
export const disconnectTerminal=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({accountId:z.string().uuid()})).handler(async({context,data})=>{
 const {error}=await context.supabase.rpc('disconnect_mt5_terminal',{_account_id:data.accountId});
 if(error)throw new Error('Unable to disconnect this account.');return {ok:true};
});

import {createFileRoute} from '@tanstack/react-router';
import {terminalMessageSchema,encodeExchangeReply} from '@/lib/slyk/mt5-protocol';
export const Route=createFileRoute('/api/public/mt5/exchange')({server:{handlers:{POST:async({request})=>{
 const key=request.headers.get('authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
 if(!key)return new Response('Unauthorized',{status:401});
 const raw=await request.text();if(raw.length>512000)return new Response('Message too large',{status:413});
 let value:unknown;try{value=JSON.parse(raw);}catch{return new Response('Invalid message',{status:400});}
 const parsed=terminalMessageSchema.safeParse(value);if(!parsed.success)return new Response('Invalid terminal message',{status:400});
 const hash=async(s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
 // Privileged machine-auth boundary: the RPC verifies the hashed credential and account identity BEFORE writing any rows.
 const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
 const {login,...payload}=parsed.data;
 const {data,error}=await supabaseAdmin.rpc('mt5_exchange',{_key_hash:await hash(key),_payload:{...payload,login_hash:await hash(login)}});
 if(error)return new Response(error.message.includes('Stale')?'Stale terminal message':error.message.includes('mismatch')?'Terminal account mismatch':'Terminal exchange denied',{status:403});
 try{return new Response(encodeExchangeReply(data),{headers:{'Content-Type':'text/plain','Cache-Control':'no-store'}});}catch{return new Response('Invalid instruction; execution blocked',{status:503});}
}}}});

import {createFileRoute} from '@tanstack/react-router';
import {z} from 'zod';
export const Route=createFileRoute('/api/public/mt5/permit')({server:{handlers:{POST:async({request})=>{
 const key=request.headers.get('authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];if(!key)return new Response('Unauthorized',{status:401});
 const raw=await request.text();if(raw.length>256)return new Response('Invalid request',{status:400});
 let input:unknown;try{input=JSON.parse(raw);}catch{return new Response('Invalid request',{status:400});}
 const parsed=z.object({command_id:z.string().uuid()}).strict().safeParse(input);if(!parsed.success)return new Response('Invalid request',{status:400});
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key))),b=>b.toString(16).padStart(2,'0')).join('');
 const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
 const {data,error}=await supabaseAdmin.rpc('mt5_execution_permit',{_key_hash:hash,_command_id:parsed.data.command_id});
 return new Response(!error&&data?'PERMIT':'DENIED',{status:!error&&data?200:403,headers:{'Cache-Control':'no-store'}});
}}}});

import { z } from 'zod';
const finite = z.number().finite();
const ticket = z.string().regex(/^\d{1,24}$/);
const symbol = z.string().min(1).max(64).regex(/^[A-Za-z0-9._#-]+$/);
export const terminalMessageSchema = z.object({
 login: z.string().regex(/^\d{4,20}$/), server: z.string().min(3).max(100),
 mode: z.enum(['demo','live']), sequence: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
 connected: z.boolean(), trade_allowed: z.boolean(), operating_state: z.enum(['active','paused','stopped']),
 account: z.object({balance:finite,equity:finite,floating_pl:finite,closed_pl_today:finite,free_margin:finite,used_margin:finite,currency:z.string().regex(/^[A-Z]{3,8}$/)}).strict(),
 positions: z.array(z.object({ticket,symbol,side:z.enum(['BUY','SELL']),volume:finite.positive(),entry_price:finite.positive(),current_price:finite.positive(),stop_loss:finite.nonnegative(),take_profit:finite.nonnegative(),profit:finite}).strict()).max(2000),
 deals:z.array(z.object({ticket,position_ticket:ticket,symbol,side:z.enum(['BUY','SELL']),entry_kind:z.enum(['IN','OUT','INOUT','OUT_BY']),volume:finite.positive(),price:finite.positive(),profit:finite,commission:finite,swap:finite,time:z.number().int().positive()}).strict()).max(1000),
 results:z.array(z.object({command_id:z.string().uuid(),status:z.enum(['confirmed','rejected','uncertain']),ticket:ticket,price:finite.nonnegative(),retcode:z.number().int().nonnegative(),error:z.string().max(300)}).strict().refine(r=>r.status!=='confirmed'||(r.ticket!=='0'&&r.price>0),'Confirmation requires an MT5 ticket and execution price')).max(100),
}).strict();
export const instructionSchema=z.object({action:z.enum(['BUY','SELL','MODIFY','CLOSE','TRAIL']),symbol:z.string().regex(/^XAUUSD[A-Za-z0-9._-]*$/),volume:finite.positive().max(.01),stop_loss:finite.positive(),take_profit:finite.nonnegative(),ticket:ticket.default('0')}).strict();
export const exchangeReplySchema=z.object({desired_state:z.enum(['active','paused','stopped']),execution_enabled:z.boolean(),command:z.object({id:z.string().uuid(),payload:instructionSchema,expires_at:finite.positive()}).nullable()});
export function encodeExchangeReply(value:unknown):string {
 const r=exchangeReplySchema.parse(value);
 let text=`SLYK1\nCONTROL|${r.desired_state}|${r.execution_enabled?'1':'0'}\n`;
 if(r.command&&r.execution_enabled&&r.desired_state==='active'){
  const c=r.command,p=c.payload;
  text+=`CMD|${c.id}|${p.action}|${p.symbol}|${p.volume}|${p.stop_loss}|${p.take_profit}|${p.ticket}|${Math.floor(c.expires_at)}\n`;
 }
 return text;
}
export function terminalIsFresh(t:{revoked:boolean;terminal_ready:boolean;last_seen_at:string|null}|undefined,now=Date.now()){
 if(!t||t.revoked||!t.terminal_ready||!t.last_seen_at)return false;
 const age=now-Date.parse(t.last_seen_at);return Number.isFinite(age)&&age>=0&&age<=60000;
}
export function operatingStatus(requested:string|undefined,t:({observed_bot_status:string;revoked:boolean;terminal_ready:boolean;last_seen_at:string|null})|undefined,now=Date.now()){
 if(!terminalIsFresh(t,now))return 'Disconnected';
 if(requested==='active')return t?.observed_bot_status==='active'?'Active':'Starting';
 if(t?.observed_bot_status==='active')return 'Stopping';
 return requested==='paused'?'Paused':'Stopped';
}

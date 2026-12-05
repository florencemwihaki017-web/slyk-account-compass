import {describe,it,expect} from 'vitest';
import {encodeExchangeReply,operatingStatus,terminalMessageSchema,terminalIsFresh} from './mt5-protocol';
const now=Date.parse('2026-12-05T02:00:00Z');
const terminal={revoked:false,terminal_ready:true,last_seen_at:'2026-12-05T02:00:00Z',observed_bot_status:'active'};
describe('MT5 source-of-truth controls',()=>{
 it('never displays active for a disconnected terminal',()=>expect(operatingStatus('active',{...terminal,terminal_ready:false},now)).toBe('Disconnected'));
 it('requires EA operating-state acknowledgement',()=>expect(operatingStatus('active',{...terminal,observed_bot_status:'stopped'},now)).toBe('Starting'));
 it('rejects an expired 61-second heartbeat',()=>expect(terminalIsFresh(terminal,now+61000)).toBe(false));
 it('does not send commands while stopped',()=>expect(encodeExchangeReply({desired_state:'stopped',execution_enabled:false,command:null})).toBe('SLYK1\nCONTROL|stopped|0\n'));
 it('does not send a claimed instruction without permission',()=>expect(encodeExchangeReply({desired_state:'stopped',execution_enabled:false,command:{id:'66b0908e-a65d-4d32-8576-ec892d8b6d1f',payload:{action:'BUY',symbol:'XAUUSD',volume:.01,stop_loss:2500,take_profit:2600,ticket:'0'},expires_at:1796436000}})).not.toContain('CMD|'));
 it('rejects simulated terminal accounts',()=>expect(terminalMessageSchema.safeParse({mode:'simulation'}).success).toBe(false));
});

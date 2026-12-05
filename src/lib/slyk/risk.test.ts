import { describe,it,expect } from 'vitest';
import { tradingBlock, targetProfit, validateVolume, trailingIsMonotonic,isFresh,type TradingGate } from './risk';
const valid:TradingGate={approved:true,connected:true,authorized:true,active:true,emergencyStop:false,stale:false,mode:'demo',liveEnabled:false};
describe('mandatory trading gates',()=>{
 it('requires owner approval',()=>expect(tradingBlock({...valid,approved:false})).toBe('Owner approval required'));
 it('requires verified connection',()=>expect(tradingBlock({...valid,connected:false})).toBe('Fresh, verified MT5 connection required'));
 it('requires explicit trading authorization',()=>expect(tradingBlock({...valid,authorized:false})).toBe('Explicit trading authorization required'));
 it('requires an active bot',()=>expect(tradingBlock({...valid,active:false})).toBe('Bot is not active'));
 it('blocks all trading on emergency stop',()=>expect(tradingBlock({...valid,emergencyStop:true})).toBe('Emergency stop is active'));
 it('does not enable live trading by default',()=>expect(tradingBlock({...valid,mode:'live'})).toBe('Live trading is disabled'));
 it('rejects stale broker data',()=>expect(tradingBlock({...valid,stale:true})).not.toBeNull());
 it('allows a fully authorized demo gate',()=>expect(tradingBlock(valid)).toBeNull());
});
describe('profit target basis',()=>{
 it('uses only closed realized profit for realized targets',()=>expect(targetProfit(12,5,'realized')).toBe(12));
 it('includes floating P/L only for total targets',()=>expect(targetProfit(12,-5,'total')).toBe(7));
});
describe('broker volume validation',()=>{
 it('never raises an invalid lot size to minimum',()=>expect(validateVolume(0.001,0.01,10,0.01)).toBe(false));
 it('rejects invalid volume steps',()=>expect(validateVolume(0.015,0.01,10,0.01)).toBe(false));
});
describe('monotonic trailing stops',()=>{
 it('BUY stop can only move upward',()=>{expect(trailingIsMonotonic('BUY',2600,2601)).toBe(true);expect(trailingIsMonotonic('BUY',2600,2599)).toBe(false);});
 it('SELL stop can only move downward',()=>{expect(trailingIsMonotonic('SELL',2600,2599)).toBe(true);expect(trailingIsMonotonic('SELL',2600,2601)).toBe(false);});
});
describe('confirmed account data',()=>{
 it('marks disconnected or missing data as not fresh',()=>expect(isFresh(null)).toBe(false));
 it('rejects a heartbeat older than 60 seconds',()=>expect(isFresh('2026-12-05T00:00:00Z',Date.parse('2026-12-05T00:01:01Z'))).toBe(false));
});

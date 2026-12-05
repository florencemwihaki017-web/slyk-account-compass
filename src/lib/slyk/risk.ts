export type TradingGate = { approved: boolean; connected: boolean; authorized: boolean; active: boolean; emergencyStop: boolean; stale: boolean; mode: 'demo' | 'simulation' | 'live'; liveEnabled: boolean };
export function tradingBlock(g: TradingGate): string | null {
  if (g.emergencyStop) return 'Emergency stop is active';
  if (!g.approved) return 'Owner approval required';
  if (!g.connected || g.stale) return 'Fresh, verified MT5 connection required';
  if (!g.authorized) return 'Explicit trading authorization required';
  if (!g.active) return 'Bot is not active';
  if (g.mode === 'live' && !g.liveEnabled) return 'Live trading is disabled';
  return null;
}
export function targetProfit(realized: number, floating: number, basis: 'realized' | 'total') { return basis === 'realized' ? realized : realized + floating; }
export function isFresh(confirmedAt: string | null, now = Date.now()) { if (!confirmedAt) return false; const age = now - Date.parse(confirmedAt); return Number.isFinite(age) && age >= 0 && age <= 60_000; }
export function validateVolume(volume: number, min: number, max: number, step: number) { return Number.isFinite(volume) && step > 0 && volume >= min && volume <= max && Math.abs(volume / step - Math.round(volume / step)) < 1e-8; }
export function trailingIsMonotonic(side: 'BUY' | 'SELL', current: number | null, next: number) { return next > 0 && (current === null || (side === 'BUY' ? next >= current : next <= current)); }

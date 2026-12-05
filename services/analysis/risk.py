"""Pure, deterministic pre-execution checks. Brokers are always authoritative."""
import math
from .contracts import Action, Decision, Market, Permission

def rejection(decision: Decision, permission: Permission, market: Market, volume: float,
              stop_loss: float, open_positions: int, now: float, max_positions: int = 1,
              max_volume: float = 0.01, max_spread: float = 1.0) -> str | None:
    if decision.action == Action.WAIT:
        return "WAIT is not executable"
    if permission.emergency_stop:
        return "Emergency stop"
    if not all((permission.approved, permission.authorized, permission.active, permission.connected)):
        return "Approval, authorization, active bot and connected account required"
    if permission.mode not in ("demo", "simulation", "live") or (permission.mode == "live" and not permission.live_enabled):
        return "Trading mode not authorized"
    if not market.symbol.startswith("XAUUSD"):
        return "Only XAUUSD is supported"
    if not market.complete or not 0 <= now - market.observed_at <= 60:
        return "Stale or incomplete market data"
    values = (market.bid, market.ask, market.tick_size, market.volume_min, market.volume_max,
              market.volume_step, market.stop_distance, market.freeze_distance,
              market.margin_required, market.free_margin, volume, stop_loss)
    if not all(math.isfinite(x) for x in values):
        return "Abnormal numerical data"
    if market.tick_size <= 0 or market.volume_step <= 0 or market.bid <= 0 or market.ask < market.bid:
        return "Invalid broker metadata"
    if market.ask - market.bid > max_spread:
        return "Spread limit exceeded"
    if open_positions >= max_positions:
        return "Position limit reached"
    if not market.volume_min <= volume <= min(market.volume_max, max_volume):
        return "Invalid volume; do not increase it silently"
    if not math.isclose(volume / market.volume_step, round(volume / market.volume_step), abs_tol=1e-8):
        return "Invalid volume step"
    if market.margin_required <= 0 or market.margin_required > market.free_margin:
        return "Insufficient or unknown margin"
    if stop_loss <= 0 or not math.isclose(stop_loss / market.tick_size, round(stop_loss / market.tick_size), abs_tol=1e-7):
        return "Invalid stop-loss tick size"
    distance = market.bid - stop_loss if decision.action == Action.BUY else stop_loss - market.ask
    if distance < max(market.stop_distance, market.freeze_distance):
        return "Stop-loss violates broker distance rules"
    return None

def trailing_candidate(side: Action, current_stop: float | None, proposed: float,
                       market: Market) -> float | None:
    if side == Action.WAIT or market.tick_size <= 0 or not math.isfinite(proposed) or proposed <= 0:
        return None
    # Round away from market to avoid accidental broker stop-distance violation.
    next_stop = (math.floor(proposed / market.tick_size) if side == Action.BUY
                 else math.ceil(proposed / market.tick_size)) * market.tick_size
    if current_stop is not None and ((side == Action.BUY and next_stop <= current_stop)
                                    or (side == Action.SELL and next_stop >= current_stop)):
        return None
    distance = market.bid - next_stop if side == Action.BUY else next_stop - market.ask
    if distance < max(market.stop_distance, market.freeze_distance):
        return None
    return next_stop  # This is a proposal, never a broker confirmation.

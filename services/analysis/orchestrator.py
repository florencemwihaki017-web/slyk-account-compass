"""Dependency-injected orchestration; not a hosted worker or a price-tick loop.
Production must reserve each command in PostgreSQL before gateway delivery.
"""
from .contracts import AnalysisProvider, ExecutionAdapter, Market, Permission
from .risk import rejection

class Orchestrator:
    def __init__(self, provider: AnalysisProvider, adapter: ExecutionAdapter):
        self.provider, self.adapter = provider, adapter

    def on_candle_close(self, *, candles: list[dict], context: dict, permission: Permission,
                        market: Market, command_id: str, volume: float, stop_loss: float,
                        open_positions: int, now: float) -> dict:
        if not market.complete or not 0 <= now - market.observed_at <= 60:
            return {"decision": "WAIT", "reason": "Unreliable data", "execution": None}
        decision = self.provider.analyze(candles, context)
        blocked = rejection(decision, permission, market, volume, stop_loss, open_positions, now)
        result = {"decision": decision.action.value, "explanation": decision.explanation,
                  "model_version": decision.model_version, "risk_block": blocked, "execution": None}
        if blocked is None:
            result["execution"] = self.adapter.execute(command_id, decision.action, volume, stop_loss, market)
        return result

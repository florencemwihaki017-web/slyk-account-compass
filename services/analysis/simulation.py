"""Explicitly simulated adapter for unit tests only. Never fabricates broker data."""
from .contracts import Action, Market

class SimulatedAdapter:
    def __init__(self):
        self.responses: dict[str, dict] = {}

    def execute(self, command_id: str, action: Action, volume: float, stop_loss: float, market: Market) -> dict:
        if not command_id or action == Action.WAIT:
            raise ValueError("Executable action and idempotency key required")
        if command_id not in self.responses:
            self.responses[command_id] = {
                "mode": "simulation", "broker_confirmed": False,
                "command_id": command_id, "simulated_fill": market.ask if action == Action.BUY else market.bid,
                "volume": volume, "stop_loss": stop_loss,
            }
        return self.responses[command_id]

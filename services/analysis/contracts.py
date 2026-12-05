"""Broker-independent contracts. No credential is ever sent to a model."""
from dataclasses import dataclass
from enum import Enum
from typing import Protocol

class Action(str, Enum):
    BUY = "BUY"
    SELL = "SELL"
    WAIT = "WAIT"

@dataclass(frozen=True)
class Decision:
    action: Action
    explanation: str
    model_version: str
    strategy_version: str
    confidence: float | None = None
    calibrated: bool = False

    def __post_init__(self):
        if not isinstance(self.action, Action):
            raise ValueError("Expected BUY, SELL or WAIT")
        if not self.explanation.strip() or not self.model_version or not self.strategy_version:
            raise ValueError("Decision provenance and explanation required")
        if self.confidence is not None and (not self.calibrated or not 0 <= self.confidence <= 1):
            raise ValueError("Only validated calibrated confidence is allowed")

@dataclass(frozen=True)
class Market:
    symbol: str
    observed_at: float
    complete: bool
    bid: float
    ask: float
    tick_size: float
    volume_min: float
    volume_max: float
    volume_step: float
    stop_distance: float
    freeze_distance: float
    margin_required: float
    free_margin: float

@dataclass(frozen=True)
class Permission:
    approved: bool
    authorized: bool
    active: bool
    connected: bool
    emergency_stop: bool
    mode: str = "demo"
    live_enabled: bool = False

class AnalysisProvider(Protocol):
    def analyze(self, candles: list[dict], context: dict) -> Decision: ...

class ExecutionAdapter(Protocol):
    def execute(self, command_id: str, action: Action, volume: float, stop_loss: float, market: Market) -> dict: ...

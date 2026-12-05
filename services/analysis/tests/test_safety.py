import unittest
from dataclasses import replace
from services.analysis.contracts import Action, Decision, Market, Permission
from services.analysis.risk import rejection, trailing_candidate
from services.analysis.simulation import SimulatedAdapter

class SafetyTests(unittest.TestCase):
    def setUp(self):
        self.market = Market("XAUUSD", 1000, True, 2600, 2600.2, .01, .01, 10, .01, .5, .2, 20, 100)
        self.permission = Permission(True, True, True, True, False)
        self.decision = Decision(Action.BUY, "Test-only proposal", "test", "research-0.1")
    def check(self, **kw):
        args = dict(decision=self.decision, permission=self.permission, market=self.market,
                    volume=.01, stop_loss=2599, open_positions=0, now=1001)
        args.update(kw)
        return rejection(**args)
    def test_default_position_limit_is_one(self):
        self.assertEqual(self.check(open_positions=1), "Position limit reached")
    def test_emergency_stop_blocks_execution(self):
        self.assertEqual(self.check(permission=replace(self.permission, emergency_stop=True)), "Emergency stop")
    def test_live_is_disabled_by_default(self):
        self.assertEqual(self.check(permission=replace(self.permission, mode="live")), "Trading mode not authorized")
    def test_no_manual_approval_required(self):
        self.assertIsNone(self.check(permission=replace(self.permission, approved=False)))
    def test_authorization_required(self):
        self.assertIsNotNone(self.check(permission=replace(self.permission, authorized=False)))
    def test_stale_data_rejected(self):
        self.assertEqual(self.check(now=1061), "Stale or incomplete market data")
    def test_min_volume_is_not_silently_raised(self):
        self.assertEqual(self.check(volume=.001), "Invalid volume; do not increase it silently")
    def test_valid_demo_proposal(self):
        self.assertIsNone(self.check())
    def test_buy_trailing_never_widens(self):
        self.assertIsNone(trailing_candidate(Action.BUY, 2599, 2598, self.market))
    def test_sell_trailing_never_widens(self):
        self.assertIsNone(trailing_candidate(Action.SELL, 2601, 2602, self.market))
    def test_unvalidated_confidence_rejected(self):
        with self.assertRaises(ValueError): Decision(Action.BUY, "test", "test", "test", .8, False)
    def test_decision_must_be_buy_sell_wait(self):
        with self.assertRaises(ValueError): Decision("INVALID", "test", "test", "test")
    def test_duplicate_simulated_order_is_not_repeated(self):
        a = SimulatedAdapter()
        first = a.execute("unique", Action.BUY, .01, 2599, self.market)
        self.assertIs(first, a.execute("unique", Action.BUY, .01, 2599, self.market))
        self.assertFalse(first["broker_confirmed"])
        self.assertEqual(first["mode"], "simulation")

if __name__ == '__main__': unittest.main()

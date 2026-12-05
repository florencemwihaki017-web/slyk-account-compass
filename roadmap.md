# SLYK delivery roadmap

- [x] Selected security fixes: owner-only settings and strategies, decision-owned market observations; authenticated access tests passed and all three findings resolved.

- [x] Phase 1 foundation: responsive website, authentication, account workspace and protected owner area.
- [x] Phase 2 foundation: isolated database, saved account settings, monetary targets and in-app notifications.
- [ ] Phase 2 remaining: target detection, fanout, preference controls and percentage targets; blocked for live verification by absent MT5 data integration.
- [x] Phase 3 foundation: validated decision contracts, deterministic risk module and simulated adapter tests.
- [ ] Phase 3 remaining: genuine model inference and deployed orchestration; requires verified market feed and remote service configuration.
- [ ] Phase 4: secure MT5 gateway and MQL5 execution; blocked until the user-installed EA is compiled and demo-verified.
- [ ] Phase 5: real MT5 demo execution and trailing-stop confirmation; blocked by demo terminal access.
- [x] Phase 6 foundation: deployment/status documentation and 30 automated routing/risk tests.
- [ ] Phase 6 remaining: full security review, RLS penetration tests and failure/deployment checks; requires completed remote integrations.
- [x] Reserve sole owner role for the supplied verified email.
- [ ] Verify real owner workflow: owner must register and confirm the reserved email.

## Requested redesign and open access
- [x] Remove manual approval UI and backend gates while preserving authentication and isolation.
- [x] Reinvent all existing pages and mobile styling.
- [x] Verify existing Start/Stop controls, tests and authenticated workflows.

## MT5-only EA integration request
- [x] Replace the MetaApi plan with a user-installed MQL5 EA and authenticated account-isolated communication.
- [x] Add secure terminal pairing, disconnect/reconnect, heartbeat and actual MT5 account/position/history synchronization.
- [x] Implement guarded delivery/permit and confirmation contracts plus EA source intent journaling; preserve Stop without closing positions.
- [ ] Implement validated AI command enqueueing, complete history/reconciliation and automated trailing; blocked on genuine market/AI integration and real-terminal verification.
- [x] Deliver EA source and installation/operating-cost instructions.
- [ ] Compile and verify the full broker-confirmed demo lifecycle; blocked on an installed MT5 terminal and demo account.

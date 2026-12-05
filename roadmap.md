# SLYK delivery roadmap

- [x] Selected security fixes: owner-only settings and strategies, decision-owned market observations; authenticated access tests passed and all three findings resolved.

- [x] Phase 1 foundation: responsive website, authentication, account workspace and protected owner area.
- [x] Phase 2 foundation: isolated database, saved account settings, monetary targets and in-app notifications.
- [ ] Phase 2 remaining: target detection, fanout, preference controls and percentage targets; blocked for live verification by absent MT5 data integration.
- [x] Phase 3 foundation: validated decision contracts, deterministic risk module and simulated adapter tests.
- [ ] Phase 3 remaining: genuine model inference and deployed orchestration; requires verified market feed and remote service configuration.
- [ ] Phase 4: secure MT5 gateway and MQL5 execution; blocked until remote terminal and secure credential provisioning are available.
- [ ] Phase 5: real MT5 demo execution and trailing-stop confirmation; blocked by demo terminal access.
- [x] Phase 6 foundation: deployment/status documentation and 30 automated routing/risk tests.
- [ ] Phase 6 remaining: full security review, RLS penetration tests and failure/deployment checks; requires completed remote integrations.
- [x] Reserve sole owner role for the supplied verified email.
- [ ] Verify real owner workflow: owner must register and confirm the reserved email.

## Requested redesign and open access
- [x] Remove manual approval UI and backend gates while preserving authentication and isolation.
- [x] Reinvent all existing pages and mobile styling.
- [x] Verify existing Start/Stop controls, tests and authenticated workflows.

## Real MT5 integration request
- [x] Select remote MT5 hosting: MetaApi approved by the user.
- [ ] Connect MetaApi securely; blocked on provider account and access token.
- [ ] Implement encrypted per-user MT5 login, connect/disconnect/reconnect and confirmed account synchronization against the selected service.
- [ ] Implement broker-confirmed order placement, modification, closing and duplicate prevention while preserving Start/Stop and account isolation.
- [ ] Verify a complete actual MT5 demo trade lifecycle; blocked on remote infrastructure and securely supplied demo credentials.

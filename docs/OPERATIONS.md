# SLYK delivery status and operations

## Implemented
- Chrome, lime and cyan phone and desktop account workspace; real routes for registration, login, password recovery, connection details, AI records, positions, history, performance snapshots, targets, notifications, bot controls, profile and owner administration.
- Lovable Cloud email/password, Google and Lovable sign-in. Email confirmation stays enabled.
- Normalized PostgreSQL schema, explicit grants and RLS isolation. New users receive immediate workspace access after normal authentication; email verification remains enabled. Sole owner assigned only on verification of the reserved email; no editable metadata can create an owner.
- Server-authenticated queries and actions. Manual approval workflows are retired and historical records are retained. Emergency-stop functions independently verify the caller's owner role. Emergency stop disables live trading and never automatically resumes bots.
- Persistent profile updates, masked demo account details, explicit trading authorization, monetary targets and daily loss-limit records, in-app bot notifications, read status, append-only audit logs.
- Deterministic TypeScript/Python safety checks, validated BUY/SELL/WAIT contracts and explicitly simulated Python adapter.

## Verified this delivery
17 frontend routing/risk tests and 13 Python safety tests pass. Desktop and phone layouts were checked with no horizontal overflow. A temporary authenticated test user saved a profile, saved masked account details and persisted a $25 realized-profit target with a $10 daily loss limit through reload. Its start button stayed disabled and owner access was denied. No real user records were used for that test.

## Incomplete / not ready
- Account-scoped EA pairing, ingestion and dispatch/permit endpoints are implemented; the full real-terminal execution integration remains unverified. No paid terminal provider is used.
- `services/mt5/SLYK_Observer.mq5` is retained unchanged as non-trading research source. `SLYK_Executor.mq5` is the new EA bridge source and has not been compiled in MetaEditor or broker-demo verified.
- Python modules are unit-tested source contracts, not a deployed service. No genuine model inference or live market feed is configured; the application does not produce fabricated AI decisions.
- Strategy publishing/rollback and platform AI configuration are not wired. No confidence calibration, backtesting or profitability validation has been performed.
- Trailing-stop proposals are tested but no MT5 modification is confirmed. Broker SL/TP must remain authoritative during outages.
- Target detection, unique target-event notification fanout, custom/percentage target semantics, automatic pause at target and enforced per-period loss checks remain incomplete.
- Mobile push, sender-domain email trading notifications and notification preferences UI are incomplete. Auth confirmation/recovery email uses the managed sender.
- No PWA manifest or messaging worker has been added; no offline mode is claimed.
- Owner administration has not been exercised as the actual owner. Sign-up/email confirmation, social OAuth and password reset delivery have not been exercised end-to-end. No comprehensive RLS penetration test or full security review has been completed.
- Dashboard equity chart is an honest empty state; verified snapshot tables are wired, but chart rendering and daily/weekly/monthly aggregations await account integration.
- No real MT5 demo connection, trade, fill, position close, trailing stop or broker balance synchronization has been tested. **Not ready for controlled demo trading or live money.**

## Next deployment steps
1. Create and confirm an account using the reserved owner email. Confirm that owner administration opens; other accounts remain users. Never promote a user from a browser or editable profile data.
2. Install the broker’s official desktop MT5 terminal, sign in locally with the trading password, and install the SLYK EA. Keep the computer awake, terminal and EA running, and internet connected. A paid VPS is not required.
3. Pair each terminal through the SLYK connection page. Trading passwords stay in MT5; SLYK stores only SHA-256 pairing/login hashes and exposes a one-time random pairing key to its account owner. Never send broker passwords to a model.
4. Deploy the Python process separately from the website. Implement and validate a supported AI provider through the server-side Lovable AI Gateway or an approved external inference service; use candle-close scheduling and reserve every command in PostgreSQL.
5. Implement a compiled execution EA with broker metadata checks, margin calculation for requested volume, confirmed protective stops, reconnection and idempotent delivery. Require explicit user authorization + fresh data + active bot + no emergency stop for every execution, including queued work.
6. Test a real MT5 demo order and confirm ticket, fill, volume, balance and stops. Never report success from a submitted request alone. During outages block new commands, retain confirmed broker-side protection and alert the owner.
7. Configure web-push delivery and a verified email sender domain, then test notification deduplication and owner emergency stops under failure.
8. Perform RLS isolation, security and disaster-recovery testing before publishing for public use. Publication of the website does not deploy Python or a Windows terminal.

## Running source checks
From project root: `bun run test` for frontend tests; `python3 -m unittest discover -s services/analysis/tests -v` for Python risk contracts.
Python 3.11+ is sufficient; these source modules use only the standard library. No background service starts automatically.

## Secrets and costs
Store all private keys in Project Settings → Secrets, not source files. The web project's generated public configuration is committed for publication. Remote-service configuration examples are in `services/analysis/.env.example`; the values must be supplied securely, not embedded.
A static site/Lovable Cloud does not run an MT5 Windows EA. Cloud usage, AI inference, internet, electricity and optional notification providers can incur recurring fees. Free tiers may sleep, impose quotas or lack always-on execution. No 24/7 or zero-cost operation is promised. Market data licensing and broker symbol differences must be reviewed.

## Open access and visual redesign verification
- Manual approval actions are disabled; new user signup does not create an approval record. A fresh authenticated test user accessed the workspace without one. Existing historical approval records are unchanged.
- All ten workspace pages were checked at 1280, 949 and 390 pixel widths with no horizontal overflow or runtime errors.
- The existing Start control remains blocked without verified MT5 connectivity. Its existing RPC rejected activation with the expected connection error. A non-executing paused test state was stopped using the actual Stop button and read back as stopped.
- Owner-only settings and strategies remained unreadable to the test user.
- Repeat the signed-in access/control regression using a fresh temporary test user and `python3 tests/security/check_open_access.py`. This does not create trades or simulate an MT5 connection.

## MT5-only bridge delivery (2026-12-05)
### Implemented
- No MetaApi connection was created; its pending connection card was cancelled. No paid MT5 execution service is used.
- Broker/login/server/demo-live account details, one-time EA pairing key, key rotation/reconnection, disconnect/revocation, and monitoring/installation screens. Broker authentication happens in MT5; there is intentionally no website trading-password field.
- Machine-authenticated exchange and per-command permit endpoints. Account login/server/mode are bound to the pairing. Replay sequences, revoked keys, account mismatch and anonymous requests are denied.
- Account snapshots, open positions, broker deals and command results ingest from the paired terminal. No fake trades or account balances were seeded. Latest 1,000 deals synchronize; complete pagination is not implemented.
- Start/Stop retain existing RPC controls. Stop cancels queued instructions, and a fresh permit check denies execution after Stop; it never closes existing positions. An already broker-submitted order cannot be recalled by Stop.
- EA source includes guarded BUY/SELL, MODIFY/CLOSE/TRAIL handling, broker lot/spread/margin/stop checks, persisted pre-execution intent, result acknowledgement and uncertainty handling. Unknown outcomes are never blindly retried. Only MT5-reported confirmed tickets/prices qualify as confirmed execution.
- EA/server execution verification is false by default and cannot be enabled by an app user or EA. Live execution remains disabled. No UI bypass was added.
### Actually tested
- 23 frontend/protocol tests and 13 Python risk tests passed.
- Fresh signed-in test account: save/pair, reconnect, private key hidden, disconnect and read-back revocation, old-key denial, mismatched-login denial, anonymous denial, denied unverified execution permit, no fabricated snapshots, blocked Start, retained Stop, and downloadable EA source.
- User cannot read pairing/login hashes or call privileged exchange/permit database functions. Desktop and mobile affected screens have no horizontal overflow.
- Repeat with a fresh temporary auth-session test user: `python3 tests/security/check_mt5_pairing.py` and `python3 tests/security/check_open_access.py`. These are application/security checks, not broker integration tests.
### Not tested / incomplete
- No MT5 compiler/installed terminal or broker-demo account is available in this sandbox. EA compilation, authentication, real balance ingestion, BUY/SELL, broker confirmation, SL/TP modification, trailing and close synchronization are **not verified**.
- Candle-fed genuine AI signal production and validated command enqueueing remain incomplete. Start cannot currently activate a working autonomous trader.
- Full history pagination, MT5 order/deal-to-position reconciliation after uncertain submission, production durability/load testing and per-position trailing automation remain incomplete. Automatic trailing is intentionally disabled.
- The web endpoint authenticates the paired terminal, not the broker directly; the broker password never leaves the official MT5 terminal. A malicious owner controlling their own EA could falsify their own telemetry; no cryptographic broker attestation is claimed.
### Installation and costs
- Visit `/mt5-setup` for instructions; download `/api/public/mt5/ea`, compile under MT5’s MQL5/Experts, allow the published SLYK HTTPS origin in WebRequest, attach to the broker symbol and enter pairing fields. Leave local AllowExecution=false initially.
- Publish the website before an external terminal connects. Publishing does not install/compile the EA or finish demo verification.
- The computer, official MT5 terminal, EA, internet and hosted SLYK communication service must remain running. Desktop terminal operation is needed; mobile MT5 does not run this EA.
- Default 15-second polling means up to 5,760 exchange requests per account per day, plus per-command permit checks and web monitoring. No paid execution API is required, but Cloud quotas, AI inference, internet/electricity and broker spreads/commission remain possible costs.

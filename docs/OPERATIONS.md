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
- Full execution gateway, durable command dispatch, rate-limited machine credentials, encrypted broker provisioning and remote MT5 terminal management are not implemented.
- `services/mt5/SLYK_Observer.mq5` is complete source for a **non-trading local observer only**, not the requested execution EA; it has not been compiled in MetaEditor. It cannot upload snapshots, submit trades or modify stops.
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
2. Supply an isolated Windows MT5 VPS/terminal per account, preferably a broker-supported demo terminal. Do not expose RDP/terminal ports to the public internet. Use a private network and a supervised service.
3. Design scoped, revocable per-terminal machine credentials, encrypted server-side credential provisioning, durable command uniqueness and authenticated snapshot ingestion before adding execution. Never send account passwords to a model or ask for withdrawal permissions.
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
A static site/Lovable Cloud does not run an MT5 Windows EA. Windows VPS licensing, terminal hosting, managed database usage, AI inference, transactional email and push providers can incur recurring fees. Free tiers may sleep, impose quotas or lack always-on execution. No 24/7 or zero-cost operation is promised. Market data licensing and broker symbol differences must be reviewed.

## Open access and visual redesign verification
- Manual approval actions are disabled; new user signup does not create an approval record. A fresh authenticated test user accessed the workspace without one. Existing historical approval records are unchanged.
- All ten workspace pages were checked at 1280, 949 and 390 pixel widths with no horizontal overflow or runtime errors.
- The existing Start control remains blocked without verified MT5 connectivity. Its existing RPC rejected activation with the expected connection error. A non-executing paused test state was stopped using the actual Stop button and read back as stopped.
- Owner-only settings and strategies remained unreadable to the test user.
- Repeat the signed-in access/control regression using a fresh temporary test user and `python3 tests/security/check_open_access.py`. This does not create trades or simulate an MT5 connection.

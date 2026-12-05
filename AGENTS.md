<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application architecture
- Keep content pages in TanStack routes and private workspace pages under the client-only authenticated layout; server authentication plus RLS independently protects each data action.
- Reserve privileged identity in a locked database table and assign the sole owner only on verified email; user-editable profiles must never confer roles.
- Use server functions with authenticated database clients for application queries and database RPCs for audited privileged state changes; ordinary reads never use the service-role client.
- Keep Python analysis and MQL5 sources under services, separate from the web runtime; MT5 executes inside each user’s installed terminal, never in the web runtime.
- Refuse execution until secure account provisioning and remote gateway confirmation exist; an observer or simulation is never a live execution adapter.
- Full platform settings and strategy configurations are owner-only; user workspaces read four non-secret safety fields through an authenticated projection, and market observations are visible only through the user's own decision references, to prevent shared-data exposure.

- Manual approval is retired in UI and database RPCs; preserve historical records without querying them for workspace access or trading authorization.
- Keep the shared semantic stylesheet authoritative for the application-wide visual language so every existing screen inherits the redesign.

- Use a user-installed MQL5 EA as the only execution adapter; do not add MetaApi or paid MT5 execution providers. MT5 remains the source of truth.

- MT5 machine endpoints use service-only RPCs that authenticate hashed terminal keys and account identity before mutations; browser users receive only non-secret terminal status columns.
- Persist EA execution intent before broker submission, never redeliver dispatched commands blindly, and require a fresh command permit after delivery so Stop revokes queued execution.

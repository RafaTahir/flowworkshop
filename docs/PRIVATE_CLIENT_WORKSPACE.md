# Private client workspace

`#/client` opens the invite-only workspace. The public application can be built without private workspace configuration. Authenticated workspace content is read from the database and held in the current view. Flow keeps the session credentials in browser session storage and reads the shared outcomes from the server on each device.

## Connect a dedicated Supabase project

1. Apply `supabase/migrations/20261203080000_private_client_workspace.sql` and `supabase/migrations/20261203090000_private_pilot_trials.sql` in that order in the new project. Configure the app URL in Authentication → URL Configuration, and disable public sign-ups. Keep Supabase Auth email enabled for link redemption. Workspace membership is required and enforced by database row-level security.
2. Set `VITE_FLOW_PRIVATE_SUPABASE_URL` and `VITE_FLOW_PRIVATE_SUPABASE_ANON_KEY` for the intended build. The latter takes the project's **publishable** key or legacy `anon` key. Browser settings with a `VITE_` prefix are public. Keep the project secret, database password, invite links and private strategy JSON out of browser settings and source control.
3. Seed the strategy and issue a link from a trusted admin terminal. Give the link only to its intended recipient. For dashboard-delivered invitations, use the following link in the Invite User template and record the user's membership before providing access. The button in Flow redeems the one-time token after the person clicks it.

```html
<a href="{{ .SiteURL }}/#/client?token_hash={{ .TokenHash }}&amp;type=invite">Open your Flow workspace</a>
```

Set the Site URL without a trailing slash for this template. For a returning-user link generated as `magiclink`, use `type=email`. Disable tracking for authentication emails. See the [Supabase email template guide](https://supabase.com/docs/guides/auth/auth-email-templates).

## Provision records and links

Run the script from the project with Node 22 or later. Set `FLOW_CLIENT_SUPABASE_URL` and `FLOW_CLIENT_SUPABASE_SECRET_KEY` in the admin terminal only. The secret is the Supabase project secret or legacy `service_role` key. All requests and link output use absolute paths outside this repository.

```powershell
node --experimental-strip-types scripts/private-client-admin.mjs seed $flowPrivateSeedPath
node --experimental-strip-types scripts/private-client-admin.mjs link $flowPrivateRequestPath $flowPrivateLinkPath
```

The seed creates a workspace and prints its ID. A seed contains a `title`, `summary` and `decisions` array. Each decision has `id`, `title`, `phase`, `question`, `context`, `gate`, `choices` and `sources`. The sources array contains `title`, `url` and `scope` values for each source. Keep private JSON outside the repository and restrict its filesystem access.

A first link request contains `email`, `siteUrl`, `workspaceId` and `role`. Set `role` to `editor` or `viewer`. The script provisions the Auth account, adds membership, and writes a one-time link to the specified file. It does not send email. Add `userId` for a returning user who already has active membership. Return links can be used to start a distinct session on another device.

For existing Auth users, `grant` takes `workspaceId`, `userId` and `role`. `revoke` takes `workspaceId` and `userId`. Revocation takes effect for the next server operation, including sessions with a still-valid Auth token. Close the viewer or sign out to remove content already displayed on the device.

## Check the workspace

- Run `supabase/tests/private_client_workspace.sql` and `supabase/tests/private_pilot_access.sql` on a disposable project or local stack. They use synthetic identities and roll back their writes. They check anonymous access, cross-workspace access, revoked membership, viewer permissions and stale-save handling.
- Open an editor link in one browser context and a separate editor or viewer link in a second. Update a decision, then use **Sync now** in the second context. When two editors save from the same version, the older edit needs an explicit review of the newer outcome before it can save.
- Verify **Export saved brief** downloads the latest authorized record. Check an uninvited session sees the invitation message and that no private strategy appears in public source or client bundle assets.

## Restart the local Windows development stack

On the prepared workstation, the WSL user cache contains the local PostgreSQL database, GoTrue and PostgREST binaries, gateway, and generated development-only keys. From PowerShell after a reboot, start the local backend and leave its terminal running.

```powershell
wsl.exe -d Ubuntu --exec sh /home/rafa/.cache/flow-private-dev/start.sh
```

Start Vite in a separate terminal from the project directory. The ignored `.env.development.local` points Vite at the local loopback gateway and contains its browser `anon` key. The backend binds to loopback and uses local-only identities and the development database. An authorized operator can issue another one-time link if a prior one expires or has been consumed.

```powershell
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

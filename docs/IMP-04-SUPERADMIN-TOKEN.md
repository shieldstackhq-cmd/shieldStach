# IMP-04 — Add `SUPERADMIN_TOKEN` to GitHub Actions

The Smoke E2E workflow can run the admin checks only when you add a superadmin JWT as the `SUPERADMIN_TOKEN` repository secret. No code change is needed.

## Steps

1. Log in at https://shieldex.dev as `yatichbrian99@gmail.com`.
2. Open DevTools → **Application** → **Local Storage** → `https://shieldex.dev`.
3. Find the key `token` and copy its value. It is a JWT and starts with `eyJ...`.
4. Open GitHub → repo `shieldstackhq-cmd/shieldStach` → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**.
   - Name: `SUPERADMIN_TOKEN`
   - Value: paste the token
   - Click **Add secret**.
5. Open **Actions** → **Smoke E2E** → **Run workflow** (`workflow_dispatch`). Paste the run URL after it starts.

## Token lifetime note

The `token` value has a 15-minute access TTL. If the workflow runs after the token expires, the admin step fails with `401`.

To handle this for now (option a):

- Re-copy the `token` value before each manual smoke run.
- Update the `SUPERADMIN_TOKEN` secret with the new value.
- Start the Smoke E2E workflow.

A sustainable fix (option b) is a future build: add `POST /api/auth/smoke-token`, gated to superadmin, that mints a 30-day token for CI use. Until that exists, use option a.

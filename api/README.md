# ARS API

Cloudflare Worker API scaffold for ARS.

## Current endpoints
- `GET /api/health` — service health.
- `GET /api/games` — published games from D1.

## Database
Schema is in `migrations/0001_initial.sql`. It includes users, games, wallet ledger, purchases, game sessions, favorites and reports.

## Configure and deploy
1. Create a D1 database named `ars-db` in the Cloudflare dashboard.
2. Copy its database ID into `api/wrangler.jsonc` (replace the placeholder).
3. From the `api` directory, apply the migration with Wrangler: `npx wrangler d1 migrations apply ars-db --remote`.
4. Deploy the Worker: `npx wrangler deploy`.

The Worker is separate from the existing static frontend. Connect the frontend to the deployed API URL after deployment.

## Security boundary
This is deliberately a read-only public API scaffold. Do not store plaintext passwords. Do not add wallet, purchase, reward, admin or account mutation endpoints until authentication, authorization, rate limiting, CSRF/origin policy and transactional/idempotent ledger operations are implemented server-side. The browser must never be trusted to set coin balances or reward amounts.

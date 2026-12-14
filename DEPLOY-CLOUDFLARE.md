# Deploying GetFoss on Cloudflare Workers (free plan) with Supabase

Uses Workers, KV (page cache), D1 (cache tags), a Durable Object (revalidation queue) and a Supabase table for
admin data and analytics. All on free plans.

## Set up once

1. Supabase: create a Free project and run `deploy/cloudflare/schema.sql` in the SQL editor.
2. Cloudflare: `npx wrangler login`. The KV namespace and D1 database ids are in `apps/web/wrangler.jsonc`
   (on another account: `wrangler kv namespace create getfoss-cache`, `wrangler d1 create getfoss-tags`).
3. From `apps/web`, set each secret with `npx wrangler secret put NAME`: `SUPABASE_URL`, `SUPABASE_SECRET_KEY`,
   `ADMIN_USERS`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `ADMIN_SCAN_SECRET`.

The four `ADMIN_*` secrets can be copied from `deploy/deploy.env` with `bash deploy/cloudflare/secrets.sh`.

## Bring the old data (analytics, settings, sponsors, submissions)

```bash
aws login
python3 deploy/oracle/export-data.py ap-southeast-2 > ~/getfoss-admin.json
SUPABASE_URL=... SUPABASE_SECRET_KEY=... python3 deploy/cloudflare/import-data.py ~/getfoss-admin.json
```

The import replaces keys with the same name, including visits already counted that day. Keep the file out of git.

## Deploy

```bash
bash deploy/cloudflare/deploy.sh
```

Use the script: a plain build would copy `apps/web/.env.local` into the Worker. Nothing deploys automatically, so
run it again to publish a refreshed catalog.

## Free plan limits to watch

- Worker size: 3 MiB compressed. The build is about 2.95 MiB, so a new dependency can break the deploy.
- CPU: 10 ms per request. Server-rendered pages use more; if Cloudflare starts enforcing it you see error 1102.
- KV: 1,000 writes a day, used by page and fetch caching.
- Supabase pauses idle free projects.

## Custom domain

Add `getfoss.space` to Cloudflare, change its nameservers, then add it under the Worker's Settings → Domains.

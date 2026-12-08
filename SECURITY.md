# Security policy

## Reporting a vulnerability

Please **don't open a public issue** for security problems. Use GitHub's private reporting: **Security → Report a vulnerability** on this repository.

Include what you found, how to reproduce it, and the impact. We'll acknowledge within a few days and keep you updated until it is fixed.

## Scope notes

- Secrets (`GITHUB_TOKEN`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, AWS credentials) belong only in environment variables and are git-ignored (`.env.local`). If you ever see one committed, report it.
- The admin panel (`/admin`) needs an allow-listed admin ID plus a password, and uses a signed, `HttpOnly`, `SameSite=Strict` cookie. In production it stays **disabled** unless `ADMIN_SESSION_SECRET` is a random value of 32+ characters (`openssl rand -hex 32`); use a long random `ADMIN_PASSWORD` (12+ characters).

## What's built in

- Strict response headers: Content-Security-Policy, HSTS, `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP.
- Login brute-force lockout and per-IP rate limits on every public API (`/api/check`, `/api/suggest`, `/api/more`, `/api/releases`, `/api/submit`, `/api/track`).
- Admin pages are `noindex`, `no-store`, and every page and server action re-checks the session.
- Analytics are cookie-less and store no IP addresses; Do Not Track is honoured.
- Release files of listed apps are scanned with ClamAV (`.github/workflows/scan.yml`). A flagged app has its downloads withheld until an admin reviews it. A false negative or false positive is welcome as a report.
- CI runs the type-check, build and `npm audit`; Dependabot proposes dependency updates weekly.

For real DDoS protection put CloudFront/AWS WAF (rate-based rules) in front of the app.

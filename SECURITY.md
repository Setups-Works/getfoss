# Security policy

## Reporting a vulnerability

Please **don't open a public issue** for security problems. Use GitHub's private reporting: **Security → Report a vulnerability** on this repository.

Include what you found, how to reproduce it, and the impact. We'll acknowledge within a few days and keep you updated until it is fixed.

## Scope notes

- Secrets (`GITHUB_TOKEN`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, AWS credentials) belong only in environment variables and are git-ignored (`.env.local`). If you ever see one committed, report it.
- The admin panel (`/admin`) is protected by a password and a signed cookie. Always set a strong `ADMIN_PASSWORD` and a random `ADMIN_SESSION_SECRET` in production.

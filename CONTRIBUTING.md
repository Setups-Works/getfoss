# Contributing to GetFoss

Thanks for helping! GetFoss is a small Next.js project; most changes are quick to make and test.

## Set up

```bash
git clone https://github.com/<you>/getfoss.git && cd getfoss
npm install
cp apps/web/.env.example apps/web/.env.local     # add a GITHUB_TOKEN (public data only)
npm run dev
```

Please read `AGENTS.md`: this project uses Next.js 16, whose APIs differ from older versions (for example `proxy.ts` replaces `middleware.ts`, and `cookies()` is async).

## Before you open a pull request

1. `npm run typecheck` passes.
2. `npm run build` passes.
3. UI changes: check light and dark theme, and a phone-width viewport (≤ 760px) as well as desktop.
4. Keep to the existing design language: use the CSS variables in `apps/web/app/globals.css` (no hardcoded colours), no UI framework.
5. Keep GitHub API usage low: prefer the catalog, GraphQL batching and `raw.githubusercontent.com` over extra REST calls.

## Good first contributions

- Platform asset rules in `packages/shared/src/platforms.ts` (new file types, better junk filtering in `pickAsset`).
- Install-command detection in `apps/web/lib/github.ts` (`MANAGERS`, `getInstallCommands`).
- Icon and screenshot heuristics (`ICON_RULES`, `getScreenshots`).
- Accessibility, translations, design polish.

## Adding an app

You usually don't need a PR: the daily job lists any repo with an open-source license, a release with installable files and enough stars. Check yours on the [Submit](https://github.com/Setups-Works/getfoss) page, or open an issue.

## Commits and PRs

Small, focused changes with a clear description of what and why. By contributing you agree your work is released under the [MIT License](LICENSE).

## Code of conduct

Be kind and constructive. Harassment and personal attacks aren't tolerated; maintainers may remove content or contributors that do.

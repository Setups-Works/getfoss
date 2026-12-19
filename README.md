<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
  <img src=".github/assets/logo-light.svg" alt="GetFoss" height="72">
</picture>

### The open-source app store

Discover and download free, open-source apps for **Android, iOS, Windows, macOS, Linux and the web**, all in one place.
Every download links straight to the developer's own GitHub release. No accounts needed.

[**Visit getfoss.space**](https://getfoss.space) &nbsp;·&nbsp; [Submit your app](https://getfoss.space/submit) &nbsp;·&nbsp; [Report a bug](https://github.com/Setups-Works/getfoss/issues/new?template=bug_report.md) &nbsp;·&nbsp; [Contribute](CONTRIBUTING.md) &nbsp;·&nbsp; [**Sponsor**](#sponsor)

![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)
![Next.js 16](https://img.shields.io/badge/Next.js-16-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6)
![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)

Created by **[Nitheesh Rajendran](https://github.com/nitheeshdr)** &nbsp;·&nbsp; an open-source project by **[Setups Works](https://github.com/Setups-Works)**

</div>

<div align="center">

<a href="https://trendshift.io/repositories/405761?utm_source=trendshift-badge&amp;utm_medium=badge&amp;utm_campaign=badge-trendshift-405761" target="_blank" rel="noopener noreferrer"><img src="https://trendshift.io/api/badge/trendshift/repositories/405761/daily?language=TypeScript" alt="Setups-Works%2Fgetfoss | Trendshift" width="250" height="55"/></a>

</div>

## About

GetFoss makes free software easy to find and safe to download. It reads public GitHub data (repositories, releases, READMEs) and turns it into an app-store experience: browse by platform, see icons and screenshots, and download the developer's own release file. GetFoss hosts no files and sits between nobody: if a project publishes a release, you get its real download link.

GetFoss is **itself open source** (MIT). It was created by **Nitheesh Rajendran** and is maintained by **[Setups Works](https://github.com/Setups-Works)**. The apps it lists belong to their authors and stay under their own licenses.

## List your open-source app

GetFoss is open to every open-source project. There are three ways in:

1. **Automatic.** Be public on GitHub with an open-source license, publish a release with installable files, and add a topic such as `android`, `ios`, `windows`, `macos`, `linux` or `self-hosted`. The daily ingest picks you up once you meet the star bar for your platform (see [Which apps are listed](#which-apps-are-listed)).
2. **Request a listing.** Not there yet? Open **[getfoss.space/submit](https://getfoss.space/submit)**, paste your repo URL and press *Request listing*. The checker shows what's missing (license, release, stars, icon) as badges, and an admin reviews it.
3. **Open an issue.** Use the [app request template](https://github.com/Setups-Works/getfoss/issues/new?template=app_request.md).

Tips for a good listing: add an `icon.png` (or `logo.svg`) to your repo, put screenshots in your README, attach plainly named release files (`app-1.2.0-x64.exe`, `app-arm64.apk`), and keep an OSI-approved `LICENSE` file. Package-only projects (npm, pip, cargo, brew, docker…) are listed too, with copyable install commands.

## What it does

- **Browse** open-source apps by platform (Android, iOS, Windows, macOS, Linux, Web) from a catalog of several hundred apps, refreshed daily.
- **Download directly.** App pages list one direct download per platform, picked from the latest GitHub release (checksums, sources and debug builds are skipped). A popup shows all releases, with release notes rendered as Markdown.
- **Install from the command line.** Repos that publish npm, pip, cargo, brew, docker, winget, apt… packages show copyable install commands taken from their README.
- **Search everything.** Filter by Apps, Repositories and Developers, plus platform. Results include repos beyond the catalog, with badges (*No license*, *low stars*, *No release*) instead of hard barriers.
- **See the app.** Real app icons (found in the repo, never the owner's profile photo) and screenshots pulled from the README.
- **Developer pages** list a developer's repos, each with its latest release.
- **Strong SEO:** per-page metadata, canonical URLs, Open Graph images, schema.org JSON-LD (`SoftwareApplication`, `BreadcrumbList`, `ProfilePage`, …), `sitemap.xml`, `robots.txt`, `llms.txt` and `llms-full.txt`.
- **Responsive**, light and dark theme, built on a single hand-written design system (no UI framework).
- **Admin panel** (`/admin`, mobile-friendly): feature, hide or block apps, add a repo by hand, review submissions, watch the GitHub API allowance, plus built-in **analytics** (page views, referrers, UTM campaigns, outbound clicks) and **integrations** for Google Search Console, Google Analytics, Microsoft Clarity and Bing Webmaster.

## How it works

```
GitHub Action (daily)            Next.js app
────────────────────             ─────────────────────────────────────────
scripts/ingest.ts   ──writes──▶  data/catalog.json  ──read by──▶  pages
 • search by topic                (apps, downloads,                 (fast, no
 • GraphQL: 25 repos/request       icons, install cmds,              API calls)
 • icon, README, screenshots       screenshots)
                                 lookups beyond the catalog ──▶ ecosyste.ms
```

The running website spends no GitHub token allowance:

1. The **daily ingest** builds the catalog in GitHub Actions, on the workflow's own token.
2. Everything else (release notes and history, developer pages, exact-name lookups, advisories) comes from the free [ecosyste.ms](https://ecosyste.ms) API. It can lag behind GitHub, so the catalog's version wins.
3. **README, icons and screenshots** come from `raw.githubusercontent.com`, which doesn't count against the API limit.
4. GetFoss's own APK link and the admin's APK download counts ask GitHub anonymously.

ecosyste.ms has no text search, so beyond the catalog, search finds an exact `owner/name` or an account's repositories.

## Quick start

Requirements: Node.js 20+ and npm.

```bash
git clone https://github.com/Setups-Works/getfoss.git
cd getfoss
npm install
cp apps/web/.env.example apps/web/.env.local
npm run dev                  # http://localhost:3000
npm run mobile               # the mobile app (Expo Go or a simulator)
```

The repo ships with a ready `apps/web/data/catalog.json`, so the site works immediately. A `GITHUB_TOKEN` is only needed to run the ingest and scan scripts. Create one at <https://github.com/settings/tokens>: a **fine-grained token with no extra permissions** (public data only) is enough.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run ingest` | Rebuild `apps/web/data/catalog.json` from GitHub (about 2 minutes) |
| `npm run icons` | Re-resolve icons for apps missing one (`-- --all` for every app) |

## Configuration

Copy `apps/web/.env.example` to `apps/web/.env.local`.

| Variable | Purpose |
|---|---|
| `GITHUB_TOKEN` | Personal access token (public data), used by the ingest and scan scripts. |
| `GITHUB_APP_ID`, `GITHUB_APP_INSTALLATION_ID`, `GITHUB_APP_PRIVATE_KEY` | Optional GitHub App credentials, used instead of the token when all three are set. |
| `NEXT_PUBLIC_SITE_URL` | Public origin (e.g. `https://getfoss.space`) used for the sitemap, canonical URLs, Open Graph and schema. |
| `ADMIN_USERS`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET` | Enable and secure `/admin`: `ADMIN_USERS` lists who can sign in (email or username, comma-separated; required, there is no default). Generate the secret with `openssl rand -hex 32`. |
| `ADSENSE_PUBLISHER_ID`, `ADSENSE_SIDEBAR_SLOT` | Optional Google AdSense publisher id and sidebar ad unit id (also settable in Admin → Integrations). |
| `DDB_TABLE`, `DDB_REGION` | DynamoDB table for admin data in production. Empty = local file `.data/admin.json`. |
| `ADMIN_GH_REPO`, `ADMIN_GH_TOKEN` | Optional: lets the admin **Run ingest** button start the GitHub Action. |

Site-wide text lives in [`apps/web/lib/site.ts`](apps/web/lib/site.ts).

## Which apps are listed

An app is listed automatically when it has:

1. an **open-source license** GitHub recognises,
2. a **published GitHub release** with installable files (`.apk`, `.ipa`, `.exe`/`.msi`, `.dmg`/`.pkg`, `.AppImage`/`.deb`/`.rpm`/`.flatpak`/`.snap`), and
3. enough **stars** for its platform (300 for mobile, 500 for desktop, 1,500 for self-hosted web apps).

Anything else can still be found by search or opened directly at `/app/owner/repo`, and can be added by an admin through the **Request listing** button on the Submit page.

## Admin panel

Set `ADMIN_USERS` and `ADMIN_PASSWORD` and open `/admin` (the panel is hidden from search engines and works on phones).

| Section | What you can do |
|---|---|
| **Dashboard** | Catalog stats, GitHub API allowance, last ingest, run ingest, activity log |
| **Analytics** | Views, visitors, top pages and apps, referrers, UTM campaigns, outbound clicks, searches, countries, devices; campaign link builder. Cookie-less, no IPs stored, honours Do Not Track |
| **Apps** | Feature, hide, edit description, private notes |
| **Submissions** | Approve or reject visitor listing requests |
| **Add app** | Add any GitHub repo by hand |
| **Sponsors** | Sell **sponsored listings**: pick an app, sponsor, dates and price; while live it is shown first on its platform pages and in a labelled "Sponsored" row on the home page |
| **Blocklist** | Block repos or whole developers everywhere |
| **App installs** | GetFoss APK downloads from GitHub, plus the app's anonymous counts: installs, daily openings, versions, and apps downloaded inside it |
| **Integrations** | Google Analytics 4, Microsoft Clarity, Search Console and Bing verification, sitemap checklist |

Admin data is stored in DynamoDB (`DDB_TABLE`) or a local JSON file.

## Project layout

```
apps/web/          the website and its API (Next.js)
  app/             public pages, admin panel, api/ (api/v1 serves the mobile app)
  components/, lib/
  scripts/ingest.ts  daily catalog builder
  data/catalog.json  generated catalog (committed by the GitHub Action)
apps/mobile/       the iOS and Android app (Expo)
packages/shared/   types, platforms, categories and design tokens used by both
deploy/            AWS template and deploy script
```

## Mobile app

`npm run mobile` starts Expo; open the project in Expo Go or press `i` for the iOS simulator. The app reads the live catalog from getfoss.space. To use your local website instead, set `EXPO_PUBLIC_API_URL` (for a phone, your computer's network address, e.g. `http://192.168.1.10:3000`).

## Contributing

Contributions are welcome: bug reports, new platform rules, design polish, translations. Read [CONTRIBUTING.md](CONTRIBUTING.md) first. To report a security problem, see [SECURITY.md](SECURITY.md).

If GetFoss is useful to you, **star the repo** and tell the maintainers of your favourite open-source apps to get listed.

## Author and maintainers

- **Nitheesh Rajendran** ([@nitheeshdr](https://github.com/nitheeshdr)): creator of GetFoss.
- **[Setups Works](https://github.com/Setups-Works)**: the open-source organisation that maintains GetFoss and builds other tools, some of which are listed in the catalog itself.

## Sponsor

GetFoss is free and open source. Sponsorships are used only for the server and web hosting that keep it running.

[![Sponsor GetFoss](https://img.shields.io/badge/Sponsor-GetFoss-ea4aaa?logo=githubsponsors&logoColor=white)](https://getfoss.space/sponsor)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-getfoss-FFDD00?logo=buymeacoffee&logoColor=black)](https://www.buymeacoffee.com/getfoss)

- **[getfoss.space/sponsor](https://getfoss.space/sponsor)**: a one-time payment through Razorpay, in INR or USD.
- **[Buy Me a Coffee](https://www.buymeacoffee.com/getfoss)**: one-time or monthly support.

Sponsoring does not buy a product, a feature or a listing.

## License

[MIT](LICENSE) © 2026 Nitheesh Rajendran and Setups Works. GetFoss lists third-party apps; each remains under its own license and belongs to its authors.

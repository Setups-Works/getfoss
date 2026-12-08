# Deploying GetFoss on AWS (free tier)

What gets created (all in one CloudFormation stack, `deploy/aws.yml`):

| Resource | Free-tier note |
|---|---|
| **AWS Amplify Hosting** (Next.js SSR, auto-deploy from GitHub) | 1,000 build minutes, 5 GB storage, 15 GB served and 500k SSR requests per month for the first 12 months |
| **DynamoDB** table for admin data and analytics (5 RCU / 5 WCU) | Always free up to 25 units and 25 GB |
| **IAM role** the server runs as (only `GetItem`/`PutItem` on that table) | Free |
| **Custom domain** `getfoss.space` + HTTPS certificate | Certificate is free; you pay only for the domain at your registrar |
| Optional **budget alert** (email when spend passes 0.80 USD of a 1 USD budget) | Free |

The daily catalog refresh stays in GitHub Actions (`.github/workflows/ingest.yml`); Amplify rebuilds on that commit.

## Deploy with the AWS CLI

1. **Sign in:** `aws login` (or `aws configure`, or `aws sso login`). Check with `aws sts get-caller-identity`.
2. **Create two GitHub tokens** (<https://github.com/settings/tokens>):
   - `GH_ACCESS_TOKEN`: classic token with the `repo` scope. Amplify uses it to read the repo and install a webhook.
   - `APP_GITHUB_TOKEN`: fine-grained token with **no** permissions (public data). The running site uses it for the GitHub API.
3. **Fill in the settings:**
   ```bash
   cp deploy/deploy.env.example deploy/deploy.env   # git-ignored
   # edit deploy/deploy.env: ADMIN_USERS, ADMIN_PASSWORD (12+ chars), ADMIN_SESSION_SECRET (openssl rand -hex 32), the two tokens, BUDGET_EMAIL
   ```
4. **Deploy:**
   ```bash
   ./deploy/deploy.sh
   ```
   The script validates the template, creates or updates the stack, starts the first build and prints the DNS records you need.
5. **DNS (Hostinger → Domains → getfoss.space → DNS):** add the records the script prints (a certificate-validation CNAME, `www`, and the root/apex record). If Hostinger can't point the root domain at CloudFront, switch the domain's nameservers to Route 53 and let Amplify manage the records. The certificate is issued automatically (up to ~30 minutes).
6. **Open** `https://getfoss.space`, then `/admin` and sign in with `ADMIN_USERS` + `ADMIN_PASSWORD`.

Re-run `./deploy/deploy.sh` any time to change settings (env vars, domain, admin users). Code changes deploy by themselves when you push to `main`.

### Deploy from GitHub Actions instead
`.github/workflows/deploy-aws.yml` runs the same script via GitHub OIDC (no stored AWS keys). Create an IAM role that trusts `token.actions.githubusercontent.com` for this repo, then add the repository secrets `AWS_ROLE_ARN`, `GH_ACCESS_TOKEN`, `APP_GITHUB_TOKEN`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, the variable `ADMIN_USERS`, and (optional) the variables `AWS_REGION`, `DOMAIN_NAME`, `BUDGET_EMAIL`.

### Existing Amplify app: switching to the monorepo layout

The site now lives in `apps/web`. Before the commit that moves it reaches `main`, add the environment variable `AMPLIFY_MONOREPO_APP_ROOT` = `apps/web` to the app (Amplify console → Hosting → Environment variables, or re-run `./deploy/deploy.sh`, which sets it). Set it right before merging: builds of the old layout are not expected to work with it set. `./deploy/deploy.sh` also starts a build of whatever is on `main` at that moment.

## After the first deploy

- **Search Console:** open Admin → Integrations, paste the Google verification tag, save, verify, then submit `https://getfoss.space/sitemap.xml`. Add Bing Webmaster the same way.
- **Analytics:** add your Google Analytics 4 id and Clarity project id on the same page.
- **Run the catalog job** once from the repo's Actions tab ("Refresh catalog") if you want fresh data right away.

## Cost safety

- Set `BUDGET_EMAIL` so AWS emails you if spend ever passes 0.80 USD in a month.
- After the 12-month Amplify free period, hosting a small SSR site is typically a few USD a month; DynamoDB stays free.
- Delete everything with `aws cloudformation delete-stack --stack-name getfoss` (the DynamoDB table is retained on purpose; delete it separately if you want it gone).

## Malware scan

App pages say "Not scanned" until the scanner is switched on:

1. Make a secret: `openssl rand -hex 32`.
2. Save it as `ADMIN_SCAN_SECRET` on the Amplify app (or in `deploy/deploy.env`, then run the deploy script) and rebuild.
3. Save the same value as the GitHub repository secret `SCAN_SECRET`.
4. Run **Actions → Malware scan** once. It then runs hourly; the first pass over the whole catalog takes several runs.

With `ADMIN_GH_TOKEN` set, opening an unscanned app also starts the scan right away. Flagged apps appear under **Admin → Security**.

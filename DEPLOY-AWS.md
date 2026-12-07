# Deploying GetFoss on AWS (free tier)

## 1. Admin storage: DynamoDB (always-free tier: 25 GB)
```bash
aws dynamodb create-table --table-name getfoss-admin \
  --attribute-definitions AttributeName=pk,AttributeType=S \
  --key-schema AttributeName=pk,KeyType=HASH \
  --billing-mode PAY_PER_REQUEST --region us-east-1
```
Give the app's compute role `dynamodb:GetItem` and `dynamodb:PutItem` on that table.

## 2. Hosting: AWS Amplify Hosting (Next.js SSR)
1. Push the repo to GitHub, then Amplify > New app > Host web app > select the repo.
2. Environment variables (Amplify console > Hosting > Environment variables):
   `NEXT_PUBLIC_SITE_URL=https://getfoss.space`, `ADMIN_USERS`, `GITHUB_TOKEN` (or the three `GITHUB_APP_*`), `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`,
   `DDB_TABLE=getfoss-admin`, `DDB_REGION=us-east-1`, optional `ADMIN_GH_REPO` / `ADMIN_GH_TOKEN`.
3. Attach an IAM service role with the DynamoDB permissions above (Amplify > App settings > IAM roles > Compute role).

The daily catalog refresh keeps running in GitHub Actions (`.github/workflows/ingest.yml`), which commits `data/catalog.json`; Amplify redeploys on that commit.

## 3. Custom domain (getfoss.space)
Amplify > Hosting > Custom domains > Add domain `getfoss.space`. Amplify shows DNS records; add them at your registrar (Hostinger: Domains > DNS / Nameservers):
- the **CNAME** for validation (`_xxxx.getfoss.space` -> `_yyyy.acm-validations.aws`),
- a **CNAME** for `www` and an **ALIAS/ANAME** (or CNAME flattening) for the root `getfoss.space` -> the CloudFront domain Amplify gives you.
If the registrar can't do a root ALIAS, move DNS to Route 53 (create a hosted zone, set Hostinger's nameservers to the four Route 53 ones) and let Amplify add the records. Certificates are issued automatically (allow up to ~30 minutes). Then set `NEXT_PUBLIC_SITE_URL=https://getfoss.space`, redeploy, and in Admin > Integrations verify the site in Google Search Console and submit `https://getfoss.space/sitemap.xml`.

## 4. Admin panel
Open `/admin` and sign in with `ADMIN_PASSWORD`. Change `ADMIN_SESSION_SECRET` to rotate all sessions.

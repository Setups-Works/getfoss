#!/usr/bin/env bash
# Deploys GetFoss to AWS (Amplify Hosting + DynamoDB) with the AWS CLI. Safe to re-run: it updates the stack.
#
#   1. aws login            (or: aws configure / aws sso login)
#   2. cp deploy/deploy.env.example deploy/deploy.env   # fill in the values
#   3. ./deploy/deploy.sh
set -euo pipefail
cd "$(dirname "$0")/.."

ENV_FILE="${ENV_FILE:-deploy/deploy.env}"
[ -f "$ENV_FILE" ] && { set -a; . "$ENV_FILE"; set +a; }

: "${AWS_REGION:=us-east-1}"
: "${STACK_NAME:=getfoss}"
: "${DOMAIN_NAME:=getfoss.space}"
: "${ADMIN_USERS:?Set ADMIN_USERS in deploy/deploy.env (admin sign-in ids, comma-separated)}"
: "${GITHUB_BRANCH:=main}"
: "${ADMIN_SESSION_SECRET:=$(openssl rand -hex 32)}"
: "${GH_ACCESS_TOKEN:?Set GH_ACCESS_TOKEN (GitHub token Amplify uses to read the repo)}"
: "${ADMIN_PASSWORD:?Set ADMIN_PASSWORD (12+ characters)}"
export AWS_REGION AWS_DEFAULT_REGION="$AWS_REGION"

echo "→ AWS identity"
aws sts get-caller-identity --query '[Account,Arn]' --output text

echo "→ Validating template"
aws cloudformation validate-template --template-body "file://deploy/aws.yml" >/dev/null

echo "→ Deploying stack '$STACK_NAME' in $AWS_REGION"
aws cloudformation deploy \
  --stack-name "$STACK_NAME" \
  --template-file deploy/aws.yml \
  --capabilities CAPABILITY_IAM \
  --no-fail-on-empty-changeset \
  --parameter-overrides \
    "GitHubBranch=$GITHUB_BRANCH" \
    "GitHubAccessToken=$GH_ACCESS_TOKEN" \
    "AppGitHubToken=${APP_GITHUB_TOKEN:-}" \
    "DomainName=$DOMAIN_NAME" \
    "AdminUsers=$ADMIN_USERS" \
    "AdminPassword=$ADMIN_PASSWORD" \
    "AdminSessionSecret=$ADMIN_SESSION_SECRET" \
    "ScanSecret=${ADMIN_SCAN_SECRET:-}" \
    "BudgetEmail=${BUDGET_EMAIL:-}"

out() { aws cloudformation describe-stacks --stack-name "$STACK_NAME" --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text; }
APP_ID="$(out AppId)"

echo "→ Starting a build"
aws amplify start-job --app-id "$APP_ID" --branch-name "$GITHUB_BRANCH" --job-type RELEASE --query 'jobSummary.jobId' --output text

echo
echo "Default URL : $(out DefaultUrl)"
echo "Console     : $(out Console)"
if true; then
  echo
  echo "→ Add these DNS records at your registrar (Hostinger → Domains → DNS):"
  aws amplify get-domain-association --app-id "$APP_ID" --domain-name "$DOMAIN_NAME" \
    --query 'domainAssociation.{status:domainStatus,certificateVerification:certificateVerificationDNSRecord,subDomains:subDomains[].dnsRecord}' --output yaml || true
  echo "(Amplify issues the certificate once the records resolve: up to ~30 minutes.)"
fi
echo
echo "Admin sign-in: https://${DOMAIN_NAME:-<default-url>}/admin  (ID: $ADMIN_USERS)"

# Deploying GetFoss on an Oracle Cloud Always Free server

One Ubuntu server runs the site: Caddy (HTTPS) → `next start` under systemd. A timer checks `main` every
5 minutes and deploys new commits, including the daily catalog refresh. Admin data is a file on the server.

## Staying free

- Do not upgrade the Oracle account to Pay As You Go. A Free Tier account is not billed; paid resources stop when
  the trial ends.
- Create only resources marked **Always Free-eligible**, in your home region: one `VM.Standard.A1.Flex` within the
  limit your console shows (recent reports: 2 OCPUs, 12 GB) and a boot volume of about 50 GB (200 GB is the total).
- Do not add a paid load balancer, extra volumes or trial-only services while the trial credit is active.
- "Always Free" is Oracle's current offer, not a guarantee: the limits have been reduced before, and idle free
  servers can be reclaimed. Keep a copy of the data file somewhere else.
- The `getfoss.space` domain still has its yearly renewal fee.

## 1. Save the data from AWS

```bash
python3 deploy/oracle/export-data.py us-east-1 > ~/getfoss-admin.json
```

Use the region the stack is in (`AWS_REGION` in `deploy/deploy.env`). Keep the file out of the repository.

## 2. Create the server (Oracle console)

- Image: Ubuntu 24.04. Shape: `VM.Standard.A1.Flex` (Ampere), within the Always Free limit shown in your console.
- Add your SSH public key and assign a public IPv4 address.
- In the subnet's security list, add ingress rules for TCP 80 and 443 from `0.0.0.0/0`.

## 3. Set it up

```bash
scp -r deploy/oracle ubuntu@SERVER_IP:~/
ssh ubuntu@SERVER_IP 'sudo bash ~/oracle/setup.sh'
ssh -t ubuntu@SERVER_IP 'sudo nano /etc/getfoss.env'
ssh ubuntu@SERVER_IP 'sudo systemctl start getfoss-update && sudo systemctl enable --now getfoss-update.timer'
```

The admin values are the ones in `deploy/deploy.env`.

## 4. Copy the data

```bash
scp ~/getfoss-admin.json ubuntu@SERVER_IP:~/
ssh ubuntu@SERVER_IP 'sudo install -o getfoss -g getfoss -m 600 ~/getfoss-admin.json /opt/getfoss/shared/data/admin.json && rm ~/getfoss-admin.json && sudo systemctl restart getfoss'
```

## 5. Test, then switch DNS

```bash
ssh -L 3000:127.0.0.1:3000 ubuntu@SERVER_IP
```

Open <http://localhost:3000>. Then point the `A` records for `getfoss.space` and `www` at the server's IP and
remove the Amplify records. Caddy gets the certificate once DNS resolves. Changes made in the live admin panel
between the export and the switch are not copied, so repeat steps 1 and 4 just before switching.

## 6. Remove AWS

Only after the new site has worked for a few days:
`aws cloudformation delete-stack --stack-name getfoss`. The DynamoDB table is retained; delete it separately.
Also delete `.github/workflows/deploy-aws.yml` and `amplify.yml`.

## Running it

- Logs: `journalctl -u getfoss -f` and `journalctl -u getfoss-update`
- After editing `/etc/getfoss.env`: `sudo FORCE=1 getfoss-update`
- Back up `/opt/getfoss/shared/data/admin.json` regularly.
- Visitor country in analytics needs a CDN header; without CloudFront or Cloudflare in front it stays empty.
- Changes to files in `deploy/oracle/` need `setup.sh` run again; the timer only updates the site.

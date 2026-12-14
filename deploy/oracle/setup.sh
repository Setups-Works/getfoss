#!/usr/bin/env bash
# One-time setup of an Ubuntu server (Oracle Always Free, VM.Standard.A1.Flex). Safe to re-run.
#   scp -r deploy/oracle ubuntu@SERVER_IP:~/
#   ssh ubuntu@SERVER_IP 'sudo bash ~/oracle/setup.sh'
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Run with sudo" >&2; exit 1; }
here="$(cd "$(dirname "$0")" && pwd)"

echo "→ Packages"
apt-get update
DEBIAN_FRONTEND=noninteractive apt-get install -y git curl xz-utils caddy iptables-persistent

echo "→ Node.js"
if ! command -v node >/dev/null; then
  case "$(uname -m)" in aarch64) arch=arm64 ;; x86_64) arch=x64 ;; *) echo "Unsupported CPU" >&2; exit 1 ;; esac
  url=https://nodejs.org/dist/latest-v24.x
  tmp="$(mktemp -d)"
  curl -fsSL "$url/SHASUMS256.txt" -o "$tmp/sums"
  file="$(grep -o "node-v[0-9.]*-linux-$arch.tar.xz" "$tmp/sums")"
  curl -fsSL "$url/$file" -o "$tmp/$file"
  (cd "$tmp" && grep " $file\$" sums | sha256sum -c -)
  tar -xJf "$tmp/$file" -C /usr/local --strip-components=1
  rm -rf "$tmp"
fi

echo "→ User and folders"
id getfoss >/dev/null 2>&1 || useradd --system --create-home --home-dir /opt/getfoss --shell /usr/sbin/nologin getfoss
install -d -o getfoss -g getfoss -m 755 /opt/getfoss /opt/getfoss/releases /opt/getfoss/shared /opt/getfoss/shared/cache
install -d -o getfoss -g getfoss -m 700 /opt/getfoss/shared/data
[ -f /etc/getfoss.env ] || install -m 600 "$here/env.example" /etc/getfoss.env

echo "→ Services"
install -m 755 "$here/update.sh" /usr/local/bin/getfoss-update
install -m 644 "$here/getfoss.service" "$here/getfoss-update.service" "$here/getfoss-update.timer" /etc/systemd/system/
install -m 644 "$here/Caddyfile" /etc/caddy/Caddyfile
systemctl daemon-reload
systemctl enable getfoss.service caddy.service
systemctl restart caddy.service

echo "→ Firewall (Oracle's Ubuntu images block everything except SSH)"
for port in 80 443; do
  iptables -C INPUT -p tcp --dport "$port" -j ACCEPT 2>/dev/null || iptables -I INPUT -p tcp --dport "$port" -j ACCEPT
done
netfilter-persistent save

echo
echo "Next:"
echo "  1. sudo nano /etc/getfoss.env          # fill in the admin settings"
echo "  2. sudo systemctl start getfoss-update # first build, a few minutes"
echo "  3. sudo systemctl enable --now getfoss-update.timer"

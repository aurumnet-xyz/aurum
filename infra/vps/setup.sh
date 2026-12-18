#!/usr/bin/env bash
# Installs or updates Aurum on an Ubuntu/Debian VPS. Run as root (deploy.ps1 does this for you):
#   bash setup.sh <release.tgz> [site-address] [redirect-addresses]
# site-address is a domain (aurumnet.xyz, gets HTTPS from Caddy) or empty for plain HTTP on the server's IP.
# redirect-addresses (space separated, optional) answer with a permanent redirect to site-address,
# for example "www.aurumnet.xyz aurum.54-66-155-56.sslip.io".
# Safe to re-run: it adds what is missing and never touches other sites on the server.
set -euo pipefail
TGZ="$1"; SITE="${2:-}"; REDIRECTS="${3:-}"
APP=/opt/aurum; PORT=3300; NODE_MAJOR=22

# Node.js 22, unless a recent enough Node is already installed
if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 20 ]; then
  apt-get update -y && apt-get install -y ca-certificates curl gnupg
  curl -fsSL "https://deb.nodesource.com/setup_${NODE_MAJOR}.x" | bash -
  apt-get install -y nodejs
fi

# service user, release folder, swap for small instances (next build needs ~1.5 GB)
id aurum >/dev/null 2>&1 || useradd --system --home "$APP" --shell /usr/sbin/nologin aurum
install -d -o aurum -g aurum -m 755 "$APP" "$APP/releases"
install -d -o aurum -g aurum -m 750 "$APP/data"   # /admin settings (CA, X); survives deploys
if [ "$(awk '/MemTotal/{print int($2/1024)}' /proc/meminfo)" -lt 1800 ] && ! swapon --show | grep -q .; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

# unpack, install, build as the service user
REL="$APP/releases/$(date +%Y%m%d-%H%M%S)"
install -d -o aurum -g aurum "$REL"
tar -xzf "$TGZ" -C "$REL" && chown -R aurum:aurum "$REL"
[ -f /etc/aurum/web.env ] && cp /etc/aurum/web.env "$REL/.env.production.local" && chown aurum:aurum "$REL/.env.production.local"
# low priority so the other apps on a shared server stay responsive
sudo -u aurum -H nice -n 10 bash -c "cd '$REL' && npm ci --no-audit --no-fund && NEXT_TELEMETRY_DISABLED=1 npm run build"
ln -sfn "$REL" "$APP/current"

# systemd unit
cat > /etc/systemd/system/aurum-web.service <<EOF
[Unit]
Description=Aurum web (Next.js)
After=network.target

[Service]
User=aurum
WorkingDirectory=$APP/current
Environment=NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=$PORT HOSTNAME=127.0.0.1
ExecStart=/usr/bin/env npm run start -- -p $PORT -H 127.0.0.1
Restart=always
RestartSec=3
NoNewPrivileges=true
ProtectSystem=full
ProtectHome=true

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable aurum-web >/dev/null
systemctl restart aurum-web

# reverse proxy: reuse Caddy or nginx if present, otherwise install Caddy
ADDR="${SITE:-:80}"
if command -v caddy >/dev/null || ! command -v nginx >/dev/null; then
  if ! command -v caddy >/dev/null; then
    apt-get install -y debian-keyring debian-archive-keyring apt-transport-https curl
    curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
    curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
    apt-get update -y && apt-get install -y caddy
    : > /etc/caddy/Caddyfile
  fi
  # the aurum block, rebuilt on every deploy so a new domain or redirect takes effect
  BLOCK=$(
    printf '# aurum-begin\n%s {\n\tencode zstd gzip\n\treverse_proxy 127.0.0.1:%s\n}\n' "$ADDR" "$PORT"
    if [ -n "$REDIRECTS" ] && [ -n "$SITE" ]; then
      printf '%s {\n\tredir https://%s{uri} permanent\n}\n' "$(echo $REDIRECTS | sed 's/ /, /g')" "$SITE"
    fi
    printf '# aurum-end'
  )
  CUR=$(sed -n '/^# aurum-begin$/,/^# aurum-end$/p' /etc/caddy/Caddyfile)
  if [ "$CUR" != "$BLOCK" ]; then
    BAK="/etc/caddy/Caddyfile.bak-$(date +%Y%m%d-%H%M%S)-pre-aurum"
    cp /etc/caddy/Caddyfile "$BAK"
    sed -i '/^# aurum-begin$/,/^# aurum-end$/d' /etc/caddy/Caddyfile
    printf '%s\n' "$BLOCK" >> /etc/caddy/Caddyfile
    if ! caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile; then
      cp "$BAK" /etc/caddy/Caddyfile; echo "Caddyfile did not validate: restored $BAK" >&2; exit 1
    fi
    # reload keeps every other site up; never restart a shared Caddy
    systemctl reload caddy
  fi
else
  NAME="${SITE:-_}"
  cat > /etc/nginx/sites-available/aurum <<EOF
server {
  listen 80;
  server_name $NAME;
  location / {
    proxy_pass http://127.0.0.1:$PORT;
    proxy_set_header Host \$host;
    proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto \$scheme;
  }
}
EOF
  ln -sfn /etc/nginx/sites-available/aurum /etc/nginx/sites-enabled/aurum
  nginx -t && systemctl reload nginx
fi

# keep the last three releases
ls -1dt "$APP"/releases/* | tail -n +4 | xargs -r rm -rf
for i in $(seq 1 30); do curl -fsS -o /dev/null "http://127.0.0.1:$PORT/" && break; sleep 1; done
curl -fsS -o /dev/null -w "aurum-web: HTTP %{http_code}\n" "http://127.0.0.1:$PORT/"
echo "setup done: $REL"

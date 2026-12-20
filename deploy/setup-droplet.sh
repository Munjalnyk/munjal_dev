#!/usr/bin/env bash
# Sets up a fresh Ubuntu 24.04 droplet for munjal.dev, or applies changed deploy/ files to a
# droplet that is already set up. Safe to run again.
#
#   git clone https://github.com/Munjalnyk/munjal_dev.git ~/munjal_dev
#   sudo bash ~/munjal_dev/deploy/setup-droplet.sh
#
# What it does:
#   - installs Caddy (from Caddy's own repository), Node.js (NodeSource) and a few tools
#   - firewall (SSH, HTTP and HTTPS only), automatic security updates, swap on small droplets
#   - users: "deploy" builds the site, "analytics" runs the analytics server
#   - checks the repo out to /srv/munjal.dev/repo
#   - /etc/munjal-analytics.env: the analytics settings and the dashboard password hash
#   - systemd units: the analytics server, a monthly location-data update, a daily backup
#   - /usr/local/sbin/munjal-update (deploy/update-site.sh), then runs it for the first deploy
#   - /etc/caddy/Caddyfile from deploy/Caddyfile
#
# Settings (environment variables, all optional):
#   BRANCH       the branch to deploy    default: the branch of the copy you run this from
#   REPO_URL     the repository          default: the "origin" of the copy you run this from
#   NODE_MAJOR   Node.js major version   default: 24
#
# The full walk-through: docs/deploy-digitalocean.md
set -euo pipefail

DOMAIN=munjal.dev
SRC_DIR=/srv/munjal.dev
SRC=$SRC_DIR/repo
WEB_DIR=/var/www/munjal.dev
APP_DIR=/opt/munjal-analytics
ENV_FILE=/etc/munjal-analytics.env
DEPLOY_USER=deploy
NODE_MAJOR=${NODE_MAJOR:-24}
UNITS=(munjal-analytics.service munjal-geo-update.service munjal-geo-update.timer munjal-backup.service munjal-backup.timer)
HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)

log() { printf '\n\033[1;33m==>\033[0m %s\n' "$*"; }
note() { printf '    %s\n' "$*"; }
die() { printf '\033[1;31mError:\033[0m %s\n' "$*" >&2; exit 1; }
as_deploy() { sudo -u "$DEPLOY_USER" -H -- "$@"; }

[[ $EUID -eq 0 ]] || die "run as root: sudo bash $0"
[[ -f $HERE/deploy/Caddyfile && -f $HERE/analytics/server.mjs ]] || die "run this from a full copy of the repo"
# shellcheck disable=SC1091
. /etc/os-release
[[ ${ID:-} == ubuntu ]] || note "Warning: this script is written for Ubuntu 24.04; this is ${PRETTY_NAME:-an unknown system}."

export DEBIAN_FRONTEND=noninteractive NEEDRESTART_MODE=a
APT_OPTS=(-y -q -o Dpkg::Options::=--force-confdef -o Dpkg::Options::=--force-confold)

log "Installing system updates and packages"
apt-get update -q
apt-get upgrade "${APT_OPTS[@]}"
apt-get install "${APT_OPTS[@]}" ca-certificates curl gnupg git rsync sudo ufw unattended-upgrades \
	debian-keyring debian-archive-keyring apt-transport-https
if [[ ! -f /etc/apt/sources.list.d/caddy-stable.list ]]; then
	curl -fsSL https://dl.cloudsmith.io/public/caddy/stable/gpg.key | gpg --batch --yes --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
	curl -fsSL https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt >/etc/apt/sources.list.d/caddy-stable.list
	chmod o+r /usr/share/keyrings/caddy-stable-archive-keyring.gpg /etc/apt/sources.list.d/caddy-stable.list
fi
if ! grep -qs "node_$NODE_MAJOR.x" /etc/apt/sources.list.d/nodesource.list; then
	install -d -m 755 /etc/apt/keyrings
	curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | gpg --batch --yes --dearmor -o /etc/apt/keyrings/nodesource.gpg
	echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_$NODE_MAJOR.x nodistro main" >/etc/apt/sources.list.d/nodesource.list
fi
apt-get update -q
apt-get install "${APT_OPTS[@]}" caddy nodejs
node -e 'const [a, b] = process.versions.node.split(".").map(Number); process.exit(a > 22 || (a === 22 && b >= 13) ? 0 : 1)' ||
	die "Node.js $(node -v) is too old: the analytics server needs 22.13 or newer"
note "Caddy $(caddy version | cut -d' ' -f1), Node.js $(node -v)"

mem_mb=$(awk '/MemTotal/ { print int($2 / 1024) }' /proc/meminfo)
if ((mem_mb < 2000)) && [[ -z $(swapon --show --noheadings) ]]; then
	log "Adding 1 GB of swap (this droplet has $mem_mb MB of memory; a site build needs about 400 MB)"
	fallocate -l 1G /swapfile
	chmod 600 /swapfile
	mkswap /swapfile >/dev/null
	swapon /swapfile
	grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' >>/etc/fstab
fi

log "Firewall: SSH, HTTP and HTTPS only"
ssh_ports=$(sshd -T 2>/dev/null | awk '$1 == "port" { print $2 }')
for port in ${ssh_ports:-22}; do ufw allow "$port/tcp" >/dev/null; done
ufw allow 80/tcp >/dev/null
ufw allow 443/tcp >/dev/null
ufw allow 443/udp >/dev/null # HTTP/3
ufw --force enable >/dev/null
note "$(ufw status | head -1)"

log "Automatic security updates"
cat >/etc/apt/apt.conf.d/20auto-upgrades <<'EOF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
EOF

log "Users and folders"
id analytics &>/dev/null || useradd --system --user-group --home-dir /var/lib/munjal-analytics --no-create-home --shell /usr/sbin/nologin analytics
id "$DEPLOY_USER" &>/dev/null || useradd --create-home --shell /bin/bash "$DEPLOY_USER"
install -d -m 755 -o "$DEPLOY_USER" -g "$DEPLOY_USER" "$SRC_DIR"
install -d -m 755 "$WEB_DIR" "$WEB_DIR/releases" "$APP_DIR"

if [[ ! -d $SRC/.git ]]; then
	REPO_URL=${REPO_URL:-$(git -c safe.directory="$HERE" -C "$HERE" remote get-url origin 2>/dev/null || true)}
	BRANCH=${BRANCH:-$(git -c safe.directory="$HERE" -C "$HERE" rev-parse --abbrev-ref HEAD 2>/dev/null || true)}
	[[ -n $REPO_URL && -n $BRANCH && $BRANCH != HEAD ]] || die "can't tell which repository and branch to deploy: set REPO_URL and BRANCH"
	if [[ $REPO_URL == git@* || $REPO_URL == ssh://* ]]; then
		# a private repository: the deploy user reads it with its own read-only key
		home=$(getent passwd "$DEPLOY_USER" | cut -d: -f6)
		key=$home/.ssh/id_ed25519
		if [[ ! -f $key ]]; then
			as_deploy mkdir -p -m 700 "$home/.ssh"
			as_deploy ssh-keygen -q -t ed25519 -N '' -C "deploy@$(hostname)" -f "$key"
		fi
		as_deploy bash -c 'ssh-keyscan -t ed25519 github.com 2>/dev/null >>~/.ssh/known_hosts && sort -u -o ~/.ssh/known_hosts ~/.ssh/known_hosts'
		until as_deploy git ls-remote "$REPO_URL" HEAD &>/dev/null; do
			[[ -t 0 ]] || die "the deploy user can't read $REPO_URL: add $key.pub as a deploy key on GitHub"
			log "Add this key on GitHub: the repository > Settings > Deploy keys > Add deploy key (leave write access off)"
			cat "$key.pub"
			read -rp "    Press Enter once it's added... " _
		done
	fi
	log "Cloning $REPO_URL ($BRANCH) to $SRC"
	as_deploy git clone --quiet --depth 1 --branch "$BRANCH" "$REPO_URL" "$SRC"
fi

log "Analytics settings: $ENV_FILE"
if [[ ! -f $ENV_FILE ]]; then
	install -m 600 -o root -g root "$HERE/analytics/.env.example" "$ENV_FILE"
	note "Created it from analytics/.env.example"
fi
chown root:root "$ENV_FILE"
chmod 600 "$ENV_FILE"
if grep -qE '^ADMIN_PASSWORD_HASH=[[:space:]]*$' "$ENV_FILE"; then
	if [[ -t 0 ]]; then
		note "Choose the password for the dashboard at https://$DOMAIN/admin (at least 12 characters)."
		line=$(as_deploy node "$SRC/analytics/scripts/hash-password.mjs") || die "no password was set; run this script again"
		tmp=$(mktemp)
		awk -v line="$line" '/^ADMIN_PASSWORD_HASH=/ { print line; next } { print }' "$ENV_FILE" >"$tmp"
		install -m 600 -o root -g root "$tmp" "$ENV_FILE"
		rm -f "$tmp"
		note "Saved the password hash (the password itself is not stored)."
	else
		note "No dashboard password yet: the login stays disabled until you set one (see the docs)."
	fi
fi

log "systemd units"
for unit in "${UNITS[@]}"; do install -m 644 "$HERE/deploy/$unit" "/etc/systemd/system/$unit"; done
systemctl daemon-reload
systemctl enable --quiet munjal-analytics.service munjal-geo-update.timer munjal-backup.timer
systemctl start munjal-geo-update.timer munjal-backup.timer

log "Deploying the site"
install -m 755 -o root -g root "$HERE/deploy/update-site.sh" /usr/local/sbin/munjal-update
/usr/local/sbin/munjal-update

geo_file=$(sed -n 's/^GEO_CITY_FILE=//p' "$ENV_FILE")
if [[ ! -f ${geo_file:-/nonexistent} ]]; then
	log "Downloading the location data (DB-IP Lite, about 70 MB)"
	systemctl start munjal-geo-update.service ||
		note "The download failed. The site and analytics work without it; retry with: sudo systemctl start munjal-geo-update"
fi

log "Caddy: /etc/caddy/Caddyfile"
if ! cmp -s "$HERE/deploy/Caddyfile" /etc/caddy/Caddyfile; then
	caddy validate --config "$HERE/deploy/Caddyfile" --adapter caddyfile >/dev/null 2>&1 ||
		die "deploy/Caddyfile is not valid; see: caddy validate --config $HERE/deploy/Caddyfile"
	[[ -f /etc/caddy/Caddyfile ]] && cp /etc/caddy/Caddyfile "/etc/caddy/Caddyfile.bak.$(date +%Y%m%d-%H%M%S)"
	install -m 644 "$HERE/deploy/Caddyfile" /etc/caddy/Caddyfile
	note "Installed (the old one is kept as Caddyfile.bak.*)"
fi
systemctl enable --quiet caddy
systemctl reload caddy 2>/dev/null || systemctl restart caddy

log "Checking DNS"
public_ip=$(curl -fsS --max-time 3 http://169.254.169.254/metadata/v1/interfaces/public/0/ipv4/address 2>/dev/null || hostname -I | awk '{ print $1 }')
dns_ip=$(getent ahostsv4 "$DOMAIN" | awk 'NR == 1 { print $1 }')
if [[ -n $public_ip && $dns_ip == "$public_ip" ]]; then
	note "$DOMAIN points to this droplet ($public_ip). Caddy gets the HTTPS certificate by itself."
else
	note "$DOMAIN points to ${dns_ip:-nothing}, not to this droplet (${public_ip:-unknown})."
	note "Preview the droplet first through an SSH tunnel, from your own computer:"
	note "  ssh -L 8080:127.0.0.1:8080 root@${public_ip:-<droplet-ip>}    then open http://localhost:8080"
	note "When it looks right, point $DOMAIN and www.$DOMAIN here (see the docs), then run:"
	note "  sudo systemctl restart caddy"
fi

log "Done"
note "Site:        https://$DOMAIN"
note "Dashboard:   https://$DOMAIN/admin"
note "Deploy the newest commit:   sudo munjal-update      (undo: sudo munjal-update --rollback)"
note "Settings:    sudo nano $ENV_FILE   then   sudo systemctl restart munjal-analytics"
note "Logs:        journalctl -u munjal-analytics -e      journalctl -u caddy -e"
note "Timers:      systemctl list-timers 'munjal-*'"
if [[ -f /var/run/reboot-required ]]; then note "The system updates need a restart: sudo reboot"; fi

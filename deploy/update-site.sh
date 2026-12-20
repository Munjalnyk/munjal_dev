#!/usr/bin/env bash
# Deploys the newest commit of the site on the droplet:
#   1. pulls the branch into /srv/munjal.dev/repo
#   2. builds it as the unprivileged "deploy" user (npm ci, npm run build)
#   3. publishes dist/ as a new release and switches to it in one step, so visitors never
#      see a half-copied site
#   4. copies the analytics server code to /opt/munjal-analytics and restarts it
#
#   sudo munjal-update                 deploy the newest commit of the current branch
#   sudo BRANCH=easy munjal-update     switch to another branch and deploy it
#   sudo munjal-update --rollback      go back to the previous release of the site
#
# setup-droplet.sh installs this file as /usr/local/sbin/munjal-update. It never applies
# changes to the Caddyfile or the systemd units; re-run setup-droplet.sh for those.
set -euo pipefail

SRC=${SRC:-/srv/munjal.dev/repo}
WEB_DIR=${WEB_DIR:-/var/www/munjal.dev}
APP_DIR=${APP_DIR:-/opt/munjal-analytics}
DEPLOY_USER=${DEPLOY_USER:-deploy}
KEEP_RELEASES=${KEEP_RELEASES:-5}
# hashed files from earlier releases stay available this many days, for pages that are already open
KEEP_ASSETS_DAYS=${KEEP_ASSETS_DAYS:-7}

log() { printf '\033[1;33m==>\033[0m %s\n' "$*"; }
die() { printf '\033[1;31mError:\033[0m %s\n' "$*" >&2; exit 1; }
as_deploy() { sudo -u "$DEPLOY_USER" -H -- "$@"; }
have_systemd() { [[ -d /run/systemd/system ]]; }

[[ $EUID -eq 0 ]] || die "run as root: sudo munjal-update"
[[ -d $SRC/.git ]] || die "no checkout at $SRC (run setup-droplet.sh first)"

# one update at a time (a push-triggered deploy and a manual one could overlap)
exec 9>/run/munjal-update.lock
flock -n 9 || die "another update is running"

switch_to() {
	ln -sfn "$1" "$WEB_DIR/current.new"
	mv -T "$WEB_DIR/current.new" "$WEB_DIR/current"
}

if [[ ${1:-} == --rollback ]]; then
	current=$(readlink -f "$WEB_DIR/current" || true)
	previous=$(find "$WEB_DIR/releases" -mindepth 1 -maxdepth 1 -type d ! -name '*.tmp' | sort | grep -B1 -Fx "$current" | grep -vFx "$current" || true)
	[[ -n $previous ]] || die "there is no earlier release to go back to"
	switch_to "$previous"
	log "The site is back on release $(basename "$previous")."
	log "The analytics server was not changed. To roll that back too, deploy an older commit."
	exit 0
fi

BRANCH=${BRANCH:-$(as_deploy git -C "$SRC" rev-parse --abbrev-ref HEAD)}
log "Fetching $BRANCH"
as_deploy git -C "$SRC" fetch --quiet --depth 1 origin "$BRANCH"
as_deploy git -C "$SRC" checkout --quiet --force -B "$BRANCH" FETCH_HEAD
commit=$(as_deploy git -C "$SRC" log -1 --format='%h %s')

log "Building $commit"
# shellcheck disable=SC2016 # $1 is expanded by the inner shell
as_deploy bash -c 'cd "$1" && npm ci --no-audit --no-fund --loglevel=error && npm run build' _ "$SRC"

dist=$SRC/dist
[[ -d $dist && ! -L $dist && -f $dist/index.html ]] || die "the build produced no dist/index.html"
[[ -z $(find "$dist" -type l -print -quit) ]] || die "dist/ contains symbolic links; refusing to publish it"

log "Publishing"
release=$WEB_DIR/releases/$(date -u +%Y%m%d-%H%M%S)
install -d -m 755 "$WEB_DIR/releases"
# half-copied releases left by an update that failed part-way (disk full, power cut)
find "$WEB_DIR/releases" -mindepth 1 -maxdepth 1 -name '*.tmp' -exec rm -rf {} +
cp -R "$dist" "$release.tmp"
# Pages that are open during a deploy may still ask for the old release's lazy-loaded files:
# hard-link recent ones in (a link keeps the date the file first appeared, so they age out)
previous=$(readlink -f "$WEB_DIR/current" || true)
if [[ -n $previous && -d $previous/assets ]]; then
	(cd "$previous/assets" && find . -type f -mtime "-$KEEP_ASSETS_DAYS") | while IFS= read -r f; do
		if [[ ! -e $release.tmp/assets/$f ]]; then
			install -d -m 755 "$(dirname "$release.tmp/assets/$f")"
			ln "$previous/assets/$f" "$release.tmp/assets/$f"
		fi
	done
fi
chown -R root:root "$release.tmp"
chmod -R u=rwX,go=rX "$release.tmp"
mv -T "$release.tmp" "$release"
switch_to "$release"
# keep the newest few releases for --rollback
find "$WEB_DIR/releases" -mindepth 1 -maxdepth 1 -type d ! -name '*.tmp' | sort | head -n "-$KEEP_RELEASES" | while IFS= read -r old; do
	[[ $old != "$release" ]] && rm -rf "$old"
done

log "Updating the analytics server"
install -d -m 755 "$APP_DIR"
rsync -a --delete --safe-links --chown=root:root --chmod=D755,F644 \
	--exclude /data/ --exclude /.env --exclude /test/ --exclude /node_modules/ \
	"$SRC/analytics/" "$APP_DIR/"
if have_systemd; then
	systemctl restart munjal-analytics.service
	for _ in $(seq 20); do
		curl -fsS -o /dev/null http://127.0.0.1:8787/api/health 2>/dev/null && break
		sleep 0.5
	done
	curl -fsS -o /dev/null http://127.0.0.1:8787/api/health || die "the analytics server did not come back; see: journalctl -u munjal-analytics -e"
else
	log "No systemd here: restart the analytics server yourself"
fi

# config files are applied by setup-droplet.sh only; say when the repo has newer ones
stale=()
for pair in Caddyfile:/etc/caddy/Caddyfile update-site.sh:/usr/local/sbin/munjal-update \
	munjal-analytics.service:/etc/systemd/system/munjal-analytics.service \
	munjal-geo-update.service:/etc/systemd/system/munjal-geo-update.service \
	munjal-geo-update.timer:/etc/systemd/system/munjal-geo-update.timer \
	munjal-backup.service:/etc/systemd/system/munjal-backup.service \
	munjal-backup.timer:/etc/systemd/system/munjal-backup.timer; do
	cmp -s "$SRC/deploy/${pair%%:*}" "${pair#*:}" || stale+=("${pair%%:*}")
done
if ((${#stale[@]})); then
	log "Changed in the repo but not applied: ${stale[*]}"
	log "Apply them with: sudo bash $SRC/deploy/setup-droplet.sh"
fi

log "Done: $commit is live (release $(basename "$release"))."

# Hosting munjal.dev on DigitalOcean

This puts the site and its own analytics on one DigitalOcean droplet. No third-party services:
the visit data stays in one SQLite file on the droplet.

```
visitor ──HTTPS──▶ Caddy (on the droplet)
                    ├── the site: static files in /var/www/munjal.dev/current
                    └── /api/*, /admin ──▶ analytics server (Node.js, 127.0.0.1:8787)
                                            └── /var/lib/munjal-analytics/analytics.db
```

- **Caddy** serves the site, gets and renews the HTTPS certificate by itself, and passes
  `/api/*` and `/admin` to the analytics server. It keeps no access log.
- **The analytics server** (`analytics/`) takes the visit data from the site's tracker
  (`src/lib/analytics.ts`) and serves the dashboard at `/admin`.
- **Timers** download the free DB-IP location data once a month and back up the database
  every day.

Why a droplet and not App Platform: the analytics data is a file on disk, and App Platform's
containers lose their disk on every deploy. A droplet keeps it.

## 1. Create the droplet

In the DigitalOcean control panel: **Create → Droplets**.

| Setting | Choose |
|---|---|
| Region | Sydney (closest to you) |
| Image | Ubuntu 24.04 (LTS) x64 |
| Size | Basic, Regular, 1 GB memory. 512 MB also works; the setup adds swap for the build. |
| Authentication | SSH key (not a password) |
| Advanced | Turn on IPv6 |
| Backups (optional) | Weekly backups copy the whole disk, database included. They cost extra. |

Note the droplet's IPv4 and IPv6 addresses.

## 2. Run the setup script

From your computer:

```bash
ssh root@<droplet-ip>
git clone --branch <branch> https://github.com/Munjalnyk/munjal_dev.git ~/munjal_dev
bash ~/munjal_dev/deploy/setup-droplet.sh
```

Use the branch you want live, for example `easy` once these changes are merged into it.
The script deploys whichever branch you cloned; to change it later, see
[Deploy changes](#6-deploy-changes).

It takes about five minutes and asks once for the dashboard password (at least 12
characters). It installs Caddy and Node.js, turns on the firewall (SSH, HTTP and HTTPS only)
and automatic security updates, builds the site and starts everything. It is safe to run again.

If the repository is private, clone it with the SSH address instead
(`git@github.com:Munjalnyk/munjal_dev.git`). The script then makes a key for the droplet,
shows it and waits while you add it on GitHub under the repository's
**Settings → Deploy keys** (leave write access off).

## 3. Look at it before switching the domain

The droplet answers on a private preview address that only you can reach, through SSH:

```bash
ssh -L 8080:127.0.0.1:8080 root@<droplet-ip>
```

Leave that open and visit http://localhost:8080 (the site) and http://localhost:8080/admin
(the dashboard). Visits through the preview are not counted: the tracker only runs on
munjal.dev.

## 4. Point munjal.dev at the droplet

Change the DNS records where munjal.dev's DNS is managed now (your registrar, or Vercel if it
uses Vercel's name servers):

| Type | Name | Value |
|---|---|---|
| A | `@` | droplet IPv4 |
| AAAA | `@` | droplet IPv6 |
| A | `www` | droplet IPv4 |
| AAAA | `www` | droplet IPv6 |

Delete the old `@` and `www` records that point to Vercel (usually `76.76.21.21` and
`cname.vercel-dns.com`). The `test` record can stay on Vercel if you still want preview
deploys there.

Once `dig +short munjal.dev` shows the droplet's address, run this on the droplet so Caddy
asks for the certificate straight away instead of at its next retry:

```bash
systemctl restart caddy
```

Then open https://munjal.dev. If the browser warns about the certificate, wait a minute and
check `journalctl -u caddy -e`.

## 5. Use the dashboard

Sign in at https://munjal.dev/admin.

- **Leave your own visits out.** Open https://munjal.dev/?notrack=1 once in each browser
  you use, or use the button on https://munjal.dev/privacy. `?notrack=0` counts you again.
- **Tracked links.** Under *Tracked links*, make a link for each place you share the site
  (LinkedIn, your CV, a job application). It gives you an address like
  `https://munjal.dev/?ref=linkedin`; visits through it show up under that name.
- **Live** shows who is on the site right now, **Pages** and **Attention** show how long
  each page and each section was on screen, **Audience** shows places and networks.

## 6. Deploy changes

Push to the branch, then on the droplet:

```bash
munjal-update                # build and publish the newest commit (as root; otherwise use sudo)
munjal-update --rollback     # put the previous version of the site back
BRANCH=easy munjal-update    # switch to another branch and deploy it
```

The switch to the new version happens in one step, so visitors never see a half-copied
site, and files from the previous version stay available for a week for pages that are
already open.

`munjal-update` never changes the server's configuration. When `deploy/Caddyfile` or a
`deploy/*.service` or `*.timer` file changes, it says so; apply them with:

```bash
bash /srv/munjal.dev/repo/deploy/setup-droplet.sh
```

### Deploy on every push (optional)

This replaces Vercel's automatic deploys. A GitHub Action logs in with a key that can only run
`munjal-update`.

1. On your computer, make a key just for this: `ssh-keygen -t ed25519 -N '' -f munjal-deploy`
2. On the droplet, let the `deploy` user run the update, and only with that key:

   ```bash
   echo 'deploy ALL=(root) NOPASSWD: /usr/local/sbin/munjal-update' > /etc/sudoers.d/munjal-update
   chmod 440 /etc/sudoers.d/munjal-update
   install -d -m 700 -o deploy -g deploy /home/deploy/.ssh
   key='ssh-ed25519 AAAA...'   # paste the whole line from munjal-deploy.pub
   echo "command=\"sudo /usr/local/sbin/munjal-update\",restrict $key" >> /home/deploy/.ssh/authorized_keys
   chown deploy:deploy /home/deploy/.ssh/authorized_keys
   ```

3. On GitHub, under the repository's **Settings → Secrets and variables → Actions**, add:
   - `DROPLET_HOST`: the droplet's IP address (or munjal.dev)
   - `DROPLET_SSH_KEY`: the contents of the private key file `munjal-deploy`
   - `DROPLET_KNOWN_HOSTS`: the output of `ssh-keyscan <droplet-ip>`
4. Copy `deploy/github-actions-deploy.yml.example` to `.github/workflows/deploy.yml`, set the
   branch in it, and push.

## 7. Settings

The analytics settings are in `/etc/munjal-analytics.env` (only root can read it). After a
change, run `systemctl restart munjal-analytics`. The ones you are most likely to touch:

| Setting | Default | What it does |
|---|---|---|
| `DASHBOARD_TZ` | `Australia/Sydney` | The time zone of days and hours in the dashboard |
| `IP_MODE` | `truncated` | `truncated` keeps only the network part of an IP, `none` keeps none |
| `IP_RETENTION_DAYS` | `30` | Stored IPs are wiped after this many days |
| `DATA_RETENTION_DAYS` | `730` | All visit data older than this is deleted (`0` keeps everything) |

The privacy page (`src/pages/privacy.tsx`) states the retention periods and the hosting.
Change it too if you change these.

**New dashboard password:**

```bash
sudo -u deploy node /srv/munjal.dev/repo/analytics/scripts/hash-password.mjs
nano /etc/munjal-analytics.env        # replace the ADMIN_PASSWORD_HASH= line with the new one
systemctl restart munjal-analytics
```

Devices that are already signed in stay signed in until they sign out or their 30 days run
out.

## 8. Backups

Once a day a checked, compressed copy of the database goes to
`/var/lib/munjal-analytics/backups/`; the newest 14 are kept. They are on the same disk as
the database, so now and then copy them to your computer:

```bash
scp -r root@<droplet-ip>:/var/lib/munjal-analytics/backups ./munjal-analytics-backups
```

To make one now: `systemctl start munjal-backup`. To restore one:

```bash
systemctl stop munjal-analytics
cd /var/lib/munjal-analytics
mv analytics.db analytics.db.before-restore
rm -f analytics.db-wal analytics.db-shm
gunzip -c backups/analytics-YYYYMMDD-HHMMSS.db.gz > analytics.db
chown analytics:analytics analytics.db && chmod 600 analytics.db
systemctl start munjal-analytics
```

## 9. Location data

Places and networks come from the free DB-IP Lite databases, looked up on the droplet itself;
no address is ever sent anywhere. A timer downloads the new month's files on the 3rd of each
month (`systemctl start munjal-geo-update` does it now). DB-IP Lite is licensed CC BY 4.0, so
keep the "IP geolocation by DB-IP" credit: it is on the privacy page and in the dashboard's
settings.

## 10. When something is wrong

| Check | Command |
|---|---|
| Is everything running? | `systemctl status caddy munjal-analytics` |
| Analytics server log | `journalctl -u munjal-analytics -e` |
| Caddy log (certificates, config) | `journalctl -u caddy -e` |
| Does the analytics server answer? | `curl -s http://127.0.0.1:8787/api/health` |
| When do the timers run? | `systemctl list-timers 'munjal-*'` |
| Which version is live? | `ls -l /var/www/munjal.dev/current` |

Neither log records individual visits: Caddy has no access log, and the analytics server only
logs start-up, maintenance and errors.

## Where things are

| Path | What |
|---|---|
| `/srv/munjal.dev/repo` | The checkout that gets built (replaced on every deploy: don't edit it) |
| `/var/www/munjal.dev/releases/` | The last five builds; `current` points to the live one |
| `/opt/munjal-analytics` | The analytics server's code |
| `/var/lib/munjal-analytics` | The database, the location files and the backups |
| `/etc/munjal-analytics.env` | Analytics settings and the password hash |
| `/etc/caddy/Caddyfile` | Caddy's config (from `deploy/Caddyfile`) |
| `/usr/local/sbin/munjal-update` | The deploy command (from `deploy/update-site.sh`) |

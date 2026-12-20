import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { hashPassword } from '../lib/auth.mjs'
import { createApp } from '../server.mjs'

export const PASSWORD = 'test-password-123'
export const CHROME_MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
export const SAFARI_IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'

// Real DB-IP files are optional: point GEO_CITY_FILE / GEO_ASN_FILE at them to test lookups
export const GEO = { city: process.env.GEO_CITY_FILE ?? '', asn: process.env.GEO_ASN_FILE ?? '' }

/** A full app on a temporary database, listening on a random port. */
export async function startApp(overrides = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'mn-analytics-'))
  const cfg = {
    port: 0,
    host: '127.0.0.1',
    dbFile: join(dir, 'test.db'),
    cityFile: GEO.city,
    asnFile: GEO.asn,
    passwordHash: hashPassword(PASSWORD),
    siteHosts: ['munjal.dev', 'www.munjal.dev', 'test.munjal.dev', 'localhost', '127.0.0.1'],
    allowedOrigins: ['https://munjal.dev'],
    publicUrl: 'https://munjal.dev',
    ipMode: 'truncated',
    ipRetentionDays: 30,
    dataRetentionDays: 0,
    tz: 'Australia/Sydney',
    trustProxy: true,
    clientIpHeader: '',
    cookieSecure: false,
    sessionDays: 30,
    ...overrides,
  }
  const app = createApp(cfg)
  await new Promise((ok) => app.server.listen(0, '127.0.0.1', ok))
  const base = `http://127.0.0.1:${app.server.address().port}`
  let cookie = ''

  const api = async (path, { method = 'GET', body, headers = {} } = {}) => {
    const res = await fetch(base + path, {
      method,
      headers: { ...(cookie ? { Cookie: cookie } : {}), ...headers },
      body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
    })
    const type = res.headers.get('content-type') ?? ''
    const data = type.includes('json') ? await res.json() : await res.text()
    return { status: res.status, headers: res.headers, data }
  }

  return {
    app,
    cfg,
    base,
    api,
    /** POST a tracker beacon as a browser would */
    beacon: (body, { ip = '129.94.0.1', ua = CHROME_MAC, origin = 'https://munjal.dev' } = {}) =>
      api('/api/e', { method: 'POST', body, headers: { 'User-Agent': ua, Origin: origin, 'X-Forwarded-For': ip, 'Content-Type': 'text/plain' } }),
    async login(password = PASSWORD) {
      const r = await api('/api/admin/login', { method: 'POST', body: { password }, headers: { Origin: base } })
      const set = r.headers.get('set-cookie')
      if (set) cookie = set.split(';')[0]
      return r
    },
    /** same-origin write from the dashboard */
    write: (path, method, body) => api(path, { method, body, headers: { Origin: base } }),
    async close() {
      await new Promise((ok) => app.server.close(ok))
      app.db.close()
      rmSync(dir, { recursive: true, force: true })
    },
  }
}

let n = 0
/** Ids in the format the tracker makes */
export const id = (prefix) => `${prefix}${String(++n).padStart(8, '0')}`

import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import { SAFARI_IPHONE, id, startApp } from './helpers.mjs'

describe('collect → store → report', () => {
  let t
  before(async () => {
    t = await startApp()
  })
  after(() => t.close())

  const vid = id('visitor')
  const sid = id('session')
  const pid1 = id('pageview')
  const pid2 = id('pageview')

  it('stores a first page view with attribution', async () => {
    const now = Date.now()
    const r = await t.beacon({
      v: 1,
      now,
      vid,
      sid,
      pv: {
        pid: pid1,
        t0: now - 1000,
        path: '/?utm_source=ignored-in-path#top',
        title: 'Munjal Nayak',
        ref: 'https://www.linkedin.com/feed/',
        q: { utm_campaign: 'resume-dec' },
        sw: 1512,
        sh: 982,
        vw: 1440,
        vh: 900,
        lang: 'en-AU',
        tz: 'Australia/Sydney',
        theme: 'dark',
      },
    })
    assert.equal(r.status, 200)
    const s = t.app.db.get('SELECT * FROM sessions WHERE id = ?', sid)
    assert.equal(s.source, 'LinkedIn')
    assert.equal(s.medium, 'social')
    assert.equal(s.campaign, 'resume-dec')
    assert.equal(s.entry_path, '/')
    assert.equal(s.browser, 'Chrome')
    assert.equal(s.screen, '1512x982')
    assert.equal(s.is_new, 1)
    assert.equal(s.ip, '129.94.0.0', 'IP is truncated by default')
  })

  it('gives each page one name', async () => {
    const now = Date.now()
    const sidP = id('session')
    for (const [i, path] of ['/projects/led-power-box.html', '/projects/led-power-box/', '/index.html'].entries())
      await t.beacon({ v: 1, now, vid: id('visitor'), sid: sidP, pv: { pid: id('pageview'), t0: now + i, path, host: 'Test.Munjal.dev' } })
    const paths = t.app.db.all('SELECT path FROM pageviews WHERE session_id = ? ORDER BY seq', sidP).map((r) => r.path)
    assert.deepEqual(paths, ['/projects/led-power-box', '/projects/led-power-box', '/'])
    assert.equal(t.app.db.get('SELECT host FROM sessions WHERE id = ?', sidP).host, 'test.munjal.dev')
    // keep the later counts simple: this session is not part of them
    t.app.db.run('DELETE FROM pageviews WHERE session_id = ?', sidP)
    t.app.db.run('DELETE FROM sessions WHERE id = ?', sidP)
  })

  it('only ever grows engagement and ignores duplicate events', async () => {
    const now = Date.now()
    const ev = [{ i: 1, pid: pid1, n: 'download', l: 'Munjal_Nayak_Resume.pdf', at: now }]
    await t.beacon({ v: 1, now, vid, sid, eng: { pid: pid1, active: 30000, scroll: 80, clicks: 2, el: { '#projects': 20000 }, first: { '#projects': 4000 } }, ev })
    // a late, smaller beacon and a repeat of the same event
    await t.beacon({ v: 1, now, vid, sid, eng: { pid: pid1, active: 5000, scroll: 10, clicks: 0, el: { '#projects': 100 } }, ev })
    const p = t.app.db.get('SELECT * FROM pageviews WHERE id = ?', pid1)
    assert.equal(p.active_ms, 30000)
    assert.equal(p.scroll_pct, 80)
    assert.equal(t.app.db.get('SELECT ms, first_ms FROM element_views WHERE pageview_id = ? AND key = ?', pid1, '#projects').ms, 20000)
    assert.equal(t.app.db.get('SELECT COUNT(*) AS n FROM events WHERE session_id = ?', sid).n, 1)
    const s = t.app.db.get('SELECT key_events, active_ms FROM sessions WHERE id = ?', sid)
    assert.equal(s.key_events, 1)
    assert.equal(s.active_ms, 30000)
  })

  it('tracks the exit page and page sequence', async () => {
    const now = Date.now()
    await t.beacon({ v: 1, now, vid, sid, pv: { pid: pid2, t0: now, path: '/projects/solar-flow', ref: 'https://munjal.dev/' } })
    const s = t.app.db.get('SELECT pageviews, exit_path, source FROM sessions WHERE id = ?', sid)
    assert.deepEqual({ ...s }, { pageviews: 2, exit_path: '/projects/solar-flow', source: 'LinkedIn' })
    assert.equal(t.app.db.get('SELECT seq FROM pageviews WHERE id = ?', pid2).seq, 2)
  })

  it('rejects junk and bots without storing', async () => {
    const before = t.app.db.get('SELECT COUNT(*) AS n FROM pageviews').n
    await t.beacon({ v: 1, now: Date.now(), vid: 'x', sid: id('session'), pv: { pid: id('pageview'), path: '/' } }, { ua: 'curl/8.4.0' })
    await t.beacon({ v: 2, sid: id('session') })
    await t.beacon({ v: 1, sid: 'bad id!', pv: { pid: id('pageview'), path: '/' } })
    await t.beacon({ v: 1, sid: id('session'), pv: { pid: id('pageview'), path: 'https://evil.example/' } })
    assert.equal(t.app.db.get('SELECT COUNT(*) AS n FROM pageviews').n, before)
    assert.equal((await t.api('/api/e', { method: 'POST', body: '{nope' })).status, 400)
    assert.equal((await t.beacon({ v: 1 }, { origin: 'https://evil.example' })).status, 403)
    assert.equal((await t.api('/api/e')).status, 405)
    assert.equal((await t.api('/api/e', { method: 'POST', body: 'x'.repeat(40000) })).status, 413)
  })

  it('counts Do Not Track visitors without a stored id or IP', async () => {
    const now = Date.now()
    const sidA = id('session')
    await t.beacon({ v: 1, now, vid: null, sid: sidA, pv: { pid: id('pageview'), t0: now, path: '/', ref: 'https://www.google.com/' } }, { ua: SAFARI_IPHONE, ip: '8.8.8.8' })
    const s = t.app.db.get('SELECT * FROM sessions WHERE id = ?', sidA)
    assert.match(s.visitor_id, /^anon-/)
    assert.equal(s.ip, null)
    assert.equal(s.anon, 1)
    assert.equal(s.device, 'Mobile')
    assert.equal(s.source, 'Google')
  })

  it('credits ref codes to tracked links', async () => {
    await t.login()
    const r = await t.write('/api/admin/links', 'POST', { label: 'Résumé PDF', target: '/' })
    assert.equal(r.data.code, 'resume-pdf')
    const now = Date.now()
    const sidL = id('session')
    await t.beacon({ v: 1, now, vid: id('visitor'), sid: sidL, pv: { pid: id('pageview'), t0: now, path: '/', q: { ref: 'resume-pdf' } } })
    const s = t.app.db.get('SELECT source, medium, ref_code FROM sessions WHERE id = ?', sidL)
    assert.deepEqual({ ...s }, { source: 'Résumé PDF', medium: 'tracked link', ref_code: 'resume-pdf' })
    const links = await t.api('/api/admin/links')
    assert.equal(links.data.links[0].sessions, 1)
  })

  it('reports it all in the dashboard API', async () => {
    const o = (await t.api('/api/admin/overview?range=today')).data
    assert.equal(o.kpis.sessions, 3)
    assert.equal(o.kpis.pageviews, 4)
    assert.equal(o.kpis.keyEvents, 1)
    assert.ok(o.live >= 1)
    assert.equal(o.series.length, 24)
    assert.equal(o.series.reduce((a, b) => a + b.pageviews, 0), 4)
    assert.deepEqual(o.sources.map((x) => x.name).sort(), ['Google', 'LinkedIn', 'Résumé PDF'])
    assert.equal(o.heatmap.flat().reduce((a, b) => a + b, 0), 3)

    const filtered = (await t.api('/api/admin/overview?range=today&source=Google')).data
    assert.equal(filtered.kpis.sessions, 1)

    const page = (await t.api('/api/admin/page?range=today&path=/')).data
    assert.equal(page.summary.views, 3)
    assert.equal(page.elements[0].key, '#projects')
    assert.equal(page.next[0].path, '/projects/solar-flow')

    const session = (await t.api(`/api/admin/session?id=${sid}`)).data
    assert.equal(session.pages.length, 2)
    assert.equal(session.pages[0].events[0].name, 'download')

    const visitor = (await t.api(`/api/admin/visitor?id=${vid}`)).data
    assert.equal(visitor.visitor.first_source, 'LinkedIn')
    assert.equal(visitor.keyEvents.length, 1)

    for (const ep of ['live', 'pages', 'elements', 'sources', 'audience', 'tech', 'events', 'vitals', 'sessions', 'visitors']) {
      const r = await t.api(`/api/admin/${ep}?range=30d`)
      assert.equal(r.status, 200, ep)
    }
  })

  it('exports CSV safely', async () => {
    const now = Date.now()
    const sidX = id('session')
    await t.beacon({ v: 1, now, vid: id('visitor'), sid: sidX, pv: { pid: id('pageview'), t0: now, path: '/', q: { utm_source: '=HYPERLINK("http://x")' } } })
    const r = await t.api('/api/admin/export?type=sessions&range=today')
    assert.match(r.headers.get('content-disposition'), /attachment; filename="munjal-analytics-sessions-/)
    assert.match(r.data, /^id,visitor_id,start_ts/)
    assert.match(r.data, /'=HYPERLINK/, 'formula is neutralised')
    assert.match(r.data, /\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/, 'times are readable')
  })

  it('labels and deletes a visitor', async () => {
    assert.equal((await t.write('/api/admin/visitor', 'POST', { id: vid, label: 'Recruiter', note: 'via LinkedIn' })).status, 200)
    assert.equal((await t.api(`/api/admin/visitor?id=${vid}`)).data.visitor.label, 'Recruiter')
    assert.equal((await t.write(`/api/admin/visitor?id=${vid}`, 'DELETE')).status, 200)
    assert.equal((await t.api(`/api/admin/visitor?id=${vid}`)).status, 404)
    assert.equal(t.app.db.get('SELECT COUNT(*) AS n FROM pageviews WHERE visitor_id = ?', vid).n, 0)
  })

  it('wipes stored IPs after the retention window', () => {
    const later = Date.now() + 31 * 86400000
    t.app.ingest.maintain({ ipRetentionDays: 30 }, later)
    assert.equal(t.app.db.get('SELECT COUNT(*) AS n FROM sessions WHERE ip IS NOT NULL').n, 0)
  })
})

describe('dashboard security', () => {
  let t
  before(async () => {
    t = await startApp()
  })
  after(() => t.close())

  it('needs a login', async () => {
    assert.equal((await t.api('/api/admin/overview')).status, 401)
    assert.equal((await t.login('wrong password')).status, 401)
  })

  it('refuses logins and writes from other sites', async () => {
    const r = await t.api('/api/admin/login', { method: 'POST', body: { password: 'x' }, headers: { Origin: 'https://evil.example', 'Sec-Fetch-Site': 'cross-site' } })
    assert.equal(r.status, 403)
    await t.login()
    const w = await t.api('/api/admin/links', { method: 'POST', body: { label: 'x' }, headers: { Origin: 'https://evil.example' } })
    assert.equal(w.status, 403)
    const noOrigin = await t.api('/api/admin/links', { method: 'POST', body: { label: 'x' } })
    assert.equal(noOrigin.status, 403)
  })

  it('sets a strict, HttpOnly cookie and logs out for real', async () => {
    const r = await t.api('/api/admin/login', { method: 'POST', body: { password: 'test-password-123' }, headers: { Origin: t.base } })
    assert.match(r.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/)
    assert.equal((await t.api('/api/admin/me')).status, 200)
    await t.api('/api/admin/logout', { method: 'POST' })
    assert.equal((await t.api('/api/admin/me')).status, 401)
  })

  it('rate-limits password guessing', async () => {
    const codes = []
    for (let i = 0; i < 12; i++) codes.push((await t.login('guess-' + i)).status)
    assert.ok(codes.includes(429))
  })

  it('serves nothing outside the dashboard folder', async () => {
    for (const p of ['/admin/../server.mjs', '/admin/%2e%2e/server.mjs', '/admin/..%2fserver.mjs', '/server.mjs']) {
      const r = await t.api(p)
      assert.equal(r.status, 404, p)
    }
  })
})

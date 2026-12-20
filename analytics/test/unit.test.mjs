import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { describe, it } from 'node:test'
import { hashPassword, limiter, parseCookies, verifyPassword } from '../lib/auth.mjs'
import { createGeo, isPrivateIP } from '../lib/geo.mjs'
import { classifyReferrer, truncateIP } from '../lib/ingest.mjs'
import { ipBytes } from '../lib/mmdb.mjs'
import { buckets, dateToTs, resolveRange, startOfDay } from '../lib/queries.mjs'
import { isBot, parseUA } from '../lib/ua.mjs'
import { CHROME_MAC, GEO, SAFARI_IPHONE } from './helpers.mjs'

describe('user agents', () => {
  it('reads common browsers', () => {
    assert.deepEqual(parseUA(CHROME_MAC), { browser: 'Chrome', browserVersion: '131', os: 'macOS', osVersion: null, device: 'Desktop' })
    assert.deepEqual(parseUA(SAFARI_IPHONE), { browser: 'Safari', browserVersion: '18', os: 'iOS', osVersion: '18', device: 'Mobile' })
    const edge = parseUA('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.2903.70')
    assert.equal(edge.browser, 'Edge')
    assert.equal(edge.os, 'Windows')
    const ff = parseUA('Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0')
    assert.deepEqual([ff.browser, ff.os, ff.device], ['Firefox', 'Linux', 'Desktop'])
    const android = parseUA('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36')
    assert.deepEqual([android.os, android.osVersion, android.device], ['Android', '14', 'Mobile'])
  })

  it('uses client hints and touch', () => {
    assert.equal(parseUA(CHROME_MAC, { brands: ['Brave', 'Chromium'] }).browser, 'Brave')
    const ipad = parseUA('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15', { touch: 5 })
    assert.deepEqual([ipad.os, ipad.device], ['iPadOS', 'Tablet'])
  })

  it('spots in-app browsers', () => {
    const li = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [LinkedInApp]/9.30.1'
    assert.equal(parseUA(li).browser, 'LinkedIn app')
  })

  it('drops bots but keeps real browsers', () => {
    for (const ua of [
      'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
      'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)',
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0.0.0 Safari/537.36',
      'curl/8.4.0',
      'python-requests/2.32.3',
      'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
      'Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)',
      'TelegramBot (like TwitterBot)',
      '',
    ]) assert.equal(isBot(ua), true, ua)
    for (const ua of [
      CHROME_MAC,
      SAFARI_IPHONE,
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 DuckDuckGo/7 Safari/605.1.15',
      'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0.0.0 Mobile Safari/537.36',
    ]) assert.equal(isBot(ua), false, ua)
  })
})

describe('referrers and IPs', () => {
  const site = new Set(['munjal.dev'])
  it('classifies sources', () => {
    assert.deepEqual(classifyReferrer('https://www.linkedin.com/feed/', site), { domain: 'linkedin.com', source: 'LinkedIn', medium: 'social' })
    assert.equal(classifyReferrer('https://www.google.com.au/', site).source, 'Google')
    assert.equal(classifyReferrer('https://gemini.google.com/app', site).source, 'Gemini')
    assert.equal(classifyReferrer('https://chatgpt.com/', site).medium, 'ai')
    assert.equal(classifyReferrer('android-app://com.linkedin.android/', site).source, 'LinkedIn')
    assert.equal(classifyReferrer('https://au.indeed.com/', site).medium, 'jobs')
    assert.deepEqual(classifyReferrer('https://blog.example.org/post', site), { domain: 'blog.example.org', source: 'blog.example.org', medium: 'referral' })
    assert.equal(classifyReferrer('https://www.munjal.dev/projects', site), null)
    assert.equal(classifyReferrer('not a url', site), null)
  })

  it('truncates IPs', () => {
    assert.equal(truncateIP('203.0.113.77'), '203.0.113.0')
    assert.equal(truncateIP('2001:db8:abcd:12::1'), '2001:db8:abcd::')
    assert.equal(truncateIP(null), null)
  })

  it('parses and classifies addresses', () => {
    assert.deepEqual([...ipBytes('1.2.3.4')], [1, 2, 3, 4])
    assert.equal(ipBytes('::ffff:1.2.3.4').length, 4)
    assert.equal(ipBytes('2001:db8::1').length, 16)
    assert.equal(ipBytes('nonsense'), null)
    for (const ip of ['10.1.2.3', '192.168.0.1', '172.20.0.1', '127.0.0.1', '::1', 'fe80::1', 'fd00::1', '100.64.0.1']) assert.equal(isPrivateIP(ip), true, ip)
    for (const ip of ['1.1.1.1', '129.94.0.1', '2606:4700::1111']) assert.equal(isPrivateIP(ip), false, ip)
  })
})

describe('login helpers', () => {
  it('hashes and checks passwords', () => {
    const h = hashPassword('hunter2-but-longer')
    assert.match(h, /^scrypt:16384:8:1:[\w-]+:[\w-]+$/)
    assert.equal(verifyPassword('hunter2-but-longer', h), true)
    assert.equal(verifyPassword('wrong', h), false)
    assert.equal(verifyPassword('anything', ''), false)
    assert.equal(verifyPassword('x', 'scrypt$1$2$3$4$5'), false)
  })
  it('parses cookies and limits', () => {
    assert.deepEqual(parseCookies('a=1; mn_admin=abc%20d; b'), { a: '1', mn_admin: 'abc d' })
    const l = limiter({ limit: 2, windowMs: 60000 })
    assert.deepEqual([l.take('x'), l.take('x'), l.take('x'), l.take('y')], [true, true, false, true])
  })
})

describe('time ranges (Australia/Sydney)', () => {
  const tz = 'Australia/Sydney'
  it('finds local midnight across daylight saving', () => {
    // AEDT (+11) in December, AEST (+10) in June
    assert.equal(new Date(dateToTs('2026-12-20', tz)).toISOString(), '2026-12-19T13:00:00.000Z')
    assert.equal(new Date(dateToTs('2026-06-15', tz)).toISOString(), '2026-06-14T14:00:00.000Z')
    // the day clocks go forward (4 Oct 2026) is 23 hours long
    const d = buckets(dateToTs('2026-10-04', tz), dateToTs('2026-10-06', tz), 'day', tz)
    assert.equal(d.length, 2)
    assert.equal(d[0][1] - d[0][0], 23 * 3600000)
    assert.equal(startOfDay(Date.parse('2026-10-04T15:30:00Z'), tz), dateToTs('2026-10-05', tz))
  })
  it('resolves presets', () => {
    const now = Date.parse('2026-12-20T01:00:00Z') // 12:00 local
    const r7 = resolveRange({ range: '7d' }, tz, now)
    assert.equal(new Date(r7.from).toISOString(), '2026-12-13T13:00:00.000Z')
    assert.equal(r7.to - r7.from, 7 * 86400000)
    assert.equal(r7.prev.to, r7.from)
    const today = resolveRange({ range: 'today' }, tz, now)
    assert.equal(today.unit, 'hour')
    assert.equal(buckets(today.from, today.to, today.unit, tz).length, 24)
    const custom = resolveRange({ range: 'custom', from: '2026-12-01', to: '2026-12-03' }, tz, now)
    assert.equal(custom.to - custom.from, 3 * 86400000)
    assert.equal(resolveRange({ range: '12m' }, tz, now).unit, 'month')
    assert.equal(buckets(resolveRange({ range: '12m' }, tz, now).from, resolveRange({ range: '12m' }, tz, now).to, 'month', tz).length, 12)
  })
})

describe('geo lookups', { skip: !(GEO.city && existsSync(GEO.city)) && 'set GEO_CITY_FILE (and GEO_ASN_FILE) to DB-IP Lite files' }, () => {
  it('finds a place and network', () => {
    const geo = createGeo({ cityFile: GEO.city, asnFile: GEO.asn })
    const g = geo.lookup('1.1.1.1')
    assert.equal(g.country, 'AU')
    assert.ok(g.city)
    if (geo.available.asn) assert.match(g.org, /cloudflare/i)
    assert.deepEqual(geo.lookup('10.0.0.1'), {})
    assert.equal(geo.lookup('::ffff:1.1.1.1').country, 'AU')
  })
})

/*
 * Small user-agent parser: bot check, browser, OS and device type.
 * Uses the browser's own client hints when the tracker sends them, since
 * Chromium freezes most of the UA string.
 */

const BOT =
  /bot\b|bot\/|crawl|spider|slurp|scrap|headless|lighthouse|pagespeed|gtmetrix|pingdom|uptime|monitor|statuscake|python|curl|wget|httpclient|okhttp|axios|node-fetch|undici|go-http|java\/|libwww|phantom|selenium|puppeteer|playwright|cypress|electron\/|facebookexternalhit|meta-external|embedly|preview|whatsapp\/|slack-imgproxy|ahrefs|semrush|mj12|yandex|sogou|qwant|google-|googleother|mediapartners|adsbot|gptbot|chatgpt|oai-search|claude|anthropic|perplexity|cohere|bytespider|ccbot|dataforseo|censys|zgrab|nmap|masscan|httrack|feed|rss|validator|checker|scanner/i

const BROWSERS = [
  ['Edge', /Edg(?:e|A|iOS)?\/([\d.]+)/],
  ['Opera', /(?:OPR|OPiOS|Opera)\/([\d.]+)/],
  ['Samsung Internet', /SamsungBrowser\/([\d.]+)/],
  ['Vivaldi', /Vivaldi\/([\d.]+)/],
  ['Yandex', /YaBrowser\/([\d.]+)/],
  ['UC Browser', /UCBrowser\/([\d.]+)/],
  ['DuckDuckGo', /DuckDuckGo\/([\d.]+)/],
  ['LinkedIn app', /LinkedInApp(?:\/([\d.]+))?/],
  ['Facebook app', /FB(?:AV|_IAB)\/([\d.]+)/],
  ['Instagram app', /Instagram ([\d.]+)/],
  ['Firefox', /(?:Firefox|FxiOS)\/([\d.]+)/],
  ['Chrome', /(?:Chrome|CriOS)\/([\d.]+)/],
  ['Safari', /Version\/([\d.]+).*Safari\//],
]

const WINDOWS = { '5.1': 'XP', '6.0': 'Vista', '6.1': '7', '6.2': '8', '6.3': '8.1', '10.0': '10/11' }

const major = (v) => (v ? String(v).split('.')[0] : null)

export function isBot(ua) {
  return !ua || ua.length < 20 || BOT.test(ua)
}

/**
 * @param {string} ua  User-Agent header
 * @param {{brands?: string[], mobile?: boolean, platform?: string, touch?: number}} [hints] from the tracker
 */
export function parseUA(ua = '', hints = {}) {
  let browser = 'Other'
  let browserVersion = null
  for (const [name, re] of BROWSERS) {
    const m = ua.match(re)
    if (m) {
      browser = name
      browserVersion = major(m[1])
      break
    }
  }
  // Brave and some others only identify themselves through client hints
  const brands = Array.isArray(hints.brands) ? hints.brands.map(String) : []
  const branded = brands.find((b) => /Brave|Opera|Edge|Vivaldi/.test(b))
  if (branded && browser === 'Chrome') browser = branded.replace(/^Microsoft\s*/, '').replace(/\s*\d.*$/, '').trim()

  let os = 'Other'
  let osVersion = null
  let m
  if ((m = ua.match(/Windows NT ([\d.]+)/))) {
    os = 'Windows'
    osVersion = WINDOWS[m[1]] ?? m[1]
  } else if ((m = ua.match(/(?:iPhone|iPod).*?OS ([\d_]+)/))) {
    os = 'iOS'
    osVersion = major(m[1].replace(/_/g, '.'))
  } else if ((m = ua.match(/iPad.*?OS ([\d_]+)/))) {
    os = 'iPadOS'
    osVersion = major(m[1].replace(/_/g, '.'))
  } else if ((m = ua.match(/Android ([\d.]+)/))) {
    os = 'Android'
    osVersion = major(m[1])
  } else if (/CrOS/.test(ua)) {
    os = 'ChromeOS'
  } else if ((m = ua.match(/Mac OS X ([\d_.]+)/))) {
    // iPads ask for the desktop site and report as a Mac; touch gives them away
    if ((hints.touch ?? 0) > 1) os = 'iPadOS'
    else {
      os = 'macOS'
      // browsers freeze this at 10.15 whatever the real version is, so 10.15 says nothing
      const v = m[1].replace(/_/g, '.').split('.').slice(0, 2).join('.')
      osVersion = v === '10.15' ? null : v
    }
  } else if (/Linux/.test(ua)) {
    os = 'Linux'
  }
  if (os === 'Other' && hints.platform) os = String(hints.platform).slice(0, 24)

  let device = 'Desktop'
  if (os === 'iPadOS' || /Tablet|iPad|PlayBook|Silk/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua))) device = 'Tablet'
  else if (hints.mobile === true || /Mobi|iPhone|iPod|Windows Phone|Android.*Mobile/.test(ua)) device = 'Mobile'

  return { browser, browserVersion, os, osVersion, device }
}

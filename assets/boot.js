/* Runs before the page paints: applies the saved (or time-of-day) theme,
   and loads Matomo analytics on the production domain only. */
(function () {
  var root = document.documentElement
  var saved = null
  try {
    saved = localStorage.getItem('theme')
  } catch (e) {}
  var hour = new Date().getHours()
  var light = saved ? saved === 'light' : hour >= 7 && hour < 19
  if (light) {
    root.classList.add('light')
    var meta = document.getElementById('meta-theme-color')
    if (meta) meta.setAttribute('content', '#f3f4ef')
  }

  var host = location.hostname
  if (host === 'munjal.dev' || host === 'www.munjal.dev') {
    var _paq = (window._paq = window._paq || [])
    _paq.push(['trackPageView'])
    _paq.push(['enableLinkTracking'])
    var u = 'https://ebony-mammoth.pikapod.net/'
    _paq.push(['setTrackerUrl', u + 'matomo.php'])
    _paq.push(['setSiteId', '1'])
    var g = document.createElement('script')
    g.async = true
    g.src = u + 'matomo.js'
    document.head.appendChild(g)
  }
})()

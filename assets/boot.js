/* Runs before the page paints: applies the saved (or time-of-day) theme
   so the page never flashes the wrong colours. */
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
    if (meta) meta.setAttribute('content', '#f6f5f0')
  }
})()

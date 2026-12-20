# Design research: colour and UI (December 2026)

Why the site moved from gold-on-green ("Soldermask") to orange-on-black
("Instrument panel"), and the rules the theme now follows.

## What the research says

**Orange and black.** Black reads as serious and premium; orange carries
energy and is the colour people notice first, which is why it works best on
calls to action. The risk is overuse. A tight palette (one accent, everything
else neutral) keeps orange meaningful. Teenage Engineering is the usual
reference for this: warm greys, monospace labels, sharp corners, and orange
kept for the controls that matter.

**Contrast.** Bright orange fails as body text on white. On light
backgrounds the accent has to be a darker burnt orange. Black text on bright
orange is easier to read than white text (about 6:1 against 3:1), so buttons
use near-black text in both themes.

**Charts.** Blue and orange stay apart for the common kinds of colour
blindness. Green next to orange or red does not, so charts never pair them.

**What hiring managers look for.** Recruiters skim; hiring managers look
longer for the thinking behind the work. Lead with impact, show real
photos, schematics and drawings, and group projects by skill. (There is no
rigorous study of how long people spend on a portfolio. The "N seconds"
figures in blog posts are not sourced.)

**2026 patterns worth using.** Dark mode first, a light mode that is not an
afterthought, small purposeful motion (feedback, state changes, page
transitions), and clarity over decoration. Cross-document view transitions
now work in Chrome 126+ and Safari 18.2+; other browsers just load the page,
so they are safe to add.

## What changed on the site

| Token | Dark | Light | Used for |
| --- | --- | --- | --- |
| `bg` | `#111110` warm black | `#F6F5F0` paper | page |
| `ink` | `#F0EEE8` | `#181816` | headings, body |
| `ink-soft` | `#ACAAA2` (7.5–8.1:1) | `#4F4E49` (6.6–8.1:1) | paragraphs |
| `ink-faint` | `#8C8A80` (4.6–5.5:1) | `#66645D` (4.7–5.7:1) | mono labels |
| `accent` | `#FF5722` (5.0–6.0:1) | `#B53C0C` (4.6–5.6:1) | small orange text, rules, icons |
| `accent-display` | `#FF5722` | `#E64A19` (3.6:1, large text only) | orange words in big headings |
| `btn` | `#FF5722` + `#111110` text (6.0:1) | same | primary buttons, chips |
| `signal` | `#78F0AA` | `#0B733D` | "built / tested", live status |
| `danger` | `#FF6B81` | `#C8102E` | wrong / failed results |
| `viz-1` / `viz-2` | orange / `#3D93F0` | `#C2410C` / `#1A63B8` | chart series |

Ratios are WCAG 2 contrast against the four surfaces (page, subtle, card,
elevated). Every text colour clears AA (4.5:1) on all of them, except
`accent-display`, which only appears at heading sizes where AA asks for 3:1.

Other changes:

- The 3D board in the hero is now matte black soldermask with ENIG gold
  pads and white silkscreen; its status LED, probe labels and current pulses
  are orange.
- The role readout, scope card, Solar Flow toy screen and lightbox read as
  black instrument displays with orange phosphor in both themes.
- A faint grain sits on the bare page background (not over images or text).
- Pages fade into each other where the browser supports cross-document view
  transitions; the navbar stays put. The theme switch keeps its circular
  reveal.
- Buttons press down 1 px on click; the social preview image and the 404
  page use the new palette.

## Sources

- [Colorlib: portfolio design trends](https://colorlib.com/wp/portfolio-design-trends/)
- [Design Shack: portfolio design trends](https://designshack.net/articles/trends/portfolio-design)
- [IMPACT: the psychology of orange in branding](https://www.impactplus.com/blog/the-psychology-of-design-orange-in-branding-and-marketing)
- [Adobe Express: colour combinations that build trust](https://www.adobe.com/express/learn/blog/best-color-combinations-that-build-trust)
- [ABP: UI/UX trends for 2026](https://abp.io/community/articles/ui-ux-trends-that-will-shape-2026-bx4c2kow)
- [Line25: web design trends 2026](https://line25.com/articles/web-design-trends-2026/)
- [DesignRush: web design trends](https://www.designrush.com/agency/website-design-development/trends/web-design-trends)
- [Blake Crosley: the Teenage Engineering design language](https://blakecrosley.com/guides/design/teenage-engineering)
- [WebAIM: contrast and colour accessibility](https://webaim.org/articles/contrast/)
- [Clemson University: colour and accessibility](https://www.clemson.edu/accessibility/digital/concepts/color.html)
- [UX Collective: "Orange you accessible?"](https://uxdesign.cc/orange-you-accessible-65afa6cf0a2)
- [NYU Tandon: building an engineering portfolio](https://engineering.nyu.edu/building-portfolio)
- [Built In: hardware engineering portfolios](https://builtin.com/hardware/hardware-engineering-portfolio)
- [Vista Projects: portfolio examples for electrical engineers](https://www.vistaprojects.com/portfolio-examples-for-electrical-engineers/)
- [Datawrapper: colour blindness in charts](https://www.datawrapper.de/blog/colorblindness-part2)
- [data.europa.eu: accessible colour palettes](https://data.europa.eu/apps/data-visualisation-guide/accessible-colour-palettes)
- [Chrome for Developers: cross-document view transitions](https://developer.chrome.com/docs/web-platform/view-transitions/cross-document)
- [Can I use: cross-document view transitions](https://caniuse.com/cross-document-view-transitions)

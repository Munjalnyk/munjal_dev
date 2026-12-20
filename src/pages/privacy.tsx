import { m } from 'framer-motion'
import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import CaseShell from '@/case/CaseShell'
import { Bullets, Code, DataTable, Prose, Section } from '@/case/blocks'
import type { TocItem } from '@/case/context'
import { mount } from '@/case/mount'
import { toast } from '@/components/ui/Toast'
import { personalInfo } from '@/data'
import { setOptOut, trackingState } from '@/lib/analytics'

/* ──────────────────────────────────────────────────────────────
   Privacy page (munjal.dev/privacy).
   Keep it in step with the analytics server's settings: if
   IP_RETENTION_DAYS or DATA_RETENTION_DAYS change in
   /etc/munjal-analytics.env, change the numbers below too.
   ────────────────────────────────────────────────────────────── */

const UPDATED = '20 December 2026'
const IP_DAYS = 30
const DATA_YEARS = 2

const TOC: TocItem[] = [
  { id: 'short', label: 'In short' },
  { id: 'recorded', label: 'What is recorded' },
  { id: 'not-recorded', label: 'What is not' },
  { id: 'dnt', label: 'Do Not Track' },
  { id: 'kept', label: 'How long it is kept' },
  { id: 'access', label: 'Who can see it' },
  { id: 'contact', label: 'Questions and deletion' },
  { id: 'credits', label: 'Credits' },
]

const FACTS = [
  { label: 'Cookies', value: 'None' },
  { label: 'Third-party trackers', value: 'None' },
  { label: 'IP address', value: `Shortened, deleted after ${IP_DAYS} days` },
  { label: 'Do Not Track and GPC', value: 'Respected' },
]

function TrackingPanel() {
  const [state, setState] = useState(() => trackingState())
  const toggle = () => {
    const turnOff = !state.optedOut
    setOptOut(turnOff)
    setState(trackingState())
    toast(turnOff ? 'Done. This browser is no longer counted' : 'Visits count again from the next page you open')
  }
  const status = state.optedOut
    ? { led: 'led led-off', title: 'Not counted', text: 'This browser is opted out. Nothing about your visits is sent from it, and its random ID has been removed.' }
    : state.anonymous
      ? { led: 'led led-accent', title: 'Counted without an ID', text: 'Your browser sends Do Not Track or Global Privacy Control, so no ID is stored in it and no IP address is saved.' }
      : { led: 'led led-accent', title: 'Counted', text: 'Visits from this browser are recorded as described on this page.' }

  return (
    <aside aria-labelledby="tracking-title" className="panel relative p-5 sm:p-7">
      <p className="label">This browser</p>
      <div aria-live="polite">
        <p id="tracking-title" className="mt-3 flex items-center gap-3 font-display text-2xl font-semibold uppercase leading-none text-ink">
          <span className={status.led} aria-hidden="true" />
          {status.title}
        </p>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">{status.text}</p>
      </div>
      <button type="button" onClick={toggle} className={`mt-6 ${state.optedOut ? 'btn-ghost' : 'btn-primary'}`}>
        {state.optedOut ? 'Count my visits again' : 'Stop counting my visits'}
      </button>
      {!state.optedOut && !state.anonymous && state.visitorId && (
        <p className="mt-5 border-t border-line pt-4 text-sm leading-relaxed text-ink-faint">
          This browser’s random ID is <Code>{state.visitorId}</Code>. Send it to me if you want your visits deleted.
        </p>
      )}
    </aside>
  )
}

function Hero() {
  return (
    <section id="top" className="relative pt-20 md:pt-24">
      <div className="container-page">
        <div className="relative border-x border-b border-line md:border-t">
          <div aria-hidden="true" className="via-grid pointer-events-none absolute inset-0 opacity-30 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
          <div className="relative px-5 pb-10 pt-6 sm:px-8 md:pt-10 lg:px-10">
            <nav aria-label="Breadcrumb" className="mb-8 font-mono text-label uppercase text-ink-faint md:mb-12">
              <ol className="flex flex-wrap items-center gap-2">
                <li>
                  <a href="/" className="inline-flex items-center gap-1.5 transition-colors hover:text-accent">
                    <ArrowLeft size={12} /> Home
                  </a>
                </li>
                <li aria-hidden="true">/</li>
                <li aria-current="page" className="text-ink-soft">
                  Privacy
                </li>
              </ol>
            </nav>
            <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] lg:gap-14">
              <div>
                <m.h1
                  className="font-display text-[clamp(2.6rem,7vw,5.4rem)] font-semibold uppercase leading-[0.92] tracking-[-0.01em] text-ink"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 1, 0.3, 1, 0.7, 1] }}
                  transition={{ duration: 0.8, times: [0, 0.2, 0.35, 0.55, 0.7, 1] }}
                >
                  Privacy
                </m.h1>
                <p className="mt-4 font-mono text-label uppercase text-accent">Last updated {UPDATED}</p>
                <p className="mt-6 max-w-[58ch] text-lg leading-relaxed text-ink-soft text-pretty md:text-xl md:leading-relaxed">
                  I count visits to this site with analytics I wrote myself. The data goes to my own server and nowhere else.
                  This page says exactly what is recorded, and the panel lets you switch it off.
                </p>
              </div>
              <m.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }}>
                <TrackingPanel />
              </m.div>
            </div>
          </div>
          <dl className="relative grid gap-px border-t border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            {FACTS.map((f) => (
              <div key={f.label} className="bg-bg px-5 py-4 sm:px-6">
                <dt className="label text-micro">{f.label}</dt>
                <dd className="mt-1.5 text-sm leading-snug text-ink">{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  )
}

const A = ({ href, children }: { href: string; children: string }) => (
  <a href={href} className="text-accent underline decoration-accent/40 underline-offset-4 transition-colors hover:decoration-accent" rel="noopener noreferrer" target="_blank">
    {children}
  </a>
)

function PrivacyPage() {
  return (
    <CaseShell toc={TOC} images={[]} name="Privacy" hero={<Hero />} back={{ href: '/', label: 'Home' }}>
      <Section id="short" title="In short">
        <Bullets
          items={[
            <>A small script on this site sends what you view and click to <strong>my own server</strong>. No Google Analytics, no ad or social-media trackers, no third-party scripts at all.</>,
            <><strong>No cookies.</strong> A random ID is kept in your browser’s local storage so that a return visit is recognised as the same browser.</>,
            <>Your IP address is <strong>shortened before it is saved</strong> (the last part is removed) and deleted after {IP_DAYS} days.</>,
            <>If your browser sends <strong>Do Not Track</strong> or <strong>Global Privacy Control</strong>, visits are counted without an ID and no IP address is saved.</>,
            <>Nothing is shared or sold, and nothing is used for advertising.</>,
          ]}
        />
      </Section>

      <Section id="recorded" title="What is recorded" lede="For each page you open:">
        <DataTable
          caption="What the analytics records for each page view"
          columns={['What', 'Example', 'What I use it for']}
          widths={['30%', '34%', undefined]}
          minWidth={620}
          rows={[
            ['The page and its title', '/projects/solar-flow', 'Which work people read'],
            ['Where the visit came from', 'linkedin.com, or the code in a link I sent', 'Which links and applications lead here'],
            ['Time on the page and on each section', '40 s on the Results section', 'What is worth expanding, and what people skip'],
            ['How far down you scrolled', '75% of the page', 'Whether long pages get read'],
            ['Links, downloads and buttons you click', 'Downloaded Munjal_Nayak_Resume.pdf', 'Which files and links people want'],
            ['What you search for on the site', '“kicad” in the skills filter', 'What people look for and don’t find'],
            ['Approximate location and network', 'Sydney, Australia · Telstra', 'Where readers are, and whether a company or university visited'],
            ['Device and browser', 'Desktop, Chrome, Windows · 1920×1080 · en-AU · dark theme', 'Making sure the site works on what people use'],
            ['Speed and errors', 'Page shown in 1.7 s · a script error message', 'Finding slow pages and bugs'],
            ['Shortened IP address', '203.0.113.0', `Spotting abuse. Deleted after ${IP_DAYS} days`],
          ]}
        />
        <Prose className="mt-8">
          <p>
            <strong>Time on a section</strong> only counts while the tab is in front and you have moved the mouse, scrolled, tapped or typed in the
            last minute, or while a video is playing. A section counts as on screen when at least half of it, or half the screen, shows it.
          </p>
          <p>
            <strong>Location</strong> is worked out on my server from the IP address, using a local copy of the DB-IP database. No location service
            is contacted, and your device’s GPS is never asked. It is often only the nearest big city, and mobile networks can be far off.
          </p>
          <p>
            Visits from the same browser are linked by the random ID in local storage (<Code>mn_vid</Code>). It is made from random numbers, not from
            anything about you. A second entry (<Code>mn_sid</Code>) groups the pages of one visit and is replaced after 30 minutes without activity.
          </p>
        </Prose>
      </Section>

      <Section id="not-recorded" title="What is not recorded">
        <Bullets
          items={[
            <>Your full IP address. It is shortened before anything is written to disk.</>,
            <>Anything you write in the contact form. The form opens your own email app; only the topic you picked is noted.</>,
            <>Passwords, payment details or anything else you type outside the two search boxes. The site has no accounts and takes no payments.</>,
            <>Activity on other websites. The script only runs here, and nothing is combined with data from anywhere else.</>,
            <>Visits from browsers that have opted out, and automated browsers that identify themselves as such.</>,
          ]}
        />
        <Prose className="mt-8">
          <p>
            With JavaScript turned off, nothing is recorded at all: the web server keeps no access log.
          </p>
        </Prose>
      </Section>

      <Section id="dnt" title="Do Not Track and Global Privacy Control">
        <Prose>
          <p>
            If your browser sends either signal, no ID is stored in your browser and no IP address is saved. The visit is still counted, so that the
            totals stay honest. To count it once rather than once per page, the server makes a code from your network address and browser together
            with a random key. The key is replaced every day and the old one is deleted, so the code can’t be traced back to you and visits can’t be
            linked from one day to the next.
          </p>
          <p>If you would rather not be counted at all, use the button at the top of this page.</p>
        </Prose>
      </Section>

      <Section id="kept" title="How long it is kept">
        <Bullets
          items={[
            <>Shortened IP addresses: <strong>{IP_DAYS} days</strong>, then deleted.</>,
            <>Everything else: <strong>{DATA_YEARS} years</strong>, then deleted.</>,
            <>The random ID in your browser stays until you clear this site’s data or press the button above, which removes it.</>,
          ]}
        />
      </Section>

      <Section id="access" title="Who can see it">
        <Prose>
          <p>
            Only me. The data is stored on a server I rent from DigitalOcean, and the dashboard that shows it is password protected. I don’t sell
            it, share it, or use it for advertising.
          </p>
        </Prose>
      </Section>

      <Section id="contact" title="Questions and deletion">
        <Prose>
          <p>
            Email me at <a href={`mailto:${personalInfo.email}`} className="text-accent underline decoration-accent/40 underline-offset-4 hover:decoration-accent">{personalInfo.email}</a>.
            If you want your visits deleted, include the ID shown in the panel at the top of this page and I will remove every visit recorded with it.
          </p>
        </Prose>
      </Section>

      <Section id="credits" title="Credits">
        <Prose>
          <p>
            <A href="https://db-ip.com">IP geolocation by DB-IP</A>, used under the <A href="https://creativecommons.org/licenses/by/4.0/">Creative Commons Attribution 4.0</A> licence.
          </p>
        </Prose>
      </Section>
    </CaseShell>
  )
}

mount(<PrivacyPage />)

import { ArrowUpRight, Copy, Download, Github, Linkedin, Mail, MapPin, Phone, Send, UserPlus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { personalInfo } from '@/data'
import { track } from '@/lib/analytics'
import { copyEmail, downloadVCard } from '@/lib/contact'
import { useZonedTime } from '@/lib/hooks'
import Reveal from './ui/Reveal'
import SectionHeading from './ui/SectionHeading'

const TOPICS = ['Job opportunity', 'Project / collaboration', 'Just saying hello']

export default function Contact() {
  const time = useZonedTime('Australia/Sydney')
  const [topic, setTopic] = useState(TOPICS[0])

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const name = String(data.get('name') || '').trim()
    const message = String(data.get('message') || '').trim()
    const subject = `${topic}${name ? ` — from ${name}` : ''}`
    const body = `${message}\n\n— ${name || 'Sent from munjal.dev'}`
    // only the topic is recorded, never what was typed
    track('contact_compose', topic)
    window.location.href = `mailto:${personalInfo.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  }

  const rows = [
    {
      icon: Mail,
      k: 'Email',
      v: personalInfo.email,
      action: (
        <button type="button" onClick={copyEmail} className="flex items-center gap-1.5 font-mono text-micro uppercase text-ink-faint hover:text-accent">
          <Copy size={12} /> Copy
        </button>
      ),
      href: `mailto:${personalInfo.email}`,
    },
    { icon: Phone, k: 'Phone', v: personalInfo.phone, href: `tel:${personalInfo.phone.replace(/\s+/g, '')}` },
    { icon: MapPin, k: 'Location', v: `${personalInfo.location} · ${time} local` },
    { icon: Linkedin, k: 'LinkedIn', v: personalInfo.linkedin.replace(/^https?:\/\//, ''), href: personalInfo.linkedin },
    { icon: Github, k: 'GitHub', v: personalInfo.github.replace(/^https?:\/\//, ''), href: personalInfo.github },
  ]

  return (
    <section id="contact" className="relative py-section">
      <div className="container-page">
        <SectionHeading
          index="08"
          kicker="Interface"
          title={
            <>
              Let&rsquo;s build something <span className="text-accent">reliable</span>
            </>
          }
        />

        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <Reveal className="lg:col-span-6">
            <p className="max-w-xl text-lg leading-relaxed text-ink-soft text-pretty">
              Open to hardware, embedded and systems engineering roles in Sydney — and always happy to talk about a
              build. The fastest way to reach me is email.
            </p>

            <ul className="mt-10 border-t border-line">
              {rows.map(({ icon: Icon, k, v, href, action }) => (
                <li key={k} className="flex items-center gap-4 border-b border-line py-4">
                  <Icon size={16} className="shrink-0 text-accent" />
                  <span className="label w-20 shrink-0">{k}</span>
                  {href ? (
                    <a
                      href={href}
                      target={href.startsWith('http') ? '_blank' : undefined}
                      rel="noreferrer"
                      className="min-w-0 flex-1 truncate text-ink underline-offset-4 hover:text-accent hover:underline"
                    >
                      {v}
                    </a>
                  ) : (
                    <span className="min-w-0 flex-1 truncate text-ink">{v}</span>
                  )}
                  {action}
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-wrap gap-3">
              <button type="button" onClick={downloadVCard} className="btn-ghost">
                <UserPlus size={14} /> Save contact
              </button>
              <a href={personalInfo.cvUrl} download className="btn-ghost">
                <Download size={14} /> CV (PDF)
              </a>
            </div>
          </Reveal>

          <Reveal delay={0.08} className="lg:col-span-6">
            <form onSubmit={onSubmit} className="panel relative p-6 md:p-9" aria-labelledby="contact-form-title">
              <div className="mb-7 flex items-center justify-between">
                <h3 id="contact-form-title" className="font-display text-xl font-semibold uppercase text-ink">
                  Send a message
                </h3>
                <span className="flex items-center gap-2 font-mono text-micro uppercase text-signal">
                  <span className="led" aria-hidden="true" /> Online
                </span>
              </div>

              <fieldset>
                <legend className="label mb-3">Topic</legend>
                <div className="flex flex-wrap gap-2">
                  {TOPICS.map((t) => (
                    <label
                      key={t}
                      className={`cursor-pointer border px-3 py-2 font-mono text-micro uppercase transition-colors ${
                        topic === t ? 'border-accent bg-accent/10 text-ink' : 'border-line text-ink-faint hover:text-ink'
                      }`}
                    >
                      <input
                        type="radio"
                        name="topic"
                        value={t}
                        checked={topic === t}
                        onChange={() => setTopic(t)}
                        className="sr-only"
                      />
                      {t}
                    </label>
                  ))}
                </div>
              </fieldset>

              <label className="mt-6 block">
                <span className="label">Your name</span>
                <input
                  name="name"
                  autoComplete="name"
                  className="mt-2 w-full border-b border-line-strong bg-transparent py-2.5 text-ink outline-none transition-colors placeholder:text-ink-faint/60 focus:border-accent"
                  placeholder="Jane Citizen"
                />
              </label>
              <label className="mt-6 block">
                <span className="label">Message</span>
                <textarea
                  name="message"
                  required
                  rows={5}
                  className="mt-2 w-full resize-y border-b border-line-strong bg-transparent py-2.5 text-ink outline-none transition-colors placeholder:text-ink-faint/60 focus:border-accent"
                  placeholder="Tell me about the role or the build…"
                />
              </label>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
                <p className="max-w-[16rem] text-xs text-ink-faint">Opens your email app with the message ready to send.</p>
                <button type="submit" className="btn-primary group">
                  <Send size={14} /> Compose email
                  <ArrowUpRight size={14} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </button>
              </div>
            </form>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

import { ArrowUpRight, CircuitBoard, Cpu, Github, Linkedin, Mail, ShieldCheck, Wifi } from 'lucide-react'
import { capabilities, personalInfo } from '@/data'
import Img from './ui/Img'
import Reveal from './ui/Reveal'
import SectionHeading from './ui/SectionHeading'

const ICONS = { SAF: ShieldCheck, EMB: Cpu, HW: CircuitBoard, IOT: Wifi } as const

const LINKS = [
  { label: 'LinkedIn', href: personalInfo.linkedin, icon: Linkedin },
  { label: 'GitHub', href: personalInfo.github, icon: Github },
  { label: 'Email', href: `mailto:${personalInfo.email}`, icon: Mail },
]

export default function About() {
  return (
    <section id="about" className="relative py-section">
      <div className="container-page">
        <SectionHeading
          index="01"
          kicker="Profile"
          title={
            <>
              Precision meets <span className="text-accent">innovation</span>
            </>
          }
        />

        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <Reveal className="lg:col-span-5">
            <figure className="relative mx-auto max-w-md lg:max-w-none">
              <div className="relative overflow-hidden border border-line bg-bg-card">
                <Img
                  src={personalInfo.profileImg}
                  alt="Munjal Nayak on site beside railway signalling equipment"
                  sizes="(min-width: 1024px) 36vw, (min-width: 640px) 28rem, 100vw"
                  className="aspect-[3/4] w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[linear-gradient(transparent_60%,rgb(var(--c-bg)/0.55))]"
                />
                <div className="absolute inset-x-4 bottom-4 flex items-end justify-between font-mono text-micro uppercase text-white/80">
                  <span>REF · MN-01</span>
                  <span>33.87°S 151.21°E</span>
                </div>
              </div>
              <span aria-hidden="true" className="silk pointer-events-none absolute -inset-3" />
              <figcaption className="label mt-6 flex justify-between">
                <span>Fig. 01 — On site</span>
                <span>Sydney · AU</span>
              </figcaption>
            </figure>
          </Reveal>

          <div className="flex flex-col lg:col-span-7">
            <Reveal>
              <p className="font-display text-[clamp(1.6rem,2.7vw,2.4rem)] font-medium leading-[1.15] text-ink text-balance">
                I design systems where <span className="text-accent-display">precision meets innovation</span> — from
                safety-critical railway infrastructure to smart connected devices.
              </p>
            </Reveal>
            <Reveal delay={0.05}>
              <p className="mt-7 max-w-2xl text-lg leading-relaxed text-ink-soft text-pretty">{personalInfo.bio}</p>
            </Reveal>

            <Reveal delay={0.1}>
              <dl className="mt-10 border-t border-line">
                {personalInfo.facts.map((f) => (
                  <div key={f.k} className="grid grid-cols-1 gap-1 border-b border-line py-3.5 sm:grid-cols-[11rem_1fr] sm:gap-6">
                    <dt className="label pt-0.5">{f.k}</dt>
                    <dd className="text-ink">{f.v}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>

            <Reveal delay={0.15} className="mt-8 flex flex-wrap gap-3">
              {LINKS.map(({ label, href, icon: Icon }) => (
                <a
                  key={label}
                  href={href}
                  target={href.startsWith('http') ? '_blank' : undefined}
                  rel="noreferrer"
                  className="btn-ghost group"
                >
                  <Icon size={14} /> {label}
                  <ArrowUpRight size={13} className="text-ink-faint transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" />
                </a>
              ))}
            </Reveal>
          </div>
        </div>

        <div className="mt-20 grid gap-px border border-line bg-line sm:grid-cols-2 lg:mt-28 lg:grid-cols-4">
          {capabilities.map((c, i) => {
            const Icon = ICONS[c.id as keyof typeof ICONS]
            return (
              <Reveal key={c.id} delay={i * 0.06} className="silk-hover group relative bg-bg p-6 md:p-8">
                <span aria-hidden="true" className="silk pointer-events-none absolute inset-2" />
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center border border-line-strong text-accent transition-colors group-hover:border-accent group-hover:bg-accent group-hover:text-bg">
                    <Icon size={18} strokeWidth={1.6} />
                  </span>
                  <span className="label">
                    {c.id}-{String(i + 1).padStart(2, '0')}
                  </span>
                </div>
                <h3 className="mt-10 font-display text-xl font-semibold uppercase leading-tight text-ink">{c.title}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">{c.description}</p>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}

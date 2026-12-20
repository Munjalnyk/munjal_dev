import { ArrowDown, ArrowRight } from 'lucide-react'
import { Fragment, type ReactNode } from 'react'
import CaseShell from '@/case/CaseShell'
import CodeBlock from '@/case/CodeBlock'
import {
  Bullets,
  CaseHero,
  Chips,
  DataTable,
  FactGrid,
  Figure,
  NextBuild,
  Prose,
  ScrollX,
  Section,
  StatStrip,
  StatusChip,
  SubHead,
  Thumb,
  U,
} from '@/case/blocks'
import { useFigure, useSectionNumber, type CaseImage, type TocItem } from '@/case/context'
import { mount } from '@/case/mount'

/* ──────────────────────────────────────────────────────────────
   Digital model of the human cochlea — project page
   (munjal.dev/projects/cochlear-model)
   Copy, numbers, captions and alt text come from the project brief.
   It is a course assessment: short code snippets only (the ones in
   the brief), no full script, no course files, no grade claims.
   ────────────────────────────────────────────────────────────── */

const IMG = '/img/cochlear-model'
const im = (name: string) => `${IMG}/${name}.png`

/** Every image, in the order it appears on the page (this gives the figure numbers). */
const IMAGES: CaseImage[] = [
  {
    src: im('matlab-ten-filter-bank'),
    caption: 'MATLAB: ten places become a bank of equal-width band-pass filters.',
    alt: 'Two MATLAB plots of ten magnitude responses, low-pass before and band-pass after spatial differentiation',
  },
  {
    src: im('diagram-two-sections'),
    caption: 'Two sections of the 512-section chain: a resonator gives the displacement, a notch passes the pressure on.',
    alt: 'Block diagram of two model sections, each a resonator followed by a notch filter, with displacement outputs tapped below',
  },
  {
    src: im('matlab-section192-single-section'),
    caption: 'MATLAB: one section near 1 kHz. The resonator boost and the notch dip almost cancel.',
    alt: 'MATLAB plot of resonator, notch and whole-section magnitude responses for section 192',
  },
  {
    src: im('diagram-displacement-matrix'),
    caption: 'One column is one place over time; one row is the whole membrane at one instant.',
    alt: 'Grid showing rows as time samples and columns as the 512 sections, with one row and one column highlighted',
  },
  {
    src: im('matlab-impulse-responses-before-after'),
    caption: 'MATLAB: impulse responses at 3 kHz, 707 Hz and 90 Hz, before and after spatial differentiation.',
    alt: 'Six MATLAB plots of impulse responses at sections 88, 226 and 422, raw and after two spatial differentiations',
  },
  {
    src: im('matlab-filter192-three-stages'),
    caption: 'MATLAB: the filter near 1 kHz before, after one and after two stages of spatial differentiation.',
    alt: 'Three MATLAB magnitude plots of section 192 turning from low-pass into band-pass',
  },
  {
    src: im('filter192-before-after-sketch'),
    caption: 'Before (low-pass) and after two stages (band-pass peak at 940 Hz).',
    alt: 'Magnitude response of filter 192 before and after two stages of spatial differentiation on one graph',
  },
  {
    src: im('matlab-1khz-snapshot'),
    caption: 'MATLAB: a 1 kHz tone along the membrane at one instant.',
    alt: 'MATLAB plots of displacement against section number for a 1 kHz tone, before and after spatial differentiation',
  },
  {
    src: im('matlab-1khz-16-instants'),
    caption: 'MATLAB: 16 instants of one 1 kHz cycle show the travelling-wave envelope.',
    alt: 'MATLAB plots of pressure and displacement at 16 instants for a 1 kHz tone',
  },
  {
    src: im('analysis-single-tones-place'),
    caption: 'Each frequency peaks at its own place; each octave moves the peak about 66 sections.',
    alt: 'Displacement envelopes for 4000, 2000, 1000, 500 and 250 Hz tones peaking at different section numbers',
  },
  {
    src: im('matlab-three-tones-validation'),
    caption: 'MATLAB: three tones separate into three peaks only after spatial differentiation.',
    alt: 'MATLAB plots of a three-tone input along the membrane before, after one and after two stages',
  },
  {
    src: im('diagram-hair-cell'),
    caption: 'The hair cell model: rectify, then smooth with a 30 Hz low-pass filter.',
    alt: 'Block diagram from cochlear filter to half-wave rectifier to 30 Hz low-pass filter to a level read every 16 ms, with example waveforms',
  },
  {
    src: im('analysis-hair-cell-order'),
    caption: 'Rectify first, then smooth: the other order gives almost nothing.',
    alt: 'Plots comparing hair cell output in the wrong and right order, and the spectrum after rectification',
  },
  {
    src: im('analysis-pitch-two-frames'),
    caption: 'Measuring the pitch period by hand in two 20 ms frames of speech.',
    alt: 'Two speech waveform frames with the period between matching peaks marked',
  },
  {
    src: im('analysis-hps-example'),
    caption: 'How the harmonic product spectrum scores two candidate pitches.',
    alt: 'Bar chart of harmonic levels with the four levels used for each candidate pitch marked',
  },
  {
    src: im('diagram-missing-fundamental'),
    caption: 'A 320 Hz – 7.5 kHz filter removes the 200 Hz fundamental but keeps its harmonics.',
    alt: 'Harmonics of a 200 Hz voice with the fundamental outside the pass band',
  },
  {
    src: im('diagram-square-law'),
    caption: 'A non-linearity mixes 400 and 600 Hz and recreates the 200 Hz fundamental.',
    alt: 'Spectra before and after squaring two tones, with a new 200 Hz component',
  },
  {
    src: im('analysis-quality-factors'),
    caption: 'Sharper filters (higher Q) are narrower in frequency but ring longer in time.',
    alt: 'Magnitude and impulse responses of filter 192 for several Qp and Qz values',
  },
  {
    src: im('analysis-notch-removed-moved'),
    caption: 'Without notch filters the gain explodes to about +900 dB.',
    alt: 'Largest gain along the chain with and without notches, and filter 192 with moved notches',
  },
  {
    src: im('analysis-tone-switched-off'),
    caption: 'Switching off 250 Hz fades only its own place, over about 90 ms.',
    alt: 'Envelope over time at three places after one tone is switched off, and along the membrane before and after',
  },
  {
    src: im('analysis-short-record-apex'),
    caption: '100 samples are far too short for a low-frequency place.',
    alt: 'Impulse response of section 422 with the first 100 samples shaded, and the magnitude response they give',
  },
  {
    src: im('analysis-sine-vs-impulse'),
    caption: 'A single sine only measures one point of the response.',
    alt: 'True magnitude response against the FFT of the output for a 1 kHz sine input',
  },
  {
    src: im('analysis-resonator-q8-vs-q16'),
    caption: 'One resonator with Q = 8 and Q = 16.',
    alt: 'Magnitude and decay of a 1 kHz resonator for Q of 8 and 16',
  },
  {
    src: im('tone-place-and-delay'),
    caption: 'Where 500 Hz and 2 kHz peak, and how the impulse peak arrives later towards the apex.',
    alt: 'Two plots: displacement envelope for two tones along the membrane, and impulse responses at the base, middle and apex',
  },
]

const TOC: TocItem[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'how', label: 'How it works' },
  { id: 'build', label: 'Implementation' },
  { id: 'results', label: 'Results' },
  { id: 'experiments', label: 'Experiments' },
  { id: 'problems', label: 'Problems I hit' },
  { id: 'learned', label: 'What I learned' },
  { id: 'figures', label: 'More figures' },
]

function Page() {
  return (
    <CaseShell toc={TOC} images={IMAGES} name="Cochlea model" hero={<Hero />} intro={<Numbers />}>
      <Overview />
      <HowItWorks />
      <Implementation />
      <Results />
      <Experiments />
      <Problems />
      <Learned />
      <MoreFigures />
      <CourseNote />
      <NextBuild slug="cochlear-model" />
    </CaseShell>
  )
}

/* ── Hero ───────────────────────────────────────────────────── */

function Hero() {
  return (
    <CaseHero
      title="Digital model of the human cochlea"
      subtitle="A 512-filter transmission-line model of the inner ear, turned into a spectrum analyser and a speech pitch tracker"
      tagline="The cochlea is the part of the inner ear that turns sound into nerve signals. It works like a frequency analyser: each place along it responds most strongly to one frequency, high at one end and low at the other. In this project I built a digital version of it in MATLAB."
      badge={
        <div className="flex flex-wrap gap-2">
          <StatusChip kind="note">Course project · ELEC3104</StatusChip>
          <StatusChip kind="note">Individual</StatusChip>
        </div>
      }
      facts={[
        { label: 'Context', value: 'Mini-project, ELEC3104 Digital Signal Processing, UNSW Sydney (Master of Engineering Science)' },
        { label: 'When', value: 'Term 3 2026 · November 2026' },
        { label: 'My role', value: 'Individual project: design, implementation, testing and analysis' },
        { label: 'Tools', value: 'MATLAB (MATLAB Online), signal processing (IIR and FIR filters, FFT); GNU Octave for cross-checking' },
      ]}
      media={<Figure src={im('matlab-ten-filter-bank')} paper priority sizes="(min-width: 1024px) 46vw, 100vw" />}
    >
      <div className="mt-6">
        <Chips
          items={['Digital signal processing', 'MATLAB', 'Filter design', 'Auditory modelling', 'Speech processing', 'Pitch detection']}
        />
      </div>
      <div className="mt-8 flex flex-wrap gap-3">
        <a href="#how" className="btn-primary">
          How it works <ArrowDown size={14} />
        </a>
        <a href="#results" className="btn-ghost">
          Results
        </a>
      </div>
    </CaseHero>
  )
}

function Numbers() {
  return (
    <StatStrip
      cols={4}
      size="md"
      className="border-t-0"
      items={[
        { value: '512', label: 'Filter sections', note: 'A resonator and a notch in each, sampled at 16 kHz' },
        {
          value: (
            <>
              7.5<U>kHz</U>
              <span className="mx-1.5 text-ink-faint">→</span>35<U>Hz</U>
            </>
          ),
          label: 'Tuning, base to apex',
          note: 'Halves about every 66 sections',
          wide: true,
        },
        { value: 'Q ≈ 11', label: 'After sharpening', note: 'Filter near 1 kHz: peak 940 Hz, 3 dB width about 85 Hz' },
        {
          value: (
            <>
              203<U>Hz</U>
            </>
          ),
          label: 'Speech pitch, frame 20',
          note: 'The model and counting the waveform by hand both give 203 Hz',
          wide: true,
        },
      ]}
    />
  )
}

/* ── 1. Overview ────────────────────────────────────────────── */

const BACKGROUND = [
  {
    term: 'Place coding',
    text: 'The basilar membrane inside the cochlea is narrow and stiff at the base (near the eardrum side), and wide and floppy at the apex. So the base vibrates most for high frequencies and the apex for low frequencies.',
  },
  {
    term: 'Travelling wave',
    text: 'Sound enters at the base and travels along the membrane. Each frequency grows until it reaches its own place, then dies away quickly.',
  },
  {
    term: 'Hair cells',
    text: 'Inner hair cells sit along the membrane. They respond mainly to movement in one direction and react to the slow changes in vibration level, not to every cycle.',
  },
  {
    term: 'Pitch',
    text: 'A voiced sound has a fundamental frequency (f0) and harmonics at 2f0, 3f0, 4f0 … The pitch we hear is f0, even if f0 itself is weak or missing.',
  },
]

const GLOSSARY = [
  ['Cochlea', 'the spiral, fluid-filled part of the inner ear that turns sound into nerve signals.'],
  ['Basilar membrane', 'the membrane along the cochlea whose position of maximum vibration depends on frequency.'],
  ['Base / apex', 'the two ends of the cochlea, tuned to high and low frequencies.'],
  ['Resonator', 'a filter that boosts a narrow band of frequencies (here, two poles).'],
  ['Notch filter', 'a filter that cuts a narrow band of frequencies (here, two zeros).'],
  ['Q (quality factor)', 'centre frequency divided by bandwidth; a higher Q means a sharper filter.'],
  ['Spatial differentiation', 'subtracting the output of the neighbouring place at the same instant, to sharpen tuning.'],
  ['Inner hair cell', 'a sensory cell that turns membrane movement into nerve activity; modelled here as a rectifier and a smoothing filter.'],
  ['Fundamental frequency (f0)', 'the lowest frequency of a voiced sound; heard as its pitch.'],
  ['Harmonic product spectrum', 'a pitch method that multiplies the levels at f0, 2f0, 3f0 and 4f0 for each candidate pitch.'],
  ['Missing fundamental', 'hearing a pitch at f0 even when f0 itself has been removed.'],
]

function Overview() {
  return (
    <Section
      id="overview"
      title="Overview"
      lede="The model is a chain of 512 small filter sections, each tuned a little lower than the one before, from 7.5 kHz down to 35 Hz. I checked it against reference results, sharpened its frequency tuning with a technique called spatial differentiation, and added a simple model of the inner hair cells."
    >
      <Prose>
        <p>
          The finished model works as a spectrum analyser. I used it to estimate the pitch of a speech recording, and to show
          how the ear can still hear a pitch when its lowest frequency (the fundamental) has been filtered out.
        </p>
      </Prose>

      <SubHead className="mt-12">Why this is interesting</SubHead>
      <Bullets
        items={[
          'An FFT splits sound into evenly spaced frequency bins. The ear does not: it uses overlapping filters whose width grows with frequency, and it responds in real time, place by place. A model like this helps explain how we hear pitch, why nearby tones can merge, and why speech through a telephone (which cuts the low frequencies) still sounds like the same voice.',
          'It brings together most of a DSP course in one working system: pole-zero filter design, cascaded IIR filters, impulse and frequency responses, the FFT, non-linear processing, FIR filter design and pitch detection.',
          'Every stage can be checked against a known result, so the project is as much about testing and validation as about building.',
        ]}
      />

      <SubHead className="mt-12">Background in plain words</SubHead>
      <dl className="grid gap-px border border-line bg-line sm:grid-cols-2">
        {BACKGROUND.map((b) => (
          <div key={b.term} className="bg-bg p-5">
            <dt className="label mb-2 text-micro text-accent">{b.term}</dt>
            <dd className="text-[15px] leading-relaxed text-ink-soft">{b.text}</dd>
          </div>
        ))}
      </dl>
      <details className="group mt-4 border border-line">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5 font-mono text-label uppercase text-ink-soft transition-colors hover:text-ink [&::-webkit-details-marker]:hidden">
          Glossary
          <ArrowDown size={14} className="transition-transform group-open:rotate-180" />
        </summary>
        <dl className="grid gap-x-8 gap-y-3 border-t border-line px-5 py-5 sm:grid-cols-2">
          {GLOSSARY.map(([t, d]) => (
            <div key={t} className="text-[15px] leading-relaxed">
              <dt className="inline font-semibold text-ink">{t}: </dt>
              <dd className="inline text-ink-soft">{d}</dd>
            </div>
          ))}
        </dl>
      </details>

      <SubHead className="mt-12">The project in numbers</SubHead>
      <FactGrid
        items={[
          { label: 'Size', value: 'One MATLAB script, 23 parts, 9 helper functions, about 26 figures; runs in about 30 seconds' },
          { label: 'Assessment format', value: 'Live oral demonstration with on-the-spot code changes, plus a written test' },
          { label: 'Membrane', value: '3.5 cm, split into 512 sections (Δx = 0.0068 cm)' },
          { label: 'Quality factors', value: 'Qp = 8 for the resonators, Qz = 16 for the notches' },
        ]}
      />
    </Section>
  )
}

/* ── 2. How it works ────────────────────────────────────────── */

const PIPELINE: { title: string; text: ReactNode }[] = [
  { title: 'Sound in', text: 'at the base of the model (an impulse, test tones or speech, sampled at 16 kHz).' },
  {
    title: '512 sections in a chain.',
    text: (
      <>
        Each section is a <strong>resonator</strong> (two poles) followed by a <strong>notch filter</strong> (two zeros). The
        resonator’s output is the membrane <strong>displacement</strong> at that place. The notch output is the{' '}
        <strong>pressure</strong> that feeds the next section.
      </>
    ),
  },
  {
    title: 'Displacement matrix:',
    text: 'every section’s output over time is stored. One column is one place over time; one row is the whole membrane at one instant.',
  },
  {
    title: 'Two stages of spatial differentiation:',
    text: 'each section’s output minus the next section’s output, at the same instant, done twice. This turns each place’s broad low-pass response into a sharp band-pass response.',
  },
  {
    title: 'Inner hair cells:',
    text: 'a half-wave rectifier followed by a 30 Hz low-pass filter on every channel gives the short-time level of each place. The 512 levels form a live spectrum.',
  },
  {
    title: 'Pitch:',
    text: (
      <>
        every 20 ms the spectrum is read and a <strong>harmonic product spectrum</strong> picks the pitch: for each candidate f0
        it multiplies the levels at f0, 2f0, 3f0 and 4f0, and the largest product wins.
      </>
    ),
  },
  {
    title: 'Missing fundamental:',
    text: 'the speech is band-pass filtered (320 Hz – 7.5 kHz) to remove the fundamental, then a non-linear function and a 60–400 Hz filter regenerate it.',
  },
]

function HowItWorks() {
  return (
    <Section id="how" title="How it works" lede="Pipeline, from input to pitch:">
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-8">
        <PipelineGroup label="The model" from={0} to={4} />
        <PipelineGroup label="Higher level" from={4} to={7} />
      </div>
      <Figure src={im('diagram-two-sections')} paper className="mt-12" />
    </Section>
  )
}

function PipelineGroup({ label, from, to }: { label: string; from: number; to: number }) {
  return (
    <div>
      <p className="label mb-5 flex items-center gap-2 text-micro">
        <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-accent" />
        {label} · steps {from + 1}–{to}
      </p>
      <ol className="relative">
        <span aria-hidden="true" className="flow-down absolute bottom-8 left-[11px] top-3 w-[2px] opacity-50" />
        {PIPELINE.slice(from, to).map((p, i) => (
          <li key={p.title} className="relative flex gap-4 pb-6 last:pb-0">
            <span className="relative z-10 mt-[2px] flex h-6 w-6 shrink-0 items-center justify-center border border-accent/60 bg-bg font-mono text-[11px] text-accent">
              {from + i + 1}
            </span>
            <p className="text-[15px] leading-relaxed text-ink-soft text-pretty [&_strong]:font-semibold [&_strong]:text-ink">
              <span className="font-semibold text-ink">{p.title}</span> {p.text}
            </p>
          </li>
        ))}
      </ol>
    </div>
  )
}

/* ── 3. Implementation ──────────────────────────────────────── */

const CODE_DESIGN = `fp  = 7500 * 10.^(-0.667 * x);        % resonant frequency of each section
fz(2:N) = 0.985 * fp(1:N-1);          % notch just below the previous resonance
rp  = 1 - pi*(fp/Qp)/fs;              % pole radius sets the bandwidth
b1  = 2*rp .* cos(2*pi*fp/fs);  b2 = rp.^2;
Gp  = 1 - b1 + b2;                    % gain of 1 at 0 Hz`

const CODE_CHAIN = `p = imp;                                           % pressure entering section 1
for i = 1:N
    s = filter(Gp(i), [1, -b1(i), b2(i)], p);      % resonator -> displacement
    p = filter(Gz(i)*[1, -a1(i), a2(i)], 1, s);    % notch -> pressure to next section
    D(:, i) = s;
end`

const CODE_SHARPEN = `D1(:, 1:N-1) = D(:, 1:N-1)  - D(:, 2:N);     % stage 1
D2(:, 1:N-1) = D1(:, 1:N-1) - D1(:, 2:N);    % stage 2`

const CODE_HAIR = `R = max(E, 0);                        % half-wave rectifier
V = filter(1 - c0, [1, -c0], R);      % 30 Hz low-pass, c0 = exp(-2*pi*30/fs)`

const CODE_HPS = `hps = Efr(:, T(:, 2));                  % level at each candidate f0
for h = 2:4
    hps = hps .* Efr(:, T(:, h+1));     % times the level at 2f0, 3f0, 4f0
end
[~, j] = max(hps, [], 2);               % largest product = pitch`

function Implementation() {
  const sec = Number(useSectionNumber('build'))
  const n = (i: number) => `${sec}.${i}`
  const pair = 'grid gap-6 md:grid-cols-2 md:items-start'
  return (
    <Section
      id="build"
      title="Implementation"
      lede="Step by step, from the filter design to the pitch of speech. The code blocks are short excerpts; the full script is not published because it is an assessment."
    >
      <Step n={n(1)} title="Designing the 512 filters">
        <Bullets
          items={[
            'Membrane length 3.5 cm, split into 512 sections (Δx = 0.0068 cm). Sampling rate 16 kHz.',
            <>
              Resonant frequency falls exponentially along the membrane: fp = 7500 × 10<sup>(−0.667x)</sup>, with x in cm from the
              base. It runs from <strong>7500 Hz at the base to 35 Hz at the apex</strong>, and halves about every 66 sections.
            </>,
            'Each notch sits just below the previous section’s resonance: fz(i) = 0.985 × fp(i−1).',
            'Constant-Q design: Qp = 8 for the resonators and Qz = 16 for the notches, so every bandwidth is proportional to its frequency.',
            'Pole-zero placement: angle θ = 2πf/fs sets the frequency; radius r = 1 − π·BW/fs sets the bandwidth. Gains are chosen so every filter passes 0 Hz with a gain of exactly 1.',
            <>
              <strong>Check:</strong> my coefficients for section 1 (Gp = 3.2662, b1 = −1.6005, b2 = 0.6657, a1 = −1.7893, a2 =
              0.8226) match the reference table, and the largest pole radius is 0.99914, so every filter is stable.
            </>,
          ]}
        />
        <CodeBlock code={CODE_DESIGN} lang="matlab" title="Filter design · excerpt" className="mt-6" />
      </Step>

      <Step n={n(2)} title="One section on its own">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-start">
          <Prose>
            <p>
              The resonator boosts about <strong>+18 dB</strong> at its frequency and the notch cuts about{' '}
              <strong>−24 dB</strong> at almost the same frequency. Together each section is almost flat (0 dB) with a small
              dip at its own frequency.
            </p>
          </Prose>
          <Figure src={im('matlab-section192-single-section')} sizes="(min-width: 1024px) 520px, 100vw" />
        </div>
      </Step>

      <Step n={n(3)} title="Running the chain">
        <Prose>
          <p>
            An impulse goes in at the base and passes through all 512 sections; each section’s displacement and pressure are
            stored for 16,384 samples (about 1 s, which gives frequency steps of about 1 Hz).
          </p>
        </Prose>
        <CodeBlock code={CODE_CHAIN} lang="matlab" title="The chain · excerpt" className="my-6" />
        <Prose>
          <p>The base responds fast and short; the apex responds late and rings slowly.</p>
        </Prose>
        <div className={`${pair} mt-6`}>
          <Figure src={im('diagram-displacement-matrix')} paper sizes="(min-width: 1024px) 440px, (min-width: 768px) 50vw, 100vw" />
          <Figure src={im('matlab-impulse-responses-before-after')} paper sizes="(min-width: 1024px) 440px, (min-width: 768px) 50vw, 100vw" />
        </div>
      </Step>

      <Step n={n(4)} title="Sharpening with spatial differentiation">
        <Prose>
          <p>
            Subtracting the next section at the same instant cancels the motion that neighbouring places share (low frequencies)
            and keeps what is special to each place (its own frequency). Each stage adds a 20 dB per decade slope on the low side.
          </p>
        </Prose>
        <CodeBlock code={CODE_SHARPEN} lang="matlab" title="Two stages · excerpt" className="my-6" />
        <Prose>
          <p>
            Result for the filter near 1 kHz (section 192): before, a low-pass response flat up to about 900 Hz; after two
            stages, a band-pass peak at <strong>940 Hz</strong> with a 3 dB width of about <strong>85 Hz</strong> (Q ≈ 11). At 10
            Hz the level drops from 0 dB to −49 dB to −80 dB.
          </p>
        </Prose>
        <div className={`${pair} mt-6`}>
          <Figure src={im('matlab-filter192-three-stages')} paper sizes="(min-width: 1024px) 440px, (min-width: 768px) 50vw, 100vw" />
          <Figure src={im('filter192-before-after-sketch')} paper sizes="(min-width: 1024px) 440px, (min-width: 768px) 50vw, 100vw" />
        </div>
      </Step>

      <Step n={n(5)} title="Tones along the membrane (validation)">
        <Bullets
          items={[
            'A 1 kHz tone produces a short travelling wave that peaks near section 186 and then stops. Overlaying 16 instants (one full cycle) shows its envelope.',
            'Single tones land in their own places: 4 kHz → section 53, 2 kHz → 120, 1 kHz → 186, 500 Hz → 252, 250 Hz → 318. Each octave moves the peak about 66 sections.',
            'Three tones played together separate into three clear peaks only after spatial differentiation.',
            <>
              Ten filters spread along the membrane become a bank of equal-width band-pass filters on a log axis, like the real
              cochlea{' '}
              <span className="whitespace-nowrap">
                (<FigRef src={im('matlab-ten-filter-bank')} />).
              </span>
            </>,
          ]}
        />
        <PlaceMap />
        <div className={pair}>
          <Figure src={im('matlab-1khz-snapshot')} paper sizes="(min-width: 1024px) 440px, (min-width: 768px) 50vw, 100vw" />
          <Figure src={im('matlab-1khz-16-instants')} paper sizes="(min-width: 1024px) 440px, (min-width: 768px) 50vw, 100vw" />
          <Figure src={im('analysis-single-tones-place')} paper sizes="(min-width: 1024px) 440px, (min-width: 768px) 50vw, 100vw" />
          <Figure src={im('matlab-three-tones-validation')} paper sizes="(min-width: 1024px) 440px, (min-width: 768px) 50vw, 100vw" />
        </div>
      </Step>

      <Step n={n(6)} title="Hair cells: from vibration to level">
        <Figure src={im('diagram-hair-cell')} paper />
        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-start">
          <Prose className="lg:sticky lg:top-28">
            <p>
              Each channel goes through a half-wave rectifier and then a first-order 30 Hz low-pass filter (time constant 5.3 ms).
              The order matters: the rectifier creates the low-frequency envelope, and the low-pass filter then keeps it. Done the
              other way round, the output is almost zero, because a linear filter cannot create a frequency that is not there.
            </p>
          </Prose>
          <Figure
            src={im('analysis-hair-cell-order')}
            paper
            className="mx-auto w-full max-w-[440px] lg:max-w-none"
            sizes="(min-width: 1024px) 380px, 440px"
          />
        </div>
        <CodeBlock code={CODE_HAIR} lang="matlab" title="Hair cell · excerpt" className="mt-8" />
      </Step>

      <Step n={n(7)} title="The model as a spectrum analyser">
        <Bullets
          items={[
            'Four equal tones (310, 790, 2030 and 5100 Hz) appear as four peaks at the right places. After correcting a small systematic offset, the analyser’s frequencies are within 2 % of the FFT’s.',
            'Two tones near 1 kHz can be told apart down to 100 Hz apart (1000 + 1100 Hz); at 50 Hz apart they merge into one peak, which matches the filter width.',
          ]}
        />
      </Step>

      <Step n={n(8)} title="Pitch of speech">
        <Bullets
          items={[
            'The speech recording is split into 20 ms frames (320 samples, 45 frames). At the end of each frame the 512 hair cell levels are read.',
            'The harmonic product spectrum tests 143 candidate pitches from 90 to 401 Hz, multiplying the levels at f0, 2f0, 3f0 and 4f0.',
            <>
              Frame 20: the model gives <strong>203 Hz</strong>. Counting samples between repeating peaks in the waveform gives 79
              samples, which is also 203 Hz. A second frame agrees within about 2 %.
            </>,
          ]}
        />
        <CodeBlock code={CODE_HPS} lang="matlab" title="Harmonic product spectrum · excerpt" className="my-6" />
        <div className={pair}>
          <Figure src={im('analysis-pitch-two-frames')} paper sizes="(min-width: 1024px) 440px, (min-width: 768px) 50vw, 100vw" />
          <Figure src={im('analysis-hps-example')} paper sizes="(min-width: 1024px) 440px, (min-width: 768px) 50vw, 100vw" />
        </div>
      </Step>

      <Step n={n(9)} title="The missing fundamental">
        <Bullets
          items={[
            'Filtering the speech to 320 Hz – 7.5 kHz (like a phone line) removes the fundamental: the pitch channel loses 56–61 dB, and the pitch estimate often jumps to double the true pitch.',
            'A non-linear function (full-wave rectifier) makes neighbouring harmonics mix, and their difference is exactly f0. A 60–400 Hz filter keeps it, and adding it back restores the correct pitch track.',
          ]}
        />
        <PitchTest />
        <div className={pair}>
          <Figure src={im('diagram-missing-fundamental')} paper sizes="(min-width: 1024px) 440px, (min-width: 768px) 50vw, 100vw" />
          <Figure src={im('diagram-square-law')} paper sizes="(min-width: 1024px) 440px, (min-width: 768px) 50vw, 100vw" />
        </div>
      </Step>
    </Section>
  )
}

/** Inline link to a figure elsewhere on the page; opens it in the lightbox. */
function FigRef({ src }: { src: string }) {
  const { n, open } = useFigure(src)
  return (
    <button
      type="button"
      onClick={open}
      className="text-ink underline decoration-line-strong underline-offset-2 transition-colors hover:text-accent hover:decoration-accent"
    >
      Fig. {String(n).padStart(2, '0')}
    </button>
  )
}

function Step({ n, title, children }: { n: string; title: string; children: ReactNode }) {
  return (
    <div id={`step-${n.replace('.', '-')}`} className="mt-16 first-of-type:mt-0">
      <h3 className="mb-6 flex items-baseline gap-4 border-b border-line pb-4 font-display text-[1.3rem] font-semibold uppercase leading-tight tracking-[0.02em] text-ink">
        <span className="font-mono text-label text-accent">{n}</span>
        {title}
      </h3>
      {children}
    </div>
  )
}

/** Where single tones peak along the 512 sections, drawn on a membrane that widens towards the apex. */
function PlaceMap() {
  const pts = [
    { f: '4 kHz', s: 53 },
    { f: '2 kHz', s: 120 },
    { f: '1 kHz', s: 186 },
    { f: '500 Hz', s: 252 },
    { f: '250 Hz', s: 318 },
  ]
  const x = (s: number) => `${((s - 1) / 511) * 100}%`
  return (
    <figure className="panel my-8 p-5 sm:p-6">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="label text-micro">Where each tone peaks</span>
        <span className="font-mono text-micro uppercase text-ink-faint">Section number, base to apex</span>
      </figcaption>
      <ScrollX label="Place map">
        <div
          className="min-w-[520px] pt-6"
          role="img"
          aria-label="Peak positions along the 512 sections: 4 kHz at section 53, 2 kHz at 120, 1 kHz at 186, 500 Hz at 252, 250 Hz at 318"
        >
          <div className="relative h-[4.5rem]">
            {/* the membrane: narrow at the base, wide at the apex */}
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-1/2 h-6 -translate-y-1/2 bg-ink-faint/25"
              style={{ clipPath: 'polygon(0 38%, 100% 0, 100% 100%, 0 62%)' }}
            />
            {pts.map((p) => (
              <div
                key={p.s}
                className="absolute inset-y-0 flex -translate-x-1/2 flex-col items-center justify-between"
                style={{ left: x(p.s) }}
                title={`${p.f}: peak at section ${p.s}`}
              >
                <span className="whitespace-nowrap font-mono text-micro text-ink">{p.f}</span>
                <span className="h-3 w-3 rotate-45 border-2 border-bg-card bg-viz-1" />
                <span className="font-mono text-micro text-ink-faint">{p.s}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex justify-between font-mono text-micro uppercase text-ink-faint" aria-hidden="true">
            <span>1 · base · high f</span>
            <span>512 · apex · low f</span>
          </div>
        </div>
      </ScrollX>
      <p className="mt-4 text-sm leading-snug text-ink-faint">Each octave moves the peak about 66 sections.</p>
    </figure>
  )
}

/** The controlled missing-fundamental test, as three readouts. */
function PitchTest() {
  const steps = [
    { label: 'Original', value: '138.8', chip: null },
    { label: 'Fundamental filtered out', value: '277.6', chip: { text: 'Wrong · about 2 × f0', tone: 'border-danger/60 text-danger' } },
    { label: 'Fundamental regenerated', value: '144.8', chip: { text: 'Correct again', tone: 'border-signal/50 text-signal' } },
  ]
  return (
    <figure className="my-8">
      <figcaption className="label mb-3 text-micro">
        Controlled test · synthetic voice, f0 = 140.3 Hz plus 8 harmonics · pitch estimate
      </figcaption>
      <ol className="grid gap-px border border-line bg-line sm:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.label} className="relative flex flex-col bg-bg p-5">
            <span className="font-mono text-micro uppercase text-ink-soft">{s.label}</span>
            <span className="mt-3 font-dot text-[2rem] font-bold leading-none text-ink">
              {s.value}
              <U>Hz</U>
            </span>
            {s.chip && (
              <span className={`mt-3 self-start border px-2 py-0.5 font-mono text-[10px] uppercase ${s.chip.tone}`}>{s.chip.text}</span>
            )}
            {i < steps.length - 1 && (
              <ArrowRight
                aria-hidden="true"
                size={14}
                className="absolute -right-[7px] top-1/2 z-10 hidden -translate-y-1/2 bg-bg text-ink-faint sm:block"
              />
            )}
          </li>
        ))}
      </ol>
    </figure>
  )
}

/* ── 4. Results ─────────────────────────────────────────────── */

function Results() {
  return (
    <Section id="results" title="Results at a glance" status={{ kind: 'built', label: 'Checked against known answers' }}>
      <DataTable
        caption="Results at a glance"
        columns={['What I tested', 'Result']}
        minWidth={330}
        widths={['36%']}
        rows={[
          ['Coefficients vs reference table', 'Exact match for the resonators; all 512 filters stable (largest pole radius 0.99914)'],
          ['Sharpening (filter near 1 kHz)', 'Low-pass → band-pass: peak 940 Hz, 3 dB width 85 Hz (Q ≈ 11)'],
          ['Place map', '4 kHz, 2 kHz, 1 kHz, 500 Hz, 250 Hz at sections 53, 120, 186, 252, 318'],
          ['Travelling-wave delay', '1.6 ms at 3 kHz, 7.9 ms at 707 Hz, 62 ms at 90 Hz (about 5 cycles everywhere)'],
          ['Spectrum analyser vs FFT', 'Four tones found; frequencies within 2 % after correction'],
          ['Frequency resolution near 1 kHz', 'Two tones resolved at 100 Hz apart, merged at 50 Hz apart'],
          ['Speech pitch (frame 20)', '203 Hz from the model; 203 Hz from counting the waveform'],
          ['Missing fundamental (synthetic, f0 = 140.3 Hz)', '138.8 Hz → 277.6 Hz when removed → 144.8 Hz when regenerated'],
        ]}
      />
    </Section>
  )
}

/* ── 5. Experiments ─────────────────────────────────────────── */

const EXPERIMENTS: { title: string; text: ReactNode; img: string; extra?: ReactNode }[] = [
  {
    title: 'Sharper or blunter filters (Qp = 4, 8, 16)',
    text: 'The 3 dB width goes 261 → 85 → 33 Hz, but the ringing lasts about 11 → 22 → 42 ms. Sharper in frequency always means slower in time.',
    img: im('analysis-quality-factors'),
    extra: <QTable />,
  },
  {
    title: 'Removing the notch filters',
    text: (
      <>
        The resonator boosts multiply along the chain, and the gain at section 192 rises from +0.3 dB to{' '}
        <strong>+897 dB</strong> (about 10<sup>45</sup>). The notches are what keep the model stable and stop each wave after its
        place.
      </>
    ),
    img: im('analysis-notch-removed-moved'),
  },
  {
    title: 'Switching one tone off',
    text: 'With 250, 1000 and 4000 Hz playing, switching off 250 Hz makes only its own place fade: −6 dB after 28 ms, −40 dB after 90 ms, while the other two places do not change.',
    img: im('analysis-tone-switched-off'),
  },
  {
    title: 'Why a long recording is needed',
    text: 'Using only 100 samples (6.25 ms) of the impulse response misses the low-frequency peak completely, because the apex has not even responded yet.',
    img: im('analysis-short-record-apex'),
  },
  {
    title: 'Why the test input must be an impulse',
    text: 'A single sine wave only measures one point of the frequency response.',
    img: im('analysis-sine-vs-impulse'),
  },
]

function QTable() {
  const rows = [
    ['4', '261 Hz', 'about 11 ms'],
    ['8', '85 Hz', 'about 22 ms'],
    ['16', '33 Hz', 'about 42 ms'],
  ]
  return (
    <table className="mt-4 w-full border-collapse text-left font-mono text-[13px]">
      <caption className="sr-only">Effect of the resonator quality factor</caption>
      <thead>
        <tr className="border-b border-line-strong text-micro uppercase text-ink-faint">
          <th scope="col" className="py-2 pr-4 font-normal">
            Qp
          </th>
          <th scope="col" className="py-2 pr-4 font-normal">
            3 dB width
          </th>
          <th scope="col" className="py-2 font-normal">
            Ringing
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r[0]} className="border-b border-line">
            <th scope="row" className="py-2 pr-4 font-normal text-accent">
              {r[0]}
            </th>
            <td className="py-2 pr-4 text-ink">{r[1]}</td>
            <td className="py-2 text-ink-soft">{r[2]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Experiments() {
  return (
    <Section id="experiments" title="Experiments" lede="Things I changed on the model to see what each part does.">
      <ol className="columns-1 gap-5 md:columns-2">
        {EXPERIMENTS.map((e, i) => (
          <li key={e.title} className="panel mb-5 break-inside-avoid p-5 sm:p-6">
            <div className="flex items-start gap-4">
              <span className="font-dot text-[2rem] font-bold leading-[0.8] text-accent">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="font-display text-[1.02rem] font-semibold uppercase leading-tight tracking-[0.03em] text-ink">{e.title}</h3>
            </div>
            <p className="mt-4 text-[15px] leading-relaxed text-ink-soft text-pretty [&_strong]:font-semibold [&_strong]:text-ink">{e.text}</p>
            {e.extra}
            <div className="mt-5">
              <Thumb src={e.img} ratio="auto" paper sizes="(min-width: 1280px) 420px, (min-width: 768px) 45vw, 100vw" />
            </div>
          </li>
        ))}
      </ol>
    </Section>
  )
}

/* ── 6. Problems ────────────────────────────────────────────── */

const PROBLEMS = [
  {
    title: 'A one-word bug in the notch design.',
    text: 'My notch coefficients were slightly off from the reference table. Checking each formula line by line, I found the notch bandwidth used the resonant frequency instead of the notch frequency. After that fix, everything matched.',
  },
  {
    title: 'Results half the size of the reference plots.',
    text: 'Peak positions matched but heights were about half. The reference table only matched if the notch zeros sat exactly on the unit circle (Qz = ∞). Re-running that way reproduced the reference exactly, so the difference was a setting, not an error. I kept Qz = 16 as specified.',
  },
  {
    title: 'A pitch table that read 7 % high.',
    text: 'After spatial differentiation each tone peaks about 7 filters towards the base of the filter tuned to it. The lookup table labels filters by their tuning, so it read slightly high. I measured the offset, checked it was the same from 80 Hz to 1 kHz, and corrected for it.',
  },
  {
    title: 'Numbers too big to simulate.',
    text: 'Without the notch filters the gain reaches about 10^45, and a time-domain simulation becomes meaningless. I computed that case exactly in the frequency domain instead, by multiplying the section responses.',
  },
  {
    title: 'Code that only worked when run from the top.',
    text: 'Running one section on its own reused a variable left over from a later section. I made each section set its own inputs, so any part can be re-run live during a demonstration.',
  },
]

function Problems() {
  return (
    <Section id="problems" title="Problems I hit and how I solved them">
      <ol className="grid gap-px border border-line bg-line md:grid-cols-2">
        {PROBLEMS.map((p, i) => (
          <li key={p.title} className={`bg-bg p-5 sm:p-6 ${i === PROBLEMS.length - 1 ? 'md:col-span-2' : ''}`}>
            <p className="font-mono text-micro uppercase text-accent">Problem {String(i + 1).padStart(2, '0')}</p>
            <h3 className="mt-2 font-display text-[1.02rem] font-semibold uppercase leading-tight tracking-[0.03em] text-ink">
              {p.title.replace(/\.$/, '')}
            </h3>
            <p className="mt-3 max-w-[70ch] text-[15px] leading-relaxed text-ink-soft text-pretty">
              {p.text.split('10^45').map((part, k, all) => (
                <Fragment key={k}>
                  {part}
                  {k < all.length - 1 && (
                    <>
                      10<sup>45</sup>
                    </>
                  )}
                </Fragment>
              ))}
            </p>
          </li>
        ))}
      </ol>
    </Section>
  )
}

/* ── 7. What I learned ──────────────────────────────────────── */

function Learned() {
  return (
    <Section id="learned" title="What I learned">
      <Bullets
        items={[
          'How a cascade of simple IIR filters can behave like a physical system, including its delays.',
          'Pole-zero design in practice: how the radius controls bandwidth and ringing, and why every filter needs its gain fixed at 0 Hz.',
          'The time–frequency trade-off: a sharper filter always takes longer to respond.',
          'Why the order of linear and non-linear steps matters (rectify first, then smooth).',
          'Pitch detection with a harmonic product spectrum, and its main failure (octave errors when a harmonic is missing).',
          'Testing a model piece by piece against known answers, and explaining every number in a live oral with changes made on the spot.',
        ]}
      />
    </Section>
  )
}

/* ── 8. More figures ────────────────────────────────────────── */

function MoreFigures() {
  return (
    <Section id="figures" title="More figures">
      <div className="grid gap-6 md:grid-cols-2 md:items-start">
        <Thumb src={im('analysis-resonator-q8-vs-q16')} ratio="auto" paper sizes="(min-width: 1024px) 440px, (min-width: 768px) 50vw, 100vw" />
        <Thumb src={im('tone-place-and-delay')} ratio="auto" paper sizes="(min-width: 1024px) 440px, (min-width: 768px) 50vw, 100vw" />
      </div>
    </Section>
  )
}

function CourseNote() {
  return (
    <aside className="mb-4 border border-dashed border-line-strong p-5 sm:p-6">
      <p className="label mb-3 text-micro">About this project</p>
      <div className="max-w-[72ch] space-y-2 text-[15px] leading-relaxed text-ink-soft">
        <p>
          Course project for ELEC3104 Digital Signal Processing at UNSW Sydney. The full solution code is not published because it
          is an assessment.
        </p>
        <p className="text-ink-faint">
          The design follows the course brief; the implementation, testing, experiments and analysis are my work for the
          assessment. The project brief, the reference values, the speech recording and the harmonic lookup table were provided
          by the ELEC3104 teaching team at UNSW.
        </p>
      </div>
    </aside>
  )
}

mount(<Page />)

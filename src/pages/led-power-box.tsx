import { ArrowDown, Check, Download } from 'lucide-react'
import type { ReactNode } from 'react'
import CaseShell from '@/case/CaseShell'
import {
  Bullets,
  CaseHero,
  Callout,
  Chips,
  DataTable,
  Downloads,
  FactGrid,
  Figure,
  NextBuild,
  PhotoSlot,
  Prose,
  Section,
  StatStrip,
  StatusChip,
  SubHead,
  Thumb,
  Timeline,
  U,
  type DownloadFile,
} from '@/case/blocks'
import type { CaseImage, TocItem } from '@/case/context'
import { mount } from '@/case/mount'
import BoardFlip from '@/components/ui/BoardFlip'

/* ──────────────────────────────────────────────────────────────
   LED Power Box — project page (munjal.dev/projects/led-power-box)
   All text and numbers come from the project pack (project.md /
   project.json). BMS V1 is built and tested; BMS Rev B and the
   power board are designed only — keep it that way in the copy.
   ────────────────────────────────────────────────────────────── */

const IMG = '/img/led-power-box'
const DL = '/downloads/led-power-box'

/** Photo slots at the top of the gallery. To fill one: put the photo in
 *  assets/img/led-power-box/photos/, set `src` (and `caption`, `alt`) here,
 *  then run `npm run optimize:images`. */
const PHOTOS: { label: string; src?: string; caption?: string; alt?: string }[] = [
  { label: 'Assembled board photo' },
  { label: 'Testing on a real pack' },
]
const photoImages: CaseImage[] = PHOTOS.filter((p) => p.src).map((p) => ({
  src: p.src!,
  caption: p.caption ?? p.label,
  alt: p.alt ?? p.label,
}))

const IMAGES: CaseImage[] = [
  {
    src: `${IMG}/bms-v1/schematic-full.png`,
    caption: 'V1 schematic as built, with the Rev B reverse-polarity fix marked in red.',
    alt: 'Full KiCad schematic of the BQ76922 and STM32G031 BMS',
  },
  {
    src: `${IMG}/bms-v1/u3-secondary-ov-test-setup.png`,
    caption: 'Test setup for the BQ771824 secondary over-voltage protector: a bench supply and four 1 kΩ resistors fake a 4-cell pack.',
    alt: 'Test setup drawing with probe points M1 to M7 on the BMS board',
  },
  {
    src: `${IMG}/bms-rev-b/reverse-polarity-q5.png`,
    caption: 'Rev B fix: Q5 in the battery negative blocks a reversed battery.',
    alt: 'Before and after schematic of the battery negative path with the new MOSFET Q5',
  },
  {
    src: `${IMG}/power-board/00-cover-overview.png`,
    caption: 'Power board Rev A: specs and the five schematic sheets.',
    alt: 'Cover page of the power board schematic with spec boxes',
  },
  ...photoImages,
  {
    src: `${IMG}/bms-v1/pcb-3d-bottom.png`,
    caption: 'Bottom side: the 2 mΩ shunt (RS1) and ground pour.',
    alt: '3D render of the bottom of the BMS PCB with a large shunt resistor in the middle',
  },
  {
    src: `${IMG}/bms-v1/assembly-drawing-top.png`,
    caption: 'Assembly drawing used for hand assembly: 76 parts, pin 1 marked in red.',
    alt: 'Top-side assembly drawing of the BMS with every reference designator',
  },
  {
    src: `${IMG}/power-board/01-input-and-3v3-5v-rails.png`,
    caption: 'Sheet 1: input and the 3.3 V / 5 V buck rails.',
    alt: 'Schematic sheet of two TPS54202 buck converters',
  },
  {
    src: `${IMG}/power-board/02-esp32-c3-controller.png`,
    caption: 'Sheet 2: ESP32-C3 controller and I/O.',
    alt: 'Schematic sheet of the ESP32-C3 module and its connections',
  },
  {
    src: `${IMG}/power-board/03-24v-led-boost-pwm.png`,
    caption: 'Sheet 3: 24 V / 2 A LED boost and PWM dimming, with the design maths.',
    alt: 'Schematic sheet of the TPS43061 boost converter and LED strip switch',
  },
  {
    src: `${IMG}/power-board/04-usb-c-pd-controller.png`,
    caption: 'Sheet 4: USB-C port and TPS25751D PD controller.',
    alt: 'Schematic sheet of the USB-C connector and PD controller',
  },
  {
    src: `${IMG}/power-board/05-bq25756-charger.png`,
    caption: 'Sheet 5: BQ25756 bidirectional charger set for 4S LiFePO4.',
    alt: 'Schematic sheet of the BQ25756 buck-boost charger',
  },
]

/** Shown in the gallery (the other images sit next to the text they explain). */
const GALLERY = [
  `${IMG}/bms-v1/pcb-3d-bottom.png`,
  `${IMG}/bms-v1/assembly-drawing-top.png`,
  `${IMG}/power-board/01-input-and-3v3-5v-rails.png`,
  `${IMG}/power-board/02-esp32-c3-controller.png`,
  `${IMG}/power-board/03-24v-led-boost-pwm.png`,
  `${IMG}/power-board/04-usb-c-pd-controller.png`,
  `${IMG}/power-board/05-bq25756-charger.png`,
]

const TOC: TocItem[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'goals', label: 'Design goals' },
  { id: 'architecture', label: 'System architecture' },
  { id: 'bms-v1', label: 'BMS V1' },
  { id: 'lessons', label: 'What I learned from V1' },
  { id: 'rev-b', label: 'BMS Rev B' },
  { id: 'power-board', label: 'Power board' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'gallery', label: 'Gallery' },
  { id: 'skills', label: 'Skills shown' },
  { id: 'downloads', label: 'Downloads' },
]

const DOWNLOADS: DownloadFile[] = [
  {
    href: `${DL}/LPF_BMS_V1_schematic_with_next_rev_markup.pdf`,
    description: 'V1 schematic as built, with the Rev B reverse-polarity fix marked up (page 2)',
    size: '304 KB',
  },
  { href: `${DL}/LPF_BMS_V1_assembly_drawing.pdf`, description: '38-page assembly drawing, part by part', size: '2.8 MB' },
  {
    href: `${DL}/LPF_BMS_V1_secondary_OV_test_procedure.pdf`,
    description: 'Secondary over-voltage test procedure and results sheet',
    size: '194 KB',
  },
  { href: `${DL}/LPF_BMS_V1_gerbers.zip`, description: 'Gerbers and drill files sent to JLCPCB', size: '213 KB' },
  { href: `${DL}/LPF_BMS_BOM.csv`, description: 'BMS bill of materials', size: '4 KB' },
  { href: `${DL}/Power_Board_RevA_schematic.pdf`, description: 'Power board 5-sheet schematic with pin tables', size: '726 KB' },
]

const SKILLS =
  'Battery management and protection design · power electronics (synchronous boost, buck, buck-boost, USB-C PD) · MOSFET selection and loss calculation · mixed-signal PCB layout in KiCad · Kelvin current sensing · bare-metal embedded C on STM32 · UART protocol design · hardware bring-up and fault finding · test procedure writing · DFM and self-assembly'
    .split(' · ')
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))

/* ── page ───────────────────────────────────────────────────── */

function Page() {
  return (
    <CaseShell toc={TOC} images={IMAGES} name="LPF_BMS" hero={<Hero />}>
      <Overview />
      <Goals />
      <Architecture />
      <BmsV1 />
      <Lessons />
      <RevB />
      <PowerBoard />

      <Section id="timeline" title="Timeline">
        <Timeline
          items={[
            { when: 'Nov 2026', what: 'BMS Rev A design and BOM; power board Rev A design and schematic (9 Nov)' },
            { when: 'Nov 2026', what: 'BMS V1 schematic (13 Nov), placement and routing in KiCad (26–27 Nov), gerbers to JLCPCB' },
            {
              when: 'Early Dec 2026',
              what: 'Boards assembled; bare-metal blink bring-up; secondary OV test; firmware running on a real pack',
            },
            {
              when: 'Dec 2026',
              what: 'BMS Rev B design (smart port, reverse polarity, Kelvin shunt, always-on MCU supply); Rev B layout in KiCad on 4 layers',
            },
            { when: 'Next', what: 'Rev B boards; power board layout and build; enclosure', next: true },
          ]}
        />
      </Section>

      <Section id="gallery" title="Gallery" lede="Renders, the assembly drawing and the five power board sheets. Click any image to open it full size; drawings can be zoomed.">
        <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
          {PHOTOS.map((p) => (p.src ? <Thumb key={p.label} src={p.src} /> : <PhotoSlot key={p.label} label={p.label} />))}
          {GALLERY.map((src) => (
            <Thumb key={src} src={src} paper={!src.includes('pcb-3d')} />
          ))}
        </div>
      </Section>

      <Section id="skills" title="Skills shown">
        <Chips items={SKILLS} />
      </Section>

      <Section
        id="downloads"
        title="Downloads"
        lede="The files I used to build and test the board. PDFs open in a new tab; the gerbers and the BOM download."
      >
        <Downloads files={DOWNLOADS} />
      </Section>

      <NextBuild slug="led-power-box" />
    </CaseShell>
  )
}

/* ── hero ───────────────────────────────────────────────────── */

function Hero() {
  return (
    <CaseHero
      title="LED Power Box"
      subtitle="4S LiFePO4 BMS + Wi-Fi LED / USB-C PD power board"
      tagline="A battery box I designed from the ground up: my own 4-cell LiFePO4 battery management board, plus a power board that runs a 24 V LED strip over Wi-Fi and charges phones and laptops over USB-C."
      badge={
        <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 border border-line-strong px-3 py-1.5 font-mono text-micro uppercase">
          <span className="flex items-center gap-2 text-signal">
            <span className="led" aria-hidden="true" /> V1 built
          </span>
          <span className="text-ink-faint" aria-hidden="true">
            ·
          </span>
          <span className="flex items-center gap-2 text-accent">
            <span className="h-1.5 w-1.5 rotate-45 border border-current" aria-hidden="true" /> Rev B in design
          </span>
        </span>
      }
      facts={[
        { label: 'Role', value: 'Solo project. Requirements, circuit design, PCB layout, assembly, bring-up, test and firmware.' },
        {
          label: 'Tools',
          value:
            'KiCad 10, STM32 (bare-metal C, GCC), STM32CubeProgrammer, TI datasheets and reference designs, JLCPCB (bare PCB and stencil), LCSC and DigiKey AU (parts).',
        },
        { label: 'Dates', value: 'Started Nov 2026 · latest update Dec 2026' },
        { label: 'KiCad project', value: <span className="font-mono text-[13px]">LPF_BMS</span> },
      ]}
      media={
        <BoardFlip
          front={`${IMG}/bms-v1/pcb-3d-top.png`}
          back={`${IMG}/bms-v1/pcb-3d-bottom.png`}
          frontAlt="3D render of the green BMS PCB with two XT60 connectors, two power MOSFETs, the BQ76922 and STM32 chips"
          backAlt="3D render of the bottom of the BMS PCB with a large shunt resistor in the middle"
          sizes="(min-width: 1024px) 46vw, 100vw"
          priority
          outline={[2.16, 2.77, 2.25, 2.88]}
          dims={['76.6 mm', '59.1 mm']}
          className="border border-line"
        />
      }
    >
      <ul className="mt-8 space-y-2.5 border-l border-line pl-4 text-[15px]">
        <StatusLine kind="built" what="BMS V1" state="Built and working on a real pack" />
        <StatusLine kind="progress" what="BMS Rev B" state="Designed; being laid out in KiCad (4-layer)" />
        <StatusLine kind="designed" what="Power board Rev A" state="Designed (schematic and BOM); not built yet" />
      </ul>
      <div className="mt-8 flex flex-wrap gap-3">
        <a href="#lessons" className="btn-primary">
          What I learned from V1 <ArrowDown size={14} />
        </a>
        <a href="#downloads" className="btn-ghost">
          <Download size={14} /> Downloads
        </a>
      </div>
    </CaseHero>
  )
}

function StatusLine({ kind, what, state }: { kind: 'built' | 'designed' | 'progress'; what: string; state: string }) {
  return (
    <li className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span className="w-40 shrink-0 font-mono text-label uppercase text-ink sm:w-44">{what}</span>
      <span className={`flex min-w-0 items-start gap-2 ${kind === 'built' ? 'text-signal' : 'text-accent'}`}>
        {kind === 'built' && <span className="led mt-[0.55em]" aria-hidden="true" />}
        {kind === 'designed' && <span className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rotate-45 border border-current" aria-hidden="true" />}
        {kind === 'progress' && <span className="mt-[0.55em] h-1.5 w-1.5 shrink-0 animate-pulse bg-current" aria-hidden="true" />}
        <span className="text-ink-soft">{state}</span>
      </span>
    </li>
  )
}

/* ── 1. overview ────────────────────────────────────────────── */

function Overview() {
  return (
    <Section id="overview" title="Overview">
      <Prose>
        <p>
          I wanted a battery-powered LED light I could control from my phone. Instead of buying a power bank and a controller, I
          decided to build the whole thing myself, including the battery protection.
        </p>
        <p>The system is two boards in a power-bank-shaped box:</p>
      </Prose>

      <ol className="mt-6 grid gap-4 md:grid-cols-2">
        <BoardCard n="01" name="BMS board (LPF_BMS)" status={<StatusChip kind="built">Built · tested</StatusChip>}>
          Protects and monitors four LiFePO4 cells in series (4S, 20 Ah). Built, tested and running firmware.
        </BoardCard>
        <BoardCard n="02" name="Power board" status={<StatusChip kind="designed">Designed</StatusChip>}>
          Takes the protected pack voltage (10–14.6 V) and makes a 24 V / 2 A LED output, 3.3 V and 5 V rails, and a 100 W
          bidirectional USB-C PD port. An ESP32 gives a Wi-Fi web page for the lights.
        </BoardCard>
      </ol>

      <Prose className="mt-6">
        <p>The design is meant for a small batch of boxes, not a one-off.</p>
      </Prose>

      <SubHead className="!mt-12">Key specs</SubHead>
      <FactGrid
        items={[
          { label: 'Battery', value: '4S LiFePO4, 20 Ah (10.0–14.6 V)' },
          { label: 'BMS current', value: '20 A continuous, 40 A bursts' },
          { label: 'LED output', value: '24 V, 2 A, 20 kHz PWM' },
          { label: 'USB-C', value: '100 W bidirectional PD; charge 14.40 V / 5 A' },
          { label: 'BMS board', value: '76.6 × 59.1 mm, 2 layers, 76 parts' },
          { label: 'Secondary OV', value: '3.85 V/cell, independent of the MCU' },
        ]}
      />
    </Section>
  )
}

function BoardCard({ n, name, status, children }: { n: string; name: string; status: ReactNode; children: ReactNode }) {
  return (
    <li className="panel relative flex flex-col gap-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-dot text-3xl font-bold leading-none text-accent">{n}</span>
        {status}
      </div>
      <p className="font-display text-lg font-semibold uppercase tracking-[0.03em] text-ink">{name}</p>
      <p className="text-[15px] leading-relaxed text-ink-soft">{children}</p>
    </li>
  )
}

/* ── 2. design goals ────────────────────────────────────────── */

function Goals() {
  return (
    <Section id="goals" title="Design goals">
      <DataTable
        caption="Design goals and targets"
        columns={['Goal', 'Target']}
        widths={['26%']}
        minWidth={520}
        rows={[
          ['Battery', '4S LiFePO4, 20 Ah cells (12.8 V nominal, 10.0–14.6 V)'],
          ['LED output', '24 V, 2 A (48 W), dimmed by 20 kHz PWM'],
          ['Charging', 'USB-C PD in, 14.40 V CV / 5 A CC'],
          ['USB-C out', 'Up to 65 W to a phone or laptop (100 W possible later)'],
          ['BMS current', '20 A continuous, 40 A bursts'],
          ['BMS budget', 'A$40–50 per board, cells not included'],
          ['Configuration', 'No OTP anywhere. The MCU writes the full BMS configuration into RAM at every boot'],
          ['Assembly', 'I assemble the boards myself; JLCPCB makes only the bare PCB and stencil'],
        ]}
      />
      <Callout label="Why no OTP" className="mt-8">
        <p>
          The “no OTP” rule was a deliberate choice: one-time-programmable settings lock a board to one configuration, and I wanted to
          be able to change every protection limit in firmware.
        </p>
      </Callout>
    </Section>
  )
}

/* ── 3. system architecture ─────────────────────────────────── */

function Architecture() {
  return (
    <Section id="architecture" title="System architecture">
      <figure aria-labelledby="arch-cap" className="relative border border-line bg-bg-subtle/40 px-4 py-8 sm:px-8 sm:py-10">
        <div aria-hidden="true" className="via-grid pointer-events-none absolute inset-0 opacity-40" />
        <div className="relative mx-auto max-w-xl">
          {/* pack */}
          <div className="flex items-center justify-center gap-4 border border-line-strong bg-bg px-4 py-3">
            <Cells />
            <span className="font-mono text-[13px] text-ink">4S LiFePO4 pack (20 Ah)</span>
          </div>

          <Wire />

          <ArchBlock
            name="BMS board (LPF_BMS)"
            status={<StatusChip kind="built">Built</StatusChip>}
            lines={['BQ76922 AFE + STM32G031 MCU', 'high-side CHG/DSG FETs, 2 mΩ shunt', 'BQ771824 secondary over-voltage']}
          />

          {/* power + UART between the boards */}
          <div className="relative flex h-24 justify-center gap-16 sm:gap-28">
            <div className="flex flex-col items-center">
              <span className="flow-down w-[3px] flex-1" />
              <span className="h-0 w-0 border-x-[5px] border-t-[7px] border-x-transparent border-t-accent" />
            </div>
            <div className="flex flex-col items-center">
              <span className="w-px flex-1 border-l border-dashed border-ink-faint" />
            </div>
            <span className="absolute left-0 top-1/2 -translate-y-1/2 font-mono text-micro uppercase text-ink-soft sm:left-2">
              PACK+ / PACK−
              <br />
              <span className="text-ink-faint">(XT60)</span>
            </span>
            <span className="absolute right-0 top-1/2 -translate-y-1/2 text-right font-mono text-micro uppercase text-ink-soft sm:right-2">
              UART link
            </span>
          </div>

          <ArchBlock
            name="Power board"
            status={<StatusChip kind="designed">Designed</StatusChip>}
            lines={[
              'ESP32-C3 (Wi-Fi web UI)',
              <>
                TPS43061 boost <Arrow /> 24 V LED strip
              </>,
              <>
                TPS25751D + BQ25756 <Arrow /> USB-C PD 100W
              </>,
              <>
                2× TPS54202 <Arrow /> 3.3 V and 5 V rails
              </>,
            ]}
          />
        </div>
        <figcaption id="arch-cap" className="sr-only">
          Block diagram: the 4S LiFePO4 pack feeds the BMS board, which connects to the power board through PACK+ / PACK− (XT60) and
          a UART link.
        </figcaption>
      </figure>

      <Callout label="Ground reference" className="mt-8">
        <p>
          Ground on the power board is PACK− after the BMS shunt, so the BMS measures every amp the LEDs and the USB port use.
        </p>
      </Callout>
    </Section>
  )
}

function Arrow() {
  return (
    <span className="mx-1 text-accent" aria-label="to">
      →
    </span>
  )
}

function Wire() {
  return (
    <div aria-hidden="true" className="flex h-12 flex-col items-center">
      <span className="flow-down w-[3px] flex-1" />
      <span className="h-0 w-0 border-x-[5px] border-t-[7px] border-x-transparent border-t-accent" />
    </div>
  )
}

function Cells() {
  return (
    <span aria-hidden="true" className="flex items-center gap-1">
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className="relative h-6 w-3.5 border border-accent/80 bg-accent/15">
          <span className="absolute -top-[3px] left-1/2 h-[3px] w-1.5 -translate-x-1/2 bg-accent/80" />
        </span>
      ))}
    </span>
  )
}

function ArchBlock({ name, status, lines }: { name: string; status: ReactNode; lines: ReactNode[] }) {
  return (
    <div className="relative border border-line-strong bg-bg shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
        <span className="font-display text-[15px] font-semibold uppercase tracking-[0.04em] text-ink">{name}</span>
        {status}
      </div>
      <ul className="space-y-1.5 px-4 py-3 font-mono text-[12.5px] leading-snug text-ink-soft">
        {lines.map((l, i) => (
          <li key={i}>{l}</li>
        ))}
      </ul>
    </div>
  )
}

/* ── 4. BMS V1 ──────────────────────────────────────────────── */

function BmsV1() {
  return (
    <Section id="bms-v1" title="The BMS board (V1)" status={{ kind: 'built', label: 'Built · working on a real pack' }}>
      <SubHead>What it does</SubHead>
      <Bullets
        items={[
          'Measures each cell voltage, pack current and temperature.',
          'Turns the charge and discharge paths on and off with two back-to-back N-channel MOSFETs on the high side.',
          'Balances the cells.',
          'Trips on over-voltage, under-voltage, over-current and short circuit, all set from firmware.',
          'Has an independent second over-voltage protector that can blow a self-control fuse if everything else fails.',
        ]}
      />

      <SubHead>Key parts</SubHead>
      <DataTable
        caption="BMS V1 key parts"
        columns={['Function', 'Part', 'Notes']}
        mono={[1]}
        widths={['24%', '31%']}
        minWidth={760}
        rows={[
          ['Battery monitor / protector (AFE)', 'TI BQ76922', '3–5 series cells, high-side FET drivers, configured from RAM only'],
          ['MCU', 'ST STM32G031G8U6', 'Cortex-M0+, 64 KB flash, talks to the AFE over I²C'],
          ['Charge / discharge FETs', '2× Infineon BSC010N04LS', '40 V, 1.0 mΩ, back-to-back'],
          ['Current shunt', 'Bourns CSS2H-2512K-2L00F', '2 mΩ, 1 %, 5 W'],
          ['Secondary over-voltage', 'TI BQ771824', 'Trips at 3.85 V/cell, ~4 s delay, independent of the MCU'],
          ['Last-resort fuse', 'Eaton SCF5432-30-04', '30 A self-control fuse, blown by Q4 (BSL606SN) when the secondary protector trips'],
          ['Surge clamps', '2× SMBJ16A', 'Battery side and pack side'],
          ['AFE regulator pass', 'BCX56-16', 'Feeds the BQ76922 regulator'],
          ['Temperature', <Plain>2× 10k NTC on the cells, 1× NTC on the FET copper</Plain>, ''],
          ['Connectors', <Plain>XT60PW-F (pack and battery), JST XH (cell sense, NTC, UART)</Plain>, ''],
        ]}
      />
      <p className="mt-4 text-sm text-ink-faint">
        Full BOM:{' '}
        <a href={`${DL}/LPF_BMS_BOM.csv`} download="LPF_BMS_BOM.csv" className="font-mono text-accent underline-offset-4 hover:underline">
          LPF_BMS_BOM.csv
        </a>
      </p>

      <Figure src={`${IMG}/bms-v1/schematic-full.png`} paper className="mt-10" />

      <SubHead>Board</SubHead>
      <StatStrip
        size="md"
        lead
        items={[
          {
            value: (
              <>
                76.6<span className="text-[0.7em] text-ink-faint">×</span>59.1<U>mm</U>
              </>
            ),
            label: 'Board size · 2 layers, 1.6 mm',
          },
          { value: '76', label: 'Parts (75 top, 1 bottom)' },
          { value: '35', label: 'BOM lines' },
        ]}
      />
      <Prose className="mt-5">
        <p>Designed and routed in KiCad 10, gerbers sent to JLCPCB, assembled by me.</p>
      </Prose>

      <SubHead>Firmware (V1)</SubHead>
      <Bullets
        items={[
          'The MCU writes the whole BQ76922 configuration into RAM at every boot.',
          'Power saving: the AFE goes to SLEEP below 20 mA. The MCU sits in STOP mode and wakes on a low-power timer, with a ~32 s watchdog.',
          'One button does three things: short press shows state of charge as LED blinks, double press prints a UART report, hold 5 s puts the pack into storage mode (AFE in DEEPSLEEP, MCU in STOP).',
          'A UART debug console, which can also put the MCU into its UART bootloader for re-flashing.',
          'Bring-up firmware: a bare-metal LED blink test (no HAL, registers only, SysTick timer).',
        ]}
      />

      <SubHead>Testing</SubHead>
      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:items-start">
        <div>
          <Prose>
            <p>
              I used a step-by-step test procedure for the secondary over-voltage protector (BQ771824), with a bench supply and four
              1 kΩ resistors as a fake 4-cell stack, and the fuse deliberately not fitted. It checks:
            </p>
          </Prose>
          <ul className="mt-5 max-w-[68ch] border-t border-line">
            {[
              ['Trip voltage', 'expected 15.3–15.5 V for the pack'],
              ['Trip delay', '3–5 s'],
              ['Short spike', "doesn't trip it"],
              ['Release voltage', ''],
              ["Each cell's unbalanced trip", ''],
            ].map(([k, v]) => (
              <li key={k} className="flex items-baseline gap-3 border-b border-line py-2.5 text-[15px]">
                <Check size={14} className="relative top-0.5 shrink-0 text-signal" aria-hidden="true" />
                <span className="text-ink">{k}</span>
                {v && <span className="ml-auto text-right font-mono text-[12.5px] text-ink-soft">{v}</span>}
              </li>
            ))}
          </ul>
          <Prose className="mt-5">
            <p>
              The procedure and results sheet is in the downloads:{' '}
              <a
                href={`${DL}/LPF_BMS_V1_secondary_OV_test_procedure.pdf`}
                target="_blank"
                rel="noopener"
                className="text-accent underline decoration-accent/40 underline-offset-4 hover:decoration-accent"
              >
                secondary OV test procedure (PDF)
              </a>
              . Then I tested the full board on a real LiFePO4 pack with the firmware running.
            </p>
          </Prose>
        </div>
        <Figure src={`${IMG}/bms-v1/u3-secondary-ov-test-setup.png`} paper sizes="(min-width: 1280px) 440px, (min-width: 1024px) 70vw, 100vw" />
      </div>
    </Section>
  )
}

/** A descriptive cell inside a part-number (mono) column */
function Plain({ children }: { children: ReactNode }) {
  return <span className="font-sans text-[15px] text-ink-soft">{children}</span>
}

/* ── 5. lessons ─────────────────────────────────────────────── */

const LESSONS: { title: string; found: string; fix: string; extra?: 'shunt' | 'q5' }[] = [
  {
    title: 'Shunt not Kelvin-connected',
    found:
      'The sense traces joined the ground pour a few mm from the shunt, so the AFE read about 2.60 mΩ instead of 2.00 mΩ. I calibrated it in firmware.',
    fix: 'Rev B routes true Kelvin sense lines.',
    extra: 'shunt',
  },
  {
    title: 'Wrong transistor pinout',
    found: 'The BCX56 that was supplied is pinned B-C-E, but the footprint was E-C-B.',
    fix: 'Rev B specifies the exact part number and matching footprint.',
  },
  {
    title: 'AFE regulator starts off',
    found:
      'After a reset with no OTP, the BQ76922 comes up with its 3.3 V regulator off, so the MCU loses power and needs an external 3.3 V to restart.',
    fix: 'Rev B adds an always-on, very low current supply for the MCU.',
  },
  {
    title: 'Pack output floats',
    found: 'The pack output floats to about 15 V when both FETs are off.',
    fix: 'Rev B adds a defined bleed and a sense path.',
  },
  {
    title: 'No reverse-battery protection',
    found: 'A battery plugged in backwards would make the TVS diode short the pack and destroy the AFE through the cell-sense lead.',
    fix: 'Rev B adds Q5, a 1 mΩ N-MOSFET in the battery negative.',
    extra: 'q5',
  },
  {
    title: 'Fuse pin and fuse',
    found: 'The fuse pin on the AFE was left floating and the SCF fuse was bridged during testing.',
    fix: 'Both are addressed in Rev B.',
  },
]

function Lessons() {
  return (
    <Section
      id="lessons"
      title="What I learned from V1"
      status={{ kind: 'note', label: 'Found during bring-up' }}
      lede="These are real problems found during bring-up. Each one has a fix in Rev B."
    >
      <ol className="grid gap-4 md:grid-cols-2">
        {LESSONS.map((l, i) => {
          // the reverse-polarity fix gets room for its drawing; the last card spans the row so the grid ends square
          const figure = l.extra === 'q5'
          const row = !figure && i === LESSONS.length - 1
          const found = (
            <div>
              <p className="font-mono text-micro uppercase text-ink-faint">Found in V1</p>
              <p className="mt-1.5 text-[15px] leading-relaxed text-ink-soft">{l.found}</p>
              {l.extra === 'shunt' && <ShuntReading />}
            </div>
          )
          const fix = (
            <div className={row ? 'md:border-l md:border-dashed md:border-line-strong md:pl-6' : 'border-t border-dashed border-line-strong pt-4'}>
              <p className="flex items-center gap-2 font-mono text-micro uppercase text-accent">
                <span className="h-1.5 w-1.5 rotate-45 border border-current" aria-hidden="true" /> Fix in Rev B
              </p>
              <p className="mt-1.5 text-[15px] leading-relaxed text-ink">{l.fix}</p>
            </div>
          )
          const head = (
            <div className="flex items-start gap-4">
              <span className="font-dot text-[2.6rem] font-bold leading-[0.8] text-accent">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="pt-1 font-display text-lg font-semibold uppercase leading-tight tracking-[0.03em] text-ink">{l.title}</h3>
            </div>
          )
          return (
            <li key={l.title} className={`panel group relative overflow-hidden ${figure || row ? 'md:col-span-2' : 'flex flex-col'}`}>
              <span
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-[2px] origin-left scale-x-0 bg-accent transition-transform duration-500 group-hover:scale-x-100"
              />
              {figure ? (
                <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
                  <div className="flex flex-col gap-5">
                    {head}
                    {found}
                    {fix}
                  </div>
                  <Figure
                    src={`${IMG}/bms-rev-b/reverse-polarity-q5.png`}
                    paper
                    sizes="(min-width: 1280px) 520px, (min-width: 1024px) 45vw, 100vw"
                  />
                </div>
              ) : row ? (
                <div className="flex flex-col gap-5 p-5 sm:p-6">
                  {head}
                  <div className="grid gap-5 md:grid-cols-2 md:gap-6">
                    {found}
                    {fix}
                  </div>
                </div>
              ) : (
                <div className="flex flex-1 flex-col gap-5 p-5 sm:p-6">
                  {head}
                  <div className="flex-1">{found}</div>
                  {fix}
                </div>
              )}
            </li>
          )
        })}
      </ol>
    </Section>
  )
}

/** 2.00 mΩ fitted vs about 2.60 mΩ read, both bars drawn to the same scale. */
function ShuntReading() {
  const rows = [
    { label: 'Shunt', value: '2.00 mΩ', w: 2.0, tone: 'bg-ink-faint/60' },
    { label: 'AFE read', value: '≈ 2.60 mΩ', w: 2.6, tone: 'bg-viz-1' },
  ]
  return (
    <div className="mt-4 space-y-2" aria-hidden="true">
      {rows.map((r) => (
        <div key={r.label} className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-3 font-mono text-micro uppercase">
          <span className="text-ink-faint">{r.label}</span>
          <span className="flex items-center gap-2">
            <span className={`h-3 shrink-0 rounded-r-[4px] ${r.tone}`} style={{ width: `${(r.w / 2.6) * 72}%` }} />
            <span className="whitespace-nowrap text-ink-soft">{r.value}</span>
          </span>
        </div>
      ))}
    </div>
  )
}

/* ── 6. Rev B ───────────────────────────────────────────────── */

function RevB() {
  return (
    <Section
      id="rev-b"
      title="BMS Rev B (in design)"
      status={{ kind: 'progress', label: 'Designed · layout in progress' }}
      lede={
        <>
          Rev B keeps everything that worked and adds a <strong className="font-semibold text-ink">“smart port”</strong>: nothing gets
          power and no charger is accepted until it has asked over UART and the BMS has checked the connection.
        </>
      }
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <Handshake
          side="Load side"
          steps={[
            <>
              The device asks for a current, for example <q className="font-mono text-[13px] text-ink">I will draw at most 2000 mA</q>.
            </>,
            'The BMS checks faults, state of charge and temperature.',
            'It pre-checks the load through the BQ76922 pre-discharge path: refuses a short, measures a resistive load, pre-charges a large capacitor.',
            'Then it turns the output on.',
            "It sets the AFE's hardware over-current trip just above the granted current, and the firmware also trips at grant + 10 % within about 100 ms.",
          ]}
        />
        <Handshake
          side="Charger side"
          steps={[
            'The charge FET is off by default.',
            'The charger states its maximum voltage and current.',
            'The BMS asks for a small test voltage and checks polarity and level with a new pack-voltage sense divider (reads −20 V to +20 V, survives ±30 V).',
            'Only then does it turn charging on.',
            'It sends new current limits during the charge (CV taper, balancing, temperature, low-cell recovery).',
          ]}
        />
      </div>

      <FactGrid
        className="mt-8"
        items={[
          {
            label: 'Two identical smart ports',
            value: "The MCU's two UARTs. The first line a device sends sets the port's role: load, charger, or bench console.",
          },
          { label: 'Heartbeat', value: '0.5 s heartbeat; output off after 2 s with no heartbeat.' },
          {
            label: 'Telemetry',
            value:
              'Cell voltages, current, SOC, temperatures and fault flags at 1 Hz, relayed over Wi-Fi by the connected ESP32 devices. Remote commands can never change protection limits.',
          },
          { label: 'Port protection', value: 'Every port pin survives a 15 V short to the pack.' },
          { label: 'Storage current target', value: 'Under 50 µA (about 42 µA, with the AFE charge pump turned off).' },
          { label: 'Board', value: '4-layer, laid out in KiCad.' },
        ]}
      />
    </Section>
  )
}

function Handshake({ side, steps }: { side: string; steps: ReactNode[] }) {
  return (
    <div className="panel p-5 sm:p-6">
      <p className="flex items-center justify-between gap-3">
        <span className="font-display text-lg font-semibold uppercase tracking-[0.03em] text-ink">{side}</span>
        <span className="font-mono text-micro uppercase text-ink-faint">UART smart port</span>
      </p>
      <ol className="relative mt-5 space-y-4 border-l border-line-strong pl-6">
        {steps.map((s, i) => (
          <li key={i} className="relative text-[15px] leading-relaxed text-ink-soft">
            <span
              aria-hidden="true"
              className="absolute -left-[33px] top-0.5 flex h-[18px] w-[18px] items-center justify-center border border-accent bg-bg font-mono text-[9px] text-accent"
            >
              {i + 1}
            </span>
            {s}
          </li>
        ))}
      </ol>
    </div>
  )
}

/* ── 7. power board ─────────────────────────────────────────── */

function PowerBoard() {
  return (
    <Section id="power-board" title="Power board (Rev A, designed)" status={{ kind: 'designed', label: 'Designed · not built yet' }}>
      <Prose>
        <p>Designed as a schematic and BOM. It has not been built yet.</p>
      </Prose>
      <DataTable
        className="mt-8"
        caption="Power board blocks"
        columns={['Block', 'Part', 'What it does']}
        mono={[1]}
        widths={['20%', '28%']}
        minWidth={760}
        rows={[
          ['3.3 V and 5 V rails', '2× TI TPS54202 buck', '3.39 V for the ESP32 and PD controller, 4.95 V for the USB-C 5 V supply'],
          ['Controller', 'Espressif ESP32-C3-MINI-1', 'Wi-Fi web page, LED PWM, reads PD status over I²C, UART to the BMS'],
          ['LED boost', 'TI TPS43061 synchronous boost + 2× BSC067N06LS3', '10–14.6 V in → 24 V / 2 A, enabled by the ESP32'],
          ['LED dimming', 'AO3400A low-side MOSFET', '20 kHz PWM, gamma-corrected in firmware'],
          [
            'USB-C PD',
            'TI TPS25751D + BQ25756',
            "Bidirectional 100 W: charges the pack from a PD charger, or charges a phone/laptop from the pack. Based on TI's PMP41062 reference design, re-targeted to 4S LiFePO4",
          ],
        ]}
      />

      <Figure src={`${IMG}/power-board/00-cover-overview.png`} paper className="mt-10" />

      <SubHead>Design numbers</SubHead>
      <div className="grid gap-4 sm:grid-cols-2">
        <Calc label="Boost output" formula="1.22 V × (1 + 187 k / 10 k)" result="24.0 V" note="Over-voltage trip at 25.7 V." />
        <Calc
          label="Boost current limit"
          formula="50–72 mV ÷ 7 mΩ"
          result="7.1–10.3 A"
          note="Above the 5.8 A inductor peak and well below the 15.5 A saturation current."
        />
        <Calc label="Boost switching" result="≈ 570 kHz" note="Soft start ≈ 24 ms." />
        <Calc
          label="Charge voltage"
          result="14.40 V"
          note="Set by changing the reference design's feedback divider (249 k → 210 k)."
        />
      </div>

      <CurrentBudget />

      <Bullets
        className="mt-10"
        items={[
          <>
            <strong>No relay:</strong> the boost is switched by its enable pin and the strip by a MOSFET, so off-state current is in
            microamps.
          </>,
          <>
            <strong>Charging works even with the ESP32 off:</strong> the PD controller runs from USB power and configures the charger
            from its own EEPROM.
          </>,
          <>
            <strong>Each fault has a hardware stop as well as firmware:</strong> boost OVP, boost current limit, a 10 A input fuse, and a
            TVS on VBUS.
          </>,
        ]}
      />
    </Section>
  )
}

function Calc({ label, formula, result, note }: { label: string; formula?: string; result: string; note: string }) {
  return (
    <div className="panel flex flex-col p-5">
      <p className="label text-micro">{label}</p>
      {formula && <p className="mt-3 font-mono text-[13px] leading-snug text-ink-soft">{formula} =</p>}
      <p className={`font-dot text-[2.2rem] font-bold leading-none text-ink ${formula ? 'mt-2' : 'mt-3'}`}>{result}</p>
      <p className="mt-auto pt-4 text-sm leading-snug text-ink-faint">{note}</p>
    </div>
  )
}

/** LEDs 5.1 A + 65 W USB 6.8 A + logic ≈ 12 A, inside the BMS 20 A rating — drawn to scale. */
function CurrentBudget() {
  const seg = [
    { label: 'LEDs', value: '5.1 A', a: 5.1, tone: 'bg-viz-1', ink: 'text-viz-1-ink' },
    { label: '65 W USB', value: '6.8 A', a: 6.8, tone: 'bg-viz-2', ink: 'text-viz-2-ink' },
    { label: 'Logic', value: '', a: 12 - 5.1 - 6.8, tone: 'bg-ink-faint', ink: '' },
  ]
  const pct = (a: number) => `${(a / 20) * 100}%`
  /* every block gives up 2px on its right so the surface shows between blocks
     and the 12 A line lands exactly on the end of the stack */
  const block = (a: number) => ({ width: `calc(${pct(a)} - 2px)`, marginRight: 2, minWidth: 1 })
  return (
    <figure className="panel mt-4 p-5 sm:p-6">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="label text-micro">Worst-case pack current</span>
        <span className="font-mono text-micro uppercase text-ink-soft">
          ≈ 12 A <span className="text-ink-faint">of the BMS 20 A rating</span>
        </span>
      </figcaption>
      <div
        className="relative mt-6"
        role="img"
        aria-label="Worst-case pack current: LEDs 5.1 A plus 65 W USB 6.8 A plus logic, about 12 A, inside the BMS 20 A rating"
      >
        <div className="flex h-6">
          {seg.map((s) => (
            <span
              key={s.label}
              title={s.value ? `${s.label}: ${s.value}` : s.label}
              className={`flex h-full items-center justify-center overflow-hidden ${s.tone}`}
              style={block(s.a)}
            >
              {s.value && <span className={`font-mono text-micro font-medium ${s.ink}`}>{s.value}</span>}
            </span>
          ))}
          <span title="Headroom up to 20 A" className="h-full flex-1 rounded-r-[4px] bg-bg-elevated" />
        </div>
        <span
          className="pointer-events-none absolute -top-2 -bottom-2 border-l-[1.5px] border-dashed border-ink-soft"
          style={{ left: `calc(${pct(12)} - 1px)` }}
        />
      </div>
      <div className="relative mt-3 h-4 font-mono text-micro text-ink-faint" aria-hidden="true">
        <span className="absolute left-0">0</span>
        <span className="absolute -translate-x-1/2 text-ink-soft" style={{ left: pct(12) }}>
          ≈ 12 A
        </span>
        <span className="absolute right-0">20 A</span>
      </div>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 font-mono text-micro uppercase text-ink-soft" aria-hidden="true">
        {seg.map((s) => (
          <span key={s.label} className="flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-[2px] ${s.tone}`} />
            {s.label}
          </span>
        ))}
        <span className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-[2px] bg-bg-elevated ring-1 ring-inset ring-line" />
          Headroom
        </span>
      </div>
    </figure>
  )
}

mount(<Page />)

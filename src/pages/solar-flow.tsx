import { ArrowDown, Download, Play } from 'lucide-react'
import { lazy, Suspense, useState, type ReactNode } from 'react'
import CaseShell from '@/case/CaseShell'
import {
  Bullets,
  CaseHero,
  Callout,
  Chips,
  Code,
  DataTable,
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
import type { CaseImage, TocItem } from '@/case/context'
import { mount } from '@/case/mount'
import { imageMeta } from '@/components/ui/Img'

const SolarflowSim = lazy(() => import('@/components/SolarflowSim'))

/* ──────────────────────────────────────────────────────────────
   Solar Flow — project page (munjal.dev/projects/solar-flow)
   Copy is lifted from the content pack (PROJECT.md / project.json),
   captions and alt text from images.json. Numbers are as measured:
   don't round them, and keep each caveat next to its number.
   Two-person project: keep the contribution split visible.
   ────────────────────────────────────────────────────────────── */

const IMG = '/img/solar-flow'

const F = {
  overview: `${IMG}/fig01_system_overview.jpg`,
  block: `${IMG}/fig02_block_diagram.jpg`,
  mcu2: `${IMG}/fig08_node_mcu2_control_board.jpg`,
  psu: `${IMG}/fig03_psu_board_assembled.jpg`,
  mcu1: `${IMG}/fig04_node_mcu1_house_sim.jpg`,
  mcu3: `${IMG}/fig05_node_mcu3_inverter_sim.jpg`,
  mcu4: `${IMG}/fig07_node_mcu4_display.jpg`,
  relay: `${IMG}/fig06_relay_board_and_switches.jpg`,
  dashboard: `${IMG}/fig14_web_dashboard.png`,
  display: `${IMG}/fig13_display_running.jpg`,
  softstart: `${IMG}/fig09_scope_rail_softstart.jpg`,
  ringing: `${IMG}/fig10_scope_switchnode_ringing.jpg`,
  skipping: `${IMG}/fig11_scope_switchnode_frequency.jpg`,
  nodeSch: `${IMG}/appB1_nodeboard_schematic.png`,
  nodeLayout: `${IMG}/appB1_nodeboard_layout.png`,
  node3d: `${IMG}/appB1_nodeboard_3d.png`,
  psuSch: `${IMG}/appB2_psu_schematic.png`,
  psuLayout: `${IMG}/appB2_psu_layout.png`,
  psu3d: `${IMG}/appB2_psu_3d.png`,
}

/** Every image, in the order it appears on the page (this gives the figure numbers). */
const IMAGES: CaseImage[] = [
  {
    src: F.overview,
    caption:
      'The complete four-node Solar Flow rig: ESP32-S3 nodes on a shared I²C bus, custom buck supply board, relay bank and local display.',
    alt: 'Four green ESP32-S3 circuit boards wired together on a pegboard, with a blue four-channel relay module and a small colour display',
  },
  {
    src: F.block,
    caption:
      'System block diagram: power distribution, the I²C bus linking all four nodes, the MQTTS cloud path and the relay actuation chain.',
    alt: 'System architecture diagram showing a 12V supply feeding a DC-DC board, four microcontroller nodes on an I²C bus, an EMQX broker and a relay board',
  },
  {
    src: F.mcu2,
    caption: 'The control board (MCU2) — sole I²C bus master and the node running all decision logic.',
    alt: 'An ESP32-S3 module on a custom green carrier PCB with coloured wires leaving the relay driver and sense headers',
  },
  {
    src: F.psu,
    caption:
      'The custom 12 V → 3.3 V synchronous buck supply (MP8759GD-Z, 48×48 mm, two-layer), powered from a USB-C PD trigger.',
    alt: 'A square green power supply PCB with surface-mount components and an electrolytic capacitor, connected to a small USB-C trigger board',
  },
  {
    src: F.mcu1,
    caption: 'The house simulator node (MCU1), running the occupancy state machine and the four appliance need models.',
    alt: 'An ESP32-S3 carrier board with a ribbon of coloured wires leaving the relay sense header',
  },
  {
    src: F.mcu3,
    caption:
      'The inverter simulator node (MCU3) with the light-dependent resistor fitted at the board edge, feeding the ADC-mode irradiance estimate.',
    alt: 'An ESP32-S3 carrier board with a small round light-dependent resistor mounted at one edge',
  },
  {
    src: F.mcu4,
    caption: 'The display node (MCU4) wired to its 2-inch ILI9225 SPI TFT.',
    alt: 'An ESP32-S3 carrier board wired by a ribbon to a small rectangular TFT display module',
  },
  {
    src: F.relay,
    caption:
      'The actuation subsystem: a four-channel opto-isolated relay board and the manual switch panel that emulates appliance sense contacts.',
    alt: 'A blue four-channel relay module wired to a small board of toggle switches',
  },
  {
    src: F.dashboard,
    caption:
      'The web dashboard at the end of a counterfactual run, metering both houses side by side: where the solar went, live state, and each appliance’s internal need model.',
    alt: 'A dark dashboard showing $898 projected yearly saving, a stacked bar chart of self-consumed, exported and imported energy, a 55 percent solar-used dial, and four appliance cards',
  },
  {
    src: F.display,
    caption:
      'The local display in SMART mode: live PV, house load and net surplus, self-consumption bar, per-appliance commit state and cumulative savings.',
    alt: 'A small colour TFT screen reading SOLAR FLOW SMART, showing PV 14898W, LOAD 6859W, NET 8039W, a 40 percent self-consumption bar and a house icon with four green appliance tiles',
  },
  {
    src: F.softstart,
    caption:
      '3.3 V rail start-up at 1 ms/div: a monotonic ramp to regulation with 0.00% overshoot — important because an overshooting rail would stress the ESP32-S3 supply pin at every power-on.',
    alt: 'An oscilloscope screen showing a voltage trace rising smoothly from zero to a flat level, with measurement readouts along the bottom',
  },
  {
    src: F.ringing,
    caption:
      'Switch-node transition at 1 µs/div: the fast edge excites a ~10 MHz damped oscillation in the parasitic commutation loop — the dominant broadband emissions source on the board.',
    alt: 'An oscilloscope screen showing a sharp voltage spike followed by a decaying high-frequency oscillation',
  },
  {
    src: F.skipping,
    caption:
      'Switch node at no load, 20 µs/div: isolated narrow pulses repeating at roughly 46 kHz rather than a continuous train at nominal frequency — the signature of pulse-skipping, and the evidence that explained the elevated no-load rail voltage.',
    alt: 'An oscilloscope screen showing a series of widely spaced narrow voltage spikes along a flat baseline',
  },
  {
    src: F.nodeSch,
    caption:
      'KiCad schematic of the universal ESP32-S3 node carrier board, with functional blocks grouped: decoupling, power distribution, programming header, I²C connectors and pull-ups, relay drive and sense, EN reset RC, boot-mode network and the LDR divider.',
    alt: 'A KiCad schematic sheet with labelled blocks around a central ESP32-S3 module symbol',
  },
  {
    src: F.nodeLayout,
    caption:
      'Two-layer PCB layout of the node carrier board. The two I²C connectors sit side by side so nodes daisy-chain onto one bus without stubs.',
    alt: 'A KiCad PCB layout view showing red top-layer traces and blue bottom-layer traces around a central module footprint',
  },
  {
    src: F.node3d,
    caption: 'KiCad 3D render of the node carrier board, used to check connector orientation and clearances before manufacture.',
    alt: 'A 3D render of a green PCB with pin headers, surface-mount passives and two tactile buttons',
  },
  {
    src: F.psuSch,
    caption:
      'Power supply schematic: input filter and bulk capacitance, enable logic, bootstrap network, the R5/R6 feedback divider that sets 3.307 V, output sense, power-good, inductor and output filter.',
    alt: 'A KiCad schematic sheet of a buck converter with labelled functional blocks around an MP8759GD-Z symbol',
  },
  {
    src: F.psuLayout,
    caption:
      'PCB layout of the supply board. Input capacitance sits hard against the converter’s VIN pins to minimise the high-di/dt input loop, and the feedback trace is routed away from the switch node.',
    alt: 'A square KiCad PCB layout with input and output terminal blocks, a row of passives and a central converter footprint',
  },
  {
    src: F.psu3d,
    caption: 'KiCad 3D render of the power supply board.',
    alt: 'A 3D render of a square green PCB with two terminal blocks, an electrolytic capacitor and surface-mount components',
  },
]

const TOC: TocItem[] = [
  { id: 'problem', label: 'The problem' },
  { id: 'different', label: 'What makes it different' },
  { id: 'built', label: 'How it’s built' },
  { id: 'results', label: 'Results' },
  { id: 'stories', label: 'Engineering stories' },
  { id: 'stack', label: 'Tech stack' },
  { id: 'contribution', label: 'My contribution' },
  { id: 'limitations', label: 'Limitations' },
  { id: 'demo', label: 'Demo video' },
]

function Page() {
  return (
    <CaseShell toc={TOC} images={IMAGES} name="Solar Flow" hero={<Hero />} intro={<Metrics />}>
      <Problem />
      <Different />
      <Built />
      <Results />
      <Stories />
      <Stack />
      <Contribution />
      <Limitations />
      <Demo />
      <NextBuild slug="solar-flow" />
    </CaseShell>
  )
}

/* ── Hero ───────────────────────────────────────────────────── */

function Hero() {
  return (
    <CaseHero
      title="Solar Flow"
      subtitle="A surplus-following load-shifting controller for residential rooftop solar"
      tagline="Four ESP32-S3 nodes that work out how much solar surplus exists right now, which appliances actually need energy, and switch the ones that fit — raising self-consumption from 14% to 55% in a metered side-by-side test."
      badge={
        <div className="flex flex-wrap gap-2">
          <StatusChip kind="built">Complete</StatusChip>
          <StatusChip kind="note">Two-person project</StatusChip>
        </div>
      }
      facts={[
        { label: 'Course', value: 'ELEC3117 Electrical Engineering Design, UNSW Sydney' },
        { label: 'When', value: 'Term 2, 2026' },
        { label: 'Team', value: 'Munjal Nayak and Malloy Huang' },
        { label: 'My part', value: 'Control board (MCU2), power supply board, system bring-up and integration' },
      ]}
      media={<Figure src={F.overview} priority sizes="(min-width: 1024px) 46vw, 100vw" />}
    >
      <p className="mt-6 max-w-[58ch] border-l-2 border-line-strong pl-4 text-[15px] leading-relaxed text-ink-faint">
        Malloy Huang built the house simulator (MCU1) and the display node (MCU4). The inverter simulator (MCU3) was shared.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <a href="#demo" className="btn-primary">
          <Play size={14} /> Watch the demo
        </a>
        <a href="#stories" className="btn-ghost">
          Engineering stories <ArrowDown size={14} />
        </a>
      </div>
    </CaseHero>
  )
}

/* ── Headline numbers (straight under the hero) ─────────────── */

function Vs() {
  return <span className="mx-2 align-middle font-mono text-[0.3em] font-normal uppercase tracking-[0.08em] text-ink-faint">vs</span>
}

function Metrics() {
  return (
    <StatStrip
      cols={3}
      lead={2}
      className="border-t-0"
      items={[
        {
          value: (
            <>
              55%
              <Vs />
              <span className="text-ink-faint">14%</span>
            </>
          ),
          label: 'Self-consumption',
          note: 'Solar Flow vs no smart control, metered side-by-side over 1.10 emulated days',
        },
        {
          value: (
            <>
              $898<U>/yr</U>
            </>
          ),
          label: 'Projected annual saving',
          note: (
            <>
              At 30 c/kWh buy, 5 c/kWh feed-in. Needs normalising before it’s quoted commercially (
              <a href="#limitations" className="underline decoration-line-strong underline-offset-2 hover:text-accent">
                why
              </a>
              ).
            </>
          ),
        },
        {
          value: (
            <>
              18.182<U>kWh</U>
            </>
          ),
          label: 'Grid electricity avoided',
          note: 'Over the measured run',
        },
        { value: '4', label: 'Nodes', note: 'ESP32-S3 on a shared 100 kHz I²C bus' },
        { value: '2', label: 'Custom PCBs', note: 'Node carrier + synchronous buck supply' },
        { value: '0.00%', label: 'Start-up overshoot', note: 'Measured on the 3.3 V rail' },
      ]}
    />
  )
}

/* ── 1. The problem ─────────────────────────────────────────── */

function Problem() {
  return (
    <Section
      id="problem"
      title="The problem"
      lede="Every kilowatt-hour you export instead of using yourself gives away three to eight times its value. The problem isn’t generation any more — it’s timing."
    >
      <Prose>
        <p>
          Australian households own more than 4.2 million rooftop solar systems, but the economics that justified them have
          flipped. Feed-in tariffs have fallen to roughly 3–10 c/kWh while retail electricity costs 28–45 c/kWh.
        </p>
      </Prose>
      <TariffGap />
      <Prose>
        <p>
          A house with solar generates most of its power around midday and uses most of its power in the evening. The gap
          between those two curves is exported to the grid for very little money, then bought back at night for a lot. Your
          dishwasher, water heater and EV charger run in the evening, hours after the solar peak.
        </p>
        <p>The obvious fix — “just run the dishwasher at lunchtime” — fails in practice:</p>
      </Prose>
      <Bullets
        className="mt-4"
        items={[
          'people are at work when the sun is out',
          'surplus changes minute to minute with cloud cover',
          'a midday timer wastes energy on an appliance that didn’t need to run',
        ]}
      />
      <Prose className="mt-4">
        <p>
          What’s actually needed is a controller that knows <strong>how much surplus exists</strong> and{' '}
          <strong>which appliances want energy</strong>, and acts on the overlap automatically.
        </p>
      </Prose>

      <SubHead className="mt-12">Who it’s for</SubHead>
      <Prose>
        <p>
          An owner-occupier or long-term renter with an existing grid-tied array (typically 5–10 kW), at least one large
          deferrable load (storage water heater, EV charger, pool pump), and <strong>no home battery</strong>. A battery
          solves this problem far better but costs $8,000–15,000 installed. This segment wants a fraction of that benefit for
          a fraction of the price.
        </p>
      </Prose>

      <ToyModel />
    </Section>
  )
}

/** Feed-in 3–10 c/kWh against retail 28–45 c/kWh, on one scale. */
function TariffGap() {
  const max = 50
  const x = (v: number) => `${(v / max) * 100}%`
  const rows = [
    { label: 'Feed-in tariff', note: 'paid to you for each kWh you export', from: 3, to: 10 },
    { label: 'Retail electricity', note: 'paid by you for each kWh you import', from: 28, to: 45 },
  ]
  return (
    <figure className="panel my-8 max-w-[68ch] p-5 sm:p-6">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="label text-micro">Price of one kilowatt-hour</span>
        <span className="font-mono text-micro uppercase text-ink-faint">c/kWh, roughly</span>
      </figcaption>
      <div
        className="mt-6"
        role="img"
        aria-label="Feed-in tariffs roughly 3 to 10 cents per kilowatt-hour; retail electricity 28 to 45 cents per kilowatt-hour"
      >
        <div className="space-y-5">
          {rows.map((r) => (
            <div key={r.label}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="text-sm text-ink">
                  {r.label} <span className="text-ink-faint">· {r.note}</span>
                </span>
                <span className="font-mono text-[13px] text-ink-soft">
                  {r.from}–{r.to} c/kWh
                </span>
              </div>
              <div className="relative mt-2 h-3 bg-bg-elevated" title={`${r.label}: ${r.from}–${r.to} c/kWh`}>
                <span className="absolute inset-y-0 rounded-[3px] bg-viz-1" style={{ left: x(r.from), width: x(r.to - r.from) }} />
              </div>
            </div>
          ))}
        </div>
        <div className="relative mt-3 h-4 font-mono text-micro text-ink-faint" aria-hidden="true">
          {[0, 10, 20, 30, 40, 50].map((v, i, all) => (
            <span
              key={v}
              className={`absolute ${i === 0 ? '' : i === all.length - 1 ? '-translate-x-full' : '-translate-x-1/2'}`}
              style={{ left: x(v) }}
            >
              {v}
            </span>
          ))}
        </div>
      </div>
    </figure>
  )
}

/** The old on-page simulator, kept as an opt-in toy and clearly separated from the measured results. */
function ToyModel() {
  const [open, setOpen] = useState(false)
  return (
    <div className="mt-12 border border-dashed border-line-strong p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div className="max-w-[60ch]">
          <p className="label text-micro text-accent">Toy model · runs in your browser</p>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-soft text-pretty">
            A made-up sunny day with four appliances, to show the timing idea. It uses a simple start rule, not the real
            controller’s need models, forecast and hysteresis, and nothing in it is a measured result. The measured numbers
            are under{' '}
            <a href="#results" className="text-ink underline decoration-line-strong underline-offset-2 hover:text-accent">
              Results
            </a>
            .
          </p>
        </div>
        <button type="button" className="btn-ghost" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? 'Close the toy model' : 'Open the toy model'}
        </button>
      </div>
      {open && (
        <div className="mt-6">
          <Suspense fallback={<p className="font-mono text-micro uppercase text-ink-faint">Loading…</p>}>
            <SolarflowSim />
          </Suspense>
        </div>
      )}
    </div>
  )
}

/* ── 2. What makes it different ─────────────────────────────── */

const DIFFERENT: { title: string; text: ReactNode }[] = [
  {
    title: 'Need-gated switching, not blind diversion',
    text: 'Every managed appliance carries a physical need model — a tank thermostat for the water heater, state of charge for the EV, accumulated laundry for the washer, accumulated dishes for the dishwasher. Energy is never spent on a load that doesn’t want it.',
  },
  {
    title: 'Forecast-assisted commitment',
    text: 'A Holt double-exponential smoother (α = 0.30, β = 0.10) projects surplus six ticks ahead before committing a load. A passing cloud no longer triggers a switching event, which extends relay life and stops appliances short-cycling.',
  },
  {
    title: 'A learned daily generation profile',
    text: '24 hourly buckets hold an exponential moving average of what this site actually generates, sanity-clamped against bad readings. The controller can tell “surplus is about to come back” from “the sun is going down” with no user configuration and no site survey.',
  },
  {
    title: 'Honest counterfactual reporting',
    text: (
      <>
        A shadow “dumb schedule” controller runs continuously in parallel, gated by exactly the same appliance demand. The
        number reported is the <em>difference</em> between them, not an absolute. No consumer product in this category
        reports an A/B counterfactual at all.
      </>
    ),
  },
  {
    title: 'Fail-safe sensing by construction',
    text: (
      <>
        Appliance sense inputs are pulled <strong>down</strong>, so a disconnected wire reads “appliance off”. The controller
        may under-commit, but it can never invent a phantom load. (This was a real bug found on the bench —{' '}
        <a href="#story-2" className="text-ink underline decoration-line-strong underline-offset-2 hover:text-accent">
          see below
        </a>
        .)
      </>
    ),
  },
  {
    title: 'Dual-path authenticated control',
    text: (
      <>
        A remote command must arrive on the MQTT path <em>and</em> be corroborated on the local I²C path with a matching
        single-use nonce, inside a 3-second window, checked against a 16-deep replay history. Someone who steals the cloud
        password still cannot switch your appliances.
      </>
    ),
  },
  {
    title: 'Graceful degradation',
    text: 'If the weather feed dies, PV estimation falls back to the local light sensor after 300 s. After five consecutive I²C faults the controller drops to a defined safe state with relays de-energised.',
  },
  {
    title: 'A standalone local display',
    text: 'Full status on a 2-inch TFT with no phone, no app account and no internet connection.',
  },
]

function Different() {
  return (
    <Section
      id="different"
      title="What makes it different"
      lede={
        <>
          The products already on the market — myenergi eddi, Catch Power Relay and similar — are{' '}
          <strong className="font-semibold text-ink">diverters</strong>, not{' '}
          <strong className="font-semibold text-ink">schedulers</strong>. They dump surplus into one resistive sink, usually a
          hot water element. None of them arbitrates between several appliances based on how badly each one currently needs
          energy, and none of them tells you how much of your saving was actually caused by the controller.
        </>
      }
    >
      <p className="label mb-5">Eight things set Solar Flow apart</p>
      <ol className="grid gap-px border border-line bg-line md:grid-cols-2">
        {DIFFERENT.map((d, i) => (
          <li key={d.title} className="group relative bg-bg p-5 sm:p-6">
            <span
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-[2px] origin-left scale-x-0 bg-accent transition-transform duration-500 group-hover:scale-x-100"
            />
            <div className="flex items-start gap-4">
              <span className="font-dot text-[2.2rem] font-bold leading-[0.8] text-accent">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="pt-0.5 font-display text-[1.05rem] font-semibold uppercase leading-tight tracking-[0.03em] text-ink">
                {d.title}
              </h3>
            </div>
            <p className="mt-4 text-[15px] leading-relaxed text-ink-soft text-pretty [&_strong]:font-semibold [&_strong]:text-ink">
              {d.text}
            </p>
          </li>
        ))}
      </ol>
    </Section>
  )
}

/* ── 3. How it's built ──────────────────────────────────────── */

const LOOP: ReactNode[] = [
  <>
    <strong>Reads generation</strong> from MCU3. In ADC mode that’s a light-dependent resistor through an 8-sample moving
    average and a bench calibration curve. In weather mode it’s a flat-plate model driven by live Open-Meteo irradiance. If
    the weather data is more than 300 s old it falls back to ADC automatically and flags which source is live in a status
    bit.
  </>,
  <>
    <strong>Reads demand</strong> from MCU1’s demand bitmap.
  </>,
  <>
    <strong>Computes surplus</strong> = PV − base load − already-committed load.
  </>,
  <>
    <strong>Forecasts</strong> six ticks ahead with the Holt smoother.
  </>,
  <>
    <strong>Arbitrates</strong> — picks the needy appliances whose rated draw fits inside the <em>forecast</em> surplus, with
    hysteresis so a load isn’t dropped and re-added on noise.
  </>,
  <>
    <strong>Actuates and accounts</strong> — updates relays, integrates energy, and steps the shadow dumb controller over
    identical inputs for the counterfactual.
  </>,
  <>
    <strong>Publishes and displays</strong> — MQTTS telemetry to EMQX, 20-byte packed payload to the TFT.
  </>,
]

const HARDWARE = [F.mcu2, F.psu, F.mcu1, F.mcu3, F.mcu4, F.relay]

function Built() {
  return (
    <Section
      id="built"
      title="How it’s built"
      status={{ kind: 'built', label: 'Built and running' }}
      lede="Four ESP32-S3-WROOM-2 nodes share a 100 kHz I²C bus (SDA = GPIO8, SCL = GPIO9) with a single master, plus a TLS-secured cloud link."
    >
      <DataTable
        caption="The four nodes"
        columns={['Node', 'Role', 'I²C', 'Built by']}
        mono={[2]}
        widths={['22%', undefined, '11%', '17%']}
        minWidth={720}
        rows={[
          [
            <NodeName id="MCU1" name="House Simulator" />,
            'Occupancy state machine (ASLEEP / MORNING / AWAY / EVENING), six correlated base loads, four appliance need models',
            'slave',
            'Malloy Huang',
          ],
          [
            <NodeName id="MCU2" name="Control Board" />,
            'The decision engine, bus master, relay driver, MQTTS client',
            'master',
            <span className="text-ink">Munjal Nayak</span>,
          ],
          [
            <NodeName id="MCU3" name="Inverter Simulator" />,
            'Dual-source PV estimation (LDR/ADC or live Open-Meteo irradiance)',
            '0x10',
            'Shared',
          ],
          [<NodeName id="MCU4" name="Display Node" />, '176×220 ILI9225 SPI TFT, 1 Hz refresh', '0x20', 'Malloy Huang'],
        ]}
      />

      <Figure src={F.block} className="mt-10" />

      <Prose className="mt-10">
        <p>
          All four run from a <strong>custom 12 V → 3.3 V synchronous buck board</strong> (MP8759GD-Z, 48×48 mm, two-layer,
          JLCPCB), so the finished prototype doesn’t depend on USB bricks or dev boards. A single universal ESP32-S3 carrier
          PCB was designed in KiCad and reused for all four node roles, populated differently for each.
        </p>
      </Prose>

      <SubHead className="mt-14">The control loop</SubHead>
      <ControlLoop />

      <SubHead className="mt-14">The hardware</SubHead>
      <ScrollX label="Hardware photos">
        <div className="flex gap-4 pb-1 sm:block sm:columns-2 sm:gap-5 lg:columns-3">
          {HARDWARE.map((src) => (
            <Thumb
              key={src}
              src={src}
              ratio="auto"
              sizes="(min-width: 1280px) 300px, (min-width: 1024px) 28vw, (min-width: 640px) 45vw, 72vw"
              className="w-[72vw] max-w-[320px] shrink-0 sm:mb-6 sm:w-auto sm:max-w-none"
            />
          ))}
        </div>
      </ScrollX>
    </Section>
  )
}

function NodeName({ id, name }: { id: string; name: string }) {
  return (
    <span className="flex flex-col">
      <span className="font-mono text-[13px] text-accent">{id}</span>
      <span className="text-ink">{name}</span>
    </span>
  )
}

/** The seven steps, drawn as a loop: the bracket on the left returns from step 7 to step 1. */
function ControlLoop() {
  return (
    <div className="max-w-[72ch]">
      <p className="mb-6 text-[1.0625rem] leading-relaxed text-ink-soft">Every 500 ms, the control board:</p>
      <div className="relative pl-10 sm:pl-12">
        {/* loop-back path from step 7 to step 1 */}
        <div aria-hidden="true" className="absolute bottom-[23px] left-1 top-[29px] w-7 sm:w-9">
          <span className="absolute inset-x-0 top-0 h-px bg-accent/60" />
          <span className="absolute inset-x-0 bottom-0 h-px bg-accent/60" />
          <span className="flow-down absolute inset-y-0 left-0 w-[2px] opacity-80 [animation-direction:reverse]" />
          <span className="absolute -right-[7px] -top-[5px] h-0 w-0 border-y-[5.5px] border-l-[8px] border-y-transparent border-l-accent" />
          <span className="absolute left-px top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-90 whitespace-nowrap bg-bg px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-accent">
            every 500 ms
          </span>
        </div>
        <ol className="space-y-px border border-line bg-line">
          {LOOP.map((step, i) => (
            <li key={i} className="flex gap-4 bg-bg px-4 py-3.5 sm:px-5">
              <span className="mt-[3px] flex h-6 w-6 shrink-0 items-center justify-center border border-accent/60 font-mono text-[11px] text-accent">
                {i + 1}
              </span>
              <p className="text-[15px] leading-relaxed text-ink-soft text-pretty [&_strong]:font-semibold [&_strong]:text-ink">{step}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}

/* ── 4. Results ─────────────────────────────────────────────── */

function Results() {
  return (
    <Section
      id="results"
      title="Results"
      status={{ kind: 'built', label: 'Measured' }}
      lede="Measured over 1.10 emulated days, with both houses metered simultaneously over identical demand inputs, buy tariff 30 c/kWh and feed-in 5 c/kWh."
    >
      <DataTable
        caption="Solar Flow against no smart control"
        columns={['Measure', 'Solar Flow', 'No smart control']}
        minWidth={330}
        widths={['42%', '29%']}
        rows={[
          ['Self-consumption', <Strong>55%</Strong>, <Strong>14%</Strong>],
          ['Net cost over the run', '−$612', '$286'],
          ['Grid electricity avoided', '18.182 kWh', '—'],
          ['Projected annual saving', <Strong>$898/yr</Strong>, '—'],
          ['Appliance cycles delivered', '10 across four loads', '—'],
        ]}
      />

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:items-start">
        <div className="space-y-6">
          <Prose>
            <p>
              The comparison is fair because the baseline is demand-gated too: the no-control house still runs its appliances
              when they need energy, it just doesn’t choose <em>when</em>. A baseline that ignored appliance need would have
              inflated the result.
            </p>
          </Prose>
          <Callout label="About the $898/yr">
            <p>
              The emulated household is larger than the 5–10 kW array the product targets, so the $898/yr figure needs
              normalising before it’s quoted commercially.
            </p>
          </Callout>
        </div>
        <SelfConsumption />
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-[1.84fr_1fr] md:items-start">
        <Figure src={F.dashboard} sizes="(min-width: 1024px) 560px, 100vw" />
        <Figure src={F.display} sizes="(min-width: 1024px) 300px, (min-width: 768px) 35vw, 100vw" />
      </div>

      <SubHead className="mt-16">Power supply characterisation</SubHead>
      <DataTable
        caption="Power supply characterisation"
        columns={['Parameter', 'Measured']}
        minWidth={330}
        widths={['50%']}
        rows={[
          ['Start-up ramp to regulation', '~1.8 ms, monotonic'],
          ['Start-up overshoot', <Strong>0.00%</Strong>],
          ['Switch-node ring frequency', '~10 MHz, decaying in ~2 µs'],
          ['Switching repetition rate at no load', '~46 kHz (pulse-skipping)'],
          [
            'Rail voltage at no load',
            <>
              3.45 V (designed 3.307 V) —{' '}
              <a href="#story-1" className="text-ink underline decoration-line-strong underline-offset-2 hover:text-accent">
                why
              </a>
            </>,
          ],
        ]}
      />
      <div className="mt-8 grid gap-6 md:grid-cols-[2.13fr_1.68fr] md:items-start">
        <Figure src={F.softstart} sizes="(min-width: 1024px) 480px, (min-width: 768px) 55vw, 100vw" />
        <Figure src={F.ringing} sizes="(min-width: 1024px) 400px, (min-width: 768px) 45vw, 100vw" />
      </div>
    </Section>
  )
}

function Strong({ children }: { children: ReactNode }) {
  return <strong className="font-semibold text-ink">{children}</strong>
}

/** 55% against 14%, on a 0–100% scale. The table above holds the same numbers. */
function SelfConsumption() {
  const rows = [
    { label: 'Solar Flow', v: 55, tone: 'bg-viz-1' },
    { label: 'No smart control', v: 14, tone: 'bg-ink-faint/60' },
  ]
  return (
    <figure className="panel p-5 sm:p-6">
      <figcaption className="label text-micro">Self-consumption · same demand, same tariff</figcaption>
      <div className="mt-6 space-y-5" role="img" aria-label="Self-consumption: Solar Flow 55 percent, no smart control 14 percent">
        {rows.map((r) => (
          <div key={r.label} title={`${r.label}: ${r.v}%`}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm text-ink">{r.label}</span>
              <span className="font-dot text-[1.7rem] font-bold leading-none text-ink">{r.v}%</span>
            </div>
            <div className="mt-2 h-5 bg-bg-elevated">
              <div className={`h-full rounded-r-[4px] ${r.tone}`} style={{ width: `${r.v}%` }} />
            </div>
          </div>
        ))}
        <div className="flex justify-between font-mono text-micro text-ink-faint" aria-hidden="true">
          <span>0</span>
          <span>50%</span>
          <span>100%</span>
        </div>
      </div>
    </figure>
  )
}

/* ── 5. Engineering stories ─────────────────────────────────── */

function Stories() {
  return (
    <Section
      id="stories"
      title="Engineering stories"
      status={{ kind: 'note', label: 'From the bench' }}
      lede="Three things from this project are more interesting than the feature list — and one question from the design review."
    >
      <div className="space-y-16 md:space-y-20">
        <Story
          n={1}
          title="A hypothesis falsified by arithmetic"
          hook="The rail read 3.45 V against a 3.3 V target. The obvious answer was wrong."
        >
          <Prose>
            <p>
              The 3.3 V rail measured 3.45 V — about 4.3% high. The obvious explanation was feedback divider tolerance, and
              that’s what the report said at first.
            </p>
            <p>Then I did the arithmetic. The divider is R5 = 43 kΩ, R6 = 9.53 kΩ with a 0.6 V reference:</p>
          </Prose>
          <p className="my-6 max-w-[68ch] overflow-x-auto whitespace-nowrap border border-line bg-bg-subtle px-5 py-4 font-mono text-[15px] text-ink">
            V<sub>OUT</sub> = 0.6 × (1 + 43000/9530) = <span className="text-accent">3.307 V</span>
          </p>
          <Prose>
            <p>
              That’s 0.2% from the 3.3 V target, and 9.53 kΩ is an E96 1% value — the right parts were specified. To reach
              3.45 V the divider ratio would need to be 5.3% off; propagating 1% tolerances bounds the output at 3.254–3.362
              V. <strong>3.45 V is outside that interval, so tolerance cannot explain it.</strong>
            </p>
          </Prose>
          <ToleranceLine />
          <Prose>
            <p>
              The scope then confirmed what was actually happening. At no load the switch node pulses in isolated bursts at
              roughly 46 kHz, an order of magnitude below the converter’s nominal switching frequency — the signature of
              pulse-skipping. In that mode the converter delivers a fixed minimum quantum of energy per burst; with no load
              that energy has nowhere to go but the output capacitor, so the average sits above the regulation point.
            </p>
          </Prose>
          <Figure src={F.skipping} className="my-8" />
          <Callout label="What it changed">
            <p>
              The board was fine. The <em>requirement</em> was the defect: a rail tolerance specified without a load condition
              isn’t testable. Falsifying the hypothesis prevented a rework that would have fixed nothing.
            </p>
          </Callout>
        </Story>

        <Story
          n={2}
          title="A silent fail-dangerous failure mode"
          hook="A disconnected wire was telling the system an appliance was running."
        >
          <div className="space-y-8">
            <Prose>
              <p>
                Appliance sense inputs were originally configured with pull-ups. A disconnected sense wire therefore read
                “appliance running” — the system fabricated a phantom load, which suppressed computed surplus and stopped the
                controller switching real loads. There was no error, no fault flag, just quietly degraded behaviour.
              </p>
              <p>
                Changing to pull-downs inverts the failure into a safe direction. The general principle, which carries
                straight across from safety-critical rail signalling:{' '}
                <strong>choose the pull direction so that the disconnected state is the safe state.</strong>
              </p>
            </Prose>
            <PullCompare />
          </div>
        </Story>

        <Story
          n={3}
          title="Diagnostic-first bring-up"
          hook="MCU3 was invisible on the bus and the relay ribbon was fully reversed. Both were found in minutes."
        >
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] lg:items-start">
            <Prose>
              <p>
                During bring-up MCU3 didn’t appear in the I²C scan at all, and the relay ribbon turned out to be fully
                reversed. Both were found in minutes rather than by bisection, because the bring-up firmware printed named{' '}
                <Code>esp_err_t</Code> strings on every call, kept per-second callback activity counters, and ran a
                relay-chain self-test. Instrumentation written before it was needed.
              </p>
            </Prose>
            <div className="panel p-5 sm:p-6">
              <p className="label text-micro">In the bring-up firmware from day one</p>
              <ul className="mt-4 space-y-3">
                {[
                  <>
                    Named <Code>esp_err_t</Code> strings printed on every call
                  </>,
                  'Per-second callback activity counters',
                  'A relay-chain self-test',
                ].map((t, i) => (
                  <li key={i} className="flex gap-3 text-[15px] leading-snug text-ink">
                    <span className="mt-[3px] flex h-5 w-5 shrink-0 items-center justify-center border border-signal/50 font-mono text-[10px] text-signal">
                      {i + 1}
                    </span>
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Story>

        <Story n={4} title="Why hysteresis and not PID" hook="Asked at the design review, and worth answering plainly.">
          <Prose>
            <p>
              An appliance is either on or off. There’s no continuously variable thing to manipulate, so integral action would
              just wind up against a saturating binary output. Hysteresis with forecast confirmation is the textbook-correct
              control structure for a bang-bang plant.
            </p>
          </Prose>
        </Story>
      </div>
    </Section>
  )
}

function Story({ n, title, hook, children }: { n: number; title: string; hook: string; children: ReactNode }) {
  const id = `story-${n}`
  return (
    <article id={id} aria-labelledby={`${id}-title`} className="scroll-mt-28">
      <header className="mb-8 grid gap-x-6 gap-y-3 sm:grid-cols-[auto_minmax(0,1fr)]">
        <span className="font-dot text-[3.2rem] font-bold leading-[0.8] text-accent sm:text-[4rem]" aria-hidden="true">
          {String(n).padStart(2, '0')}
        </span>
        <div>
          <p className="font-mono text-micro uppercase text-ink-faint">Story {n} of 4</p>
          <h3 id={`${id}-title`} className="mt-1.5 font-display text-[clamp(1.35rem,2.4vw,1.8rem)] font-semibold uppercase leading-tight text-ink">
            {title}
          </h3>
          <p className="mt-4 max-w-[56ch] border-l-2 border-accent pl-4 text-lg leading-relaxed text-ink text-pretty">{hook}</p>
        </div>
      </header>
      {children}
    </article>
  )
}

/** 3.254–3.362 V tolerance bound, the 3.3 V target, the designed 3.307 V and the measured 3.45 V on one scale. */
function ToleranceLine() {
  const lo = 3.2
  const hi = 3.5
  const x = (v: number) => `${((v - lo) / (hi - lo)) * 100}%`
  const ticks = ['3.20', '3.25', '3.30', '3.35', '3.40', '3.45', '3.50']
  return (
    <figure className="panel my-8 max-w-[68ch] p-5 sm:p-6">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="label text-micro">Where the measured rail sits</span>
        <span className="font-mono text-micro uppercase text-ink-faint">Volts · no load</span>
      </figcaption>
      <div
        role="img"
        aria-label="Scale from 3.20 to 3.50 volts. Target 3.3 V. Designed 3.307 V. Worst case with 1% resistors: 3.254 to 3.362 V. Measured 3.45 V, outside that band."
      >
        <div className="relative mt-10 h-14" aria-hidden="true">
          {/* 1% tolerance bound */}
          <div
            className="absolute inset-y-0 bg-ink-faint/15"
            style={{ left: x(3.254), width: `calc(${x(3.362)} - ${x(3.254)})` }}
            title="1% tolerance bound: 3.254–3.362 V"
          />
          {/* target */}
          <div className="absolute -top-3 bottom-0 border-l-[1.5px] border-dashed border-ink-soft" style={{ left: x(3.3) }} title="Target: 3.3 V" />
          {/* designed */}
          <div className="absolute bottom-0 top-3 w-[2px] -translate-x-1/2 bg-ink" style={{ left: x(3.307) }} title="Designed: 3.307 V" />
          {/* measured */}
          <div className="absolute -top-3 bottom-0 w-[2px] -translate-x-1/2 bg-viz-1" style={{ left: x(3.45) }} />
          <span
            className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rotate-45 border-2 border-bg-card bg-viz-1"
            style={{ left: x(3.45) }}
            title="Measured: 3.45 V"
          />
          <span
            className="absolute -top-9 -translate-x-1/2 whitespace-nowrap font-mono text-micro uppercase text-ink"
            style={{ left: x(3.45) }}
          >
            Measured 3.45 V
          </span>
          <div className="absolute inset-x-0 bottom-0 h-px bg-line-strong" />
        </div>
        <div className="relative mt-2 h-4 font-mono text-micro text-ink-faint" aria-hidden="true">
          {ticks.map((t, i) => (
            <span
              key={t}
              className={`absolute ${i === 0 ? '' : i === ticks.length - 1 ? '-translate-x-full' : '-translate-x-1/2'} ${
                i % 2 ? 'hidden sm:inline' : ''
              }`}
              style={{ left: x(Number(t)) }}
            >
              {t}
            </span>
          ))}
        </div>
        <ul className="mt-5 grid gap-x-6 gap-y-2 font-mono text-micro uppercase text-ink-soft sm:grid-cols-2" aria-hidden="true">
          <li className="flex items-center gap-2.5">
            <span className="h-3 w-4 bg-ink-faint/25" /> 1% tolerance bound · 3.254–3.362 V
          </li>
          <li className="flex items-center gap-2.5">
            <span className="h-3 w-0 border-l-[1.5px] border-dashed border-ink-soft" /> <span className="ml-3.5">Target · 3.3 V</span>
          </li>
          <li className="flex items-center gap-2.5">
            <span className="ml-[7px] h-3 w-[2px] bg-ink" /> <span className="ml-[7px]">Designed · 3.307 V</span>
          </li>
          <li className="flex items-center gap-2.5">
            <span className="ml-0.5 h-2.5 w-2.5 rotate-45 bg-viz-1" /> <span className="ml-0.5">Measured · 3.45 V</span>
          </li>
        </ul>
      </div>
    </figure>
  )
}

/** Pull-up against pull-down: what a disconnected sense wire reads in each case. */
function PullCompare() {
  const cases = [
    {
      key: 'up',
      when: 'Before · pull-up',
      chip: { text: 'Fails dangerous', tone: 'border-danger/60 text-danger' },
      reads: '“appliance running”',
      result: 'A phantom load: computed surplus drops and real loads stop being switched. No error, no fault flag.',
    },
    {
      key: 'down',
      when: 'After · pull-down',
      chip: { text: 'Fails safe', tone: 'border-signal/50 text-signal' },
      reads: '“appliance off”',
      result: 'The controller may under-commit, but it can never invent a phantom load.',
    },
  ] as const
  return (
    <div className="grid gap-px border border-line bg-line sm:grid-cols-2">
      {cases.map((c) => (
        <div key={c.key} className="flex flex-col bg-bg p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-micro uppercase text-ink-soft">{c.when}</p>
            <span className={`border px-2 py-0.5 font-mono text-[10px] uppercase ${c.chip.tone}`}>{c.chip.text}</span>
          </div>
          <PullSketch up={c.key === 'up'} />
          <p className="text-[15px] leading-snug text-ink-soft">
            Disconnected wire reads <span className="text-ink">{c.reads}</span>.
          </p>
          <p className="mt-2 text-sm leading-snug text-ink-faint">{c.result}</p>
        </div>
      ))}
    </div>
  )
}

/** A sense input with its pull resistor and a broken sense wire. */
function PullSketch({ up }: { up: boolean }) {
  // resistor zig-zag between y0 and y1 at x = 120
  const zig = (y0: number, y1: number) => {
    const n = 6
    const h = (y1 - y0) / n
    let d = `M120 ${y0}`
    for (let i = 0; i < n; i++) d += ` L${i % 2 ? 114 : 126} ${(y0 + h * (i + 0.5)).toFixed(1)}`
    return `${d} L120 ${y1}`
  }
  return (
    <svg viewBox="0 0 240 124" className="my-5 h-auto w-full max-w-[320px] text-ink-soft" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        {/* sense wire, broken */}
        <path d="M18 62 H58" />
        <path d="M52 55 L60 69 M60 55 L52 69" className="text-danger" stroke="currentColor" />
        <path d="M70 62 H120" />
        {/* to the GPIO */}
        <path d="M120 62 H184" />
        <rect x="184" y="50" width="48" height="24" rx="1" />
        {up ? (
          <>
            <path d="M120 62 V50" />
            <path d={zig(50, 22)} />
            <path d="M120 22 V12 M106 12 H134" />
          </>
        ) : (
          <>
            <path d="M120 62 V74" />
            <path d={zig(74, 102)} />
            <path d="M120 102 V110 M108 110 H132 M112 115 H128 M116 120 H124" />
          </>
        )}
      </g>
      <circle cx="120" cy="62" r="3" fill="currentColor" />
      <g fontFamily="'Martian Mono Variable', monospace" fontSize="10" fill="currentColor">
        <text x="208" y="65" textAnchor="middle">
          GPIO
        </text>
        <text x="18" y="80">
          sense wire
        </text>
        {up ? (
          <text x="140" y="15">
            3V3
          </text>
        ) : (
          <text x="138" y="113">
            GND
          </text>
        )}
      </g>
    </svg>
  )
}

/* ── 6. Tech stack ──────────────────────────────────────────── */

const STACK: { group: string; items: string[] }[] = [
  {
    group: 'Hardware',
    items: [
      'ESP32-S3-WROOM-2-N32R16V',
      'MP8759GD-Z synchronous buck',
      'ILI9225 SPI TFT',
      'Opto-isolated relay board',
      'LDR/ADC sensing',
      'KiCad',
      'JLCPCB 2-layer fabrication',
      'SMD rework',
    ],
  },
  {
    group: 'Firmware',
    items: ['C', 'ESP-IDF', 'FreeRTOS', 'I²C (100 kHz, single master)', 'SPI', 'MQTTS over TLS', 'EMQX Serverless', 'Open-Meteo API'],
  },
  { group: 'Test', items: ['Hantek DSO2D15 oscilloscope', 'Logic analyser', 'Bench PSU', 'DMM'] },
  { group: 'Documentation', items: ['LaTeX (pdflatex)', 'Python / Pillow', 'draw.io'] },
]

function Stack() {
  return (
    <Section id="stack" title="Tech stack">
      <dl className="grid gap-px border border-line bg-line md:grid-cols-2">
        {STACK.map((s) => (
          <div key={s.group} className="bg-bg p-5 sm:p-6">
            <dt className="label mb-4 text-micro">{s.group}</dt>
            <dd>
              <Chips items={s.items} />
            </dd>
          </div>
        ))}
      </dl>
    </Section>
  )
}

/* ── 7. My contribution ─────────────────────────────────────── */

function Contribution() {
  return (
    <Section
      id="contribution"
      title="My contribution"
      status={{ kind: 'note', label: 'Two-person project' }}
      lede="This was a two-person project. To be accurate about what I did:"
    >
      <div className="grid gap-px border border-line bg-line lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="bg-bg p-5 sm:p-6">
          <p className="label mb-4 text-micro text-accent">Mine · Munjal Nayak</p>
          <Bullets
            items={[
              <>
                <strong>MCU2 control board</strong> — all decision logic: Holt forecaster, 24-bucket learned profile,
                hysteresis switching with minimum on-time, shadow counterfactual baseline, dual-path MQTT + I²C nonce
                validation, override auto-revert, staleness detection, 5-fault safe state
              </>,
              <>
                <strong>The MP8759GD-Z buck power supply board</strong> — schematic, layout, bring-up and characterisation
              </>,
              <>
                <strong>System bring-up and integration debugging</strong> across all four nodes
              </>,
              <>
                <strong>The universal ESP32-S3 carrier PCB</strong>
              </>,
            ]}
          />
        </div>
        <div className="grid gap-px bg-line">
          <div className="bg-bg p-5 sm:p-6">
            <p className="label mb-3 text-micro">Malloy Huang’s</p>
            <p className="text-[1.0625rem] leading-relaxed text-ink-soft">MCU1 house simulator, MCU4 display node.</p>
          </div>
          <div className="bg-bg p-5 sm:p-6">
            <p className="label mb-3 text-micro">Shared</p>
            <p className="text-[1.0625rem] leading-relaxed text-ink-soft">MCU3 inverter simulator.</p>
          </div>
        </div>
      </div>

      <SubHead className="mt-14">The two custom PCBs</SubHead>
      <p className="label mb-4 text-micro">Universal ESP32-S3 node carrier</p>
      <JustifiedRow srcs={[F.nodeSch, F.nodeLayout, F.node3d]} paper={[F.nodeSch]} />

      <p className="label mb-4 mt-12 text-micro">12 V → 3.3 V buck supply</p>
      <Figure src={F.psuSch} paper />
      <div className="mt-6">
        <JustifiedRow srcs={[F.psuLayout, F.psu3d]} />
      </div>
    </Section>
  )
}

/** Images side by side at one shared height (widths follow each image's shape); stacked on phones. */
function JustifiedRow({ srcs, paper = [] }: { srcs: string[]; paper?: string[] }) {
  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-5">
      {srcs.map((src) => {
        const meta = imageMeta(src)
        const aspect = meta ? meta.w / meta.h : 4 / 3
        return (
          <div key={src} className="min-w-0" style={{ flex: `${aspect} 1 0%` }}>
            <Thumb src={src} ratio="auto" paper={paper.includes(src)} sizes="(min-width: 1024px) 380px, (min-width: 640px) 45vw, 100vw" />
          </div>
        )
      })}
    </div>
  )
}

/* ── 8. Limitations ─────────────────────────────────────────── */

function Limitations() {
  return (
    <Section id="limitations" title="Limitations" lede="Worth stating, because a reader who knows the field will spot them anyway:">
      <Bullets
        items={[
          <>
            PV generation and household demand are <strong>simulated in hardware</strong>, not measured from real mains. A
            production version needs split-core CT clamps and an energy-metering front end.
          </>,
          'The managed loads are low-voltage representatives, not mains appliances.',
          'The six-tick forecast horizon is short in real time; on a real roof it should scale to minutes, which means re-tuning α and β.',
          'Nothing has been through EMC or electrical-safety testing.',
          'The emulated household is larger than the 5–10 kW array the product targets, so the $898/yr figure needs normalising before it’s quoted commercially.',
        ]}
      />
      <SubHead className="mt-12">What a production version would sit under</SubHead>
      <Prose>
        <p>
          AS/NZS 3000 (wiring), AS/NZS 4777.2 (inverter grid connection), AS/NZS 4755 DRM (the recognised Australian
          demand-response interface), AS/NZS CISPR 32 (emissions — directly relevant, the board has a switching converter),
          and ETSI EN 303 645 (consumer IoT security).
        </p>
      </Prose>
    </Section>
  )
}

/* ── 9. Demo video ──────────────────────────────────────────── */

function Demo() {
  return (
    <Section id="demo" title="Demo video">
      <div className="grid gap-8 sm:grid-cols-[minmax(0,300px)_minmax(0,1fr)] sm:items-center">
        <figure>
          <div className="relative overflow-hidden border border-line bg-black" style={{ aspectRatio: '9 / 16' }}>
            <video
              className="absolute inset-0 h-full w-full"
              controls
              playsInline
              preload="none"
              poster="/video/solarflow-poster.webp"
              aria-label="Solar Flow demo video"
            >
              <source src="/Solarflow.mp4" type="video/mp4" />
            </video>
          </div>
          <figcaption className="mt-3 font-mono text-micro uppercase text-ink-faint">Solar Flow demo · about 1 min</figcaption>
        </figure>
        <div className="space-y-4">
          <Prose>
            <p>The rig running on the bench: the four nodes, the relay bank and the local display.</p>
          </Prose>
          <a href="/Solarflow.mp4" download className="btn-ghost">
            <Download size={14} /> Download (MP4, 10.7 MB)
          </a>
        </div>
      </div>
    </Section>
  )
}

mount(<Page />)

/* ──────────────────────────────────────────────────────────────
   Site content — edit this file to update the website.
   Everything on the page (projects, skills, certificates, gallery …)
   is generated from the lists below.
   ────────────────────────────────────────────────────────────── */

export const personalInfo = {
  name: 'Munjal Nayak',
  title: 'Hardware & Embedded Systems Engineer',
  roles: [
    'Embedded Systems Engineer',
    'Hardware Designer',
    'ETCS Application Engineer',
    'IoT Developer',
    'PCB Design Expert',
  ],
  bio: 'Engineers Australia graduate member with a positive Migration Skills Assessment in Electrical Engineering (233311). Two years at Alstom designing SIL4 safety-critical railway signalling systems, plus hands-on IoT product development and embedded firmware. Currently pursuing a Master of Engineering Science at UNSW Sydney, specialising in Embedded Systems.',
  bioShort:
    'Building reliable, precise, and innovative electronic systems — from safety-critical railway signalling to smart IoT devices.',
  location: 'Sydney, NSW 2146',
  status: 'Open to Opportunities',
  email: 'munjal@outlook.in',
  phone: '+61 420 932 011',
  linkedin: 'https://linkedin.com/in/munjalnyk',
  github: 'https://github.com/Munjalnyk',
  website: 'https://www.munjal.dev',
  cvUrl: '/pdf/CV_Munjal_Nayak.pdf',
  heroimg: '/img/perfil.png',
  profileImg: '/img/hero.jpg',
  stats: [
    { value: '3+', label: 'Years experience' },
    { value: '10+', label: 'Projects' },
    { value: '2', label: 'Publications' },
  ],
  facts: [
    { k: 'Membership', v: 'Engineers Australia — Graduate' },
    { k: 'Skills assessment', v: 'Positive MSA · Electrical Engineer 233311' },
    { k: 'Study', v: 'M.Eng.Sc (Embedded Systems) · UNSW' },
    { k: 'English', v: 'IELTS overall band 7' },
  ],
}

export const capabilities = [
  {
    id: 'SAF',
    title: 'Safety-Critical Engineering',
    description:
      'SIL4-compliant systems design for railway signalling, with rigorous validation and traceability at every step.',
  },
  {
    id: 'EMB',
    title: 'Embedded Systems',
    description:
      'Bare-metal and RTOS firmware on ESP32, STM32 — from sensor integration to cloud connectivity.',
  },
  {
    id: 'HW',
    title: 'Hardware Design',
    description:
      'End-to-end PCB design from schematic capture to manufacturing, with DFM and signal integrity in mind.',
  },
  {
    id: 'IOT',
    title: 'IoT Solutions',
    description:
      'Connected devices with MQTT, HTTP, and cloud platforms — turning physical systems into smart, data-driven products.',
  },
]

export const experiences = [
  {
    type: 'work' as const,
    role: 'ETCS Application Engineer',
    company: 'Alstom',
    duration: '2023 — 2025',
    location: 'Bengaluru, India',
    description: 'SIL4 Railway Signalling · Onboard Systems · Data Configuration',
    bullets: [
      'Configured and validated onboard ETCS data for 3 European Vital Computer platforms (EVC3, EVC2 Plus, EVC2) with 100% SIL4 compliance',
      'Reduced data configuration errors across 2 major railway projects serving 50,000+ daily passengers',
      'Led EVC3 data engineering for NCRTC MRTS Delhi and EVC2/EVC2P integration for Madrid ETCS Programme',
      'Authored technical documentation and knowledge transfer sessions, reducing engineer onboarding time',
    ],
    tags: ['SIL4', 'ETCS', 'Railway', 'EVC', 'Data Eng'],
  },
  {
    type: 'work' as const,
    role: 'Data Cable Technician',
    company: 'GM Cables',
    duration: 'Dec 2025 — Jan 2026',
    location: 'Sydney, Australia',
    description: 'Cat6A · Fiber Optics · Structured Cabling · Network Infrastructure',
    bullets: [
      'Installed and certified CAT5e/CAT6/CAT6A and fiber optic cabling for enterprise clients with 100% TIA/EIA compliance',
      'Deployed structured cabling infrastructure for schools, offices, and telecom facilities across Sydney metro',
      'Managed cable pathways maintaining optimal bend radii while adhering to safety standards in active construction zones',
    ],
    tags: ['Cat6A', 'Fiber Optics', 'Cabling', 'Network'],
  },
  {
    type: 'work' as const,
    role: 'IoT Developer Intern',
    company: 'Eleics Design',
    duration: '2023',
    location: 'Gandhinagar, India',
    description: 'ESP32 · Firmware · IoT Product Development',
    bullets: [
      'Developed production-ready embedded firmware for ESP32-based IoT products using ESP-IDF, contributing to 2 commercial product releases',
      "Led firmware development for 'WiDrive' product — PCB design input, protocol implementation, and system integration testing",
      'Implemented industrial communication protocols (SPI, UART, MQTT, HTTP, USB) with <100ms latency for real-time IIoT applications',
    ],
    tags: ['ESP32', 'ESP-IDF', 'PCB Design', 'MQTT', 'IoT'],
  },
  {
    type: 'education' as const,
    role: 'Master of Engineering Science (Electrical)',
    company: 'UNSW Sydney',
    duration: '2026 — Present',
    location: 'Sydney, Australia',
    description: 'Specialisation in Embedded Systems · Expected Graduation: 2028',
    bullets: [],
    tags: ['Embedded Systems', 'Hardware Design'],
  },
  {
    type: 'education' as const,
    role: 'B.Tech in Electrical Engineering',
    company: 'PDEU',
    duration: '2019 — 2023',
    location: 'India',
    description: 'CGPA 8.71/10 · Final Project 10/10 · 2 Research Papers · Washington Accord (NBA)',
    bullets: [],
    tags: ['Power Electronics', 'Signal Processing', 'ML'],
  },
]

export const skillCategories = [
  {
    category: 'Core Hardware',
    code: 'HW',
    skills: [
      'PCB & Schematic Design',
      'Component Selection & Derating',
      'DFM / DFT',
      'SMD Soldering & Rework',
      'Oscilloscope & Mixed-Signal Debug',
      'Power Electronics',
      'Hardware Bring-up & Reverse Eng.',
    ],
  },
  {
    category: 'Embedded Systems',
    code: 'FW',
    skills: [
      'Embedded C (Bare-metal)',
      'ESP32 (ESP-IDF)',
      'STM32 Development',
      'Python Scripting',
      'UART / SPI / I2C',
      'MQTT / HTTP APIs',
      'RTOS Concepts',
    ],
  },
  {
    category: 'Systems & Networking',
    code: 'NET',
    skills: [
      'Docker & Proxmox VE',
      'Ubuntu Server & Rocky Linux',
      'Windows Server & AD',
      'Azure IAM',
      'WireGuard & OPNsense',
      'PostgreSQL & MariaDB',
      'PKI & Certificate Mgmt',
    ],
  },
  {
    category: 'Safety & Quality',
    code: 'QA',
    skills: [
      'SIL4 Safety Standards',
      'Configuration Management',
      'Git / GitHub',
      'Test Planning & Docs',
      'EMC / ESD Awareness',
      'Requirements Traceability',
    ],
  },
  {
    category: 'Product & Project',
    code: 'PM',
    skills: [
      'Requirements Elicitation',
      'Technical Specification',
      'Documentation & Review',
      'Cross-functional Coordination',
      'Project Planning & Estimation',
      'Stakeholder Communication',
    ],
  },
  {
    category: 'Communication',
    code: 'COM',
    skills: [
      'Clear Written & Verbal Comm.',
      'Structured Problem Solving',
      'Ownership Mindset',
      'Independent & Team Work',
      'IELTS Band 7 (English)',
    ],
  },
]

/* ── Certificates ──────────────────────────────────────────────
   To make a certificate clickable, fill in `href`:
     - external link:   href: 'https://www.credly.com/badges/xxxx'
     - uploaded file:   put it in assets/img/ (or assets/pdf/) and use  href: '/img/cert-ibm.jpg'
   Leave href as '' to show it without a link.                       */
export const certifications: { issuer: string; name: string; href: string }[] = [
  { issuer: 'IBM', name: 'Introduction to Cloud Computing', href: 'https://www.coursera.org/account/accomplishments/verify/P5TFJ5VGMZNZ' },
  { issuer: 'Microsoft', name: 'ML Models in Azure', href: 'https://www.coursera.org/account/accomplishments/verify/2VP3AR98M2UL' },
  { issuer: 'Red Hat', name: 'Fundamentals of RHEL', href: 'https://www.coursera.org/account/accomplishments/verify/34CQM3PWCQMC' },
  { issuer: 'MathWorks', name: 'Power Electronics Simulation', href: 'https://matlabacademy.mathworks.com/progress/share/certificate.html?id=e21ecce9-d9a7-4b68-aeb8-05d5fb55d644&' },
  { issuer: 'IBM', name: 'Git and GitHub', href: 'https://www.coursera.org/account/accomplishments/verify/FE4RTE243ZZE' },
  { issuer: 'Keysight', name: 'Essential RF Power Measurements', href: '' },
  { issuer: 'IIT Bombay', name: 'Incubation & Entrepreneurship', href: 'https://nptel.ac.in/noc/E_Certificate/NPTEL22DE08S2304054102133049' },
  { issuer: 'UC Irvine', name: 'Raspberry Pi & Python', href: 'https://www.coursera.org/account/accomplishments/verify/X54A2VMJH4KU' },
  { issuer: 'Coursera', name: 'Docker for Beginners', href: 'https://www.coursera.org/account/accomplishments/verify/5SGXHWD6ZSKN' },
  { issuer: 'IBM', name: 'Introduction to Web Development with HTML, CSS, JavaScript', href: 'https://www.coursera.org/account/accomplishments/verify/95Z75C2F3EUY' },
  { issuer: 'MathWorks', name: 'Control Design Onramp with Simulink', href: 'https://matlabacademy.mathworks.com/progress/share/certificate.html?id=5d659ff9-e483-41f8-97b5-59b59267f3af&' },
  { issuer: 'MathWorks', name: 'Stateflow Onramp', href: 'https://matlabacademy.mathworks.com/progress/share/certificate.html?id=19122f07-7880-43e5-ad55-e6b804767d4c&' },
  { issuer: 'MathWorks', name: 'Circuit Simulation Onramp', href: 'https://matlabacademy.mathworks.com/progress/share/certificate.html?id=e0a53dd3-8dd2-4167-9227-64fe17eccc3d&' },
  { issuer: 'MathWorks', name: 'Simulink Onramp', href: 'https://matlabacademy.mathworks.com/progress/share/certificate.html?id=af09b1b9-a640-4968-b233-5281a48e9306&' },
]

export const licenses = [
  'Unrestricted Car & Rider License',
  'First Aid & CPR',
  'Heavy Rigid (Learner)',
  'Forklift & Order Picker',
  'White Card',
  'Blue Card (WWCC)',
  'NDISWC',
]

/* ── Projects ──────────────────────────────────────────────────
   Add a new project by copying this template into the list below.
   Only slug, title, tagline, kind, status and summary are
   required — everything else is optional.

   {
     slug: 'my-project',                 // unique, used in the link: munjal.dev/#/projects/my-project
     title: 'My Project',
     tagline: 'One line that says what it does.',
     kind: ['IoT', 'Embedded'],          // used by the filter buttons
     year: '2026',                       // optional
     status: 'Prototype',                // e.g. Shipped · Prototype · In progress · Academic
     role: 'Solo build',
     team: 'With A. Person',             // optional: who else worked on it
     summary: 'A short paragraph about the project.',
     highlights: ['What you built', 'What it achieved'],
     specs: [{ label: 'Supply', value: '12 V' }],  // optional key numbers
     stack: ['ESP32', 'KiCad'],
     image: '/img/my-project.jpg',       // put the photo in assets/img/
     imageAlt: 'What the photo shows',
     video: { src: '/video/my-project.mp4', poster: '/video/my-project.webp' },
     page: '/projects/my-project',       // optional full write-up page (projects/my-project.html)
     link: 'https://github.com/Munjalnyk/my-project',
     docs: [{ label: 'Report (PDF)', href: '/pdf/my-report.pdf' }],
     featured: false,                    // true = large card at the top
   },

   After adding new photos, run  npm run optimize:images  once to make
   the fast-loading versions (the site still works if you forget).       */
export type Project = {
  slug: string
  title: string
  tagline: string
  kind: string[]
  year?: string
  status: string
  role?: string
  /** Who else worked on it. Shown wherever the project is, so team work never reads as solo. */
  team?: string
  summary: string
  highlights?: string[]
  /** Key numbers. `note` carries any caveat that must travel with the number. */
  specs?: { label: string; value: string; note?: string }[]
  stack?: string[]
  image?: string
  imageAlt?: string
  /** A second view of the same board (e.g. the bottom side): adds a "flip" button. */
  imageBack?: string
  /** 'contain' for diagrams and plots that must not be cropped */
  imageFit?: 'cover' | 'contain'
  video?: { src: string; poster: string }
  /** Full write-up page. Cards link straight to it. */
  page?: string
  /** Extra button on the featured card */
  cta?: { label: string; href: string }
  link?: string
  docs?: { label: string; href: string }[]
  featured?: boolean
}

export const projects: Project[] = [
  {
    slug: 'led-power-box',
    title: 'LED Power Box',
    tagline: '4S LiFePO4 BMS + Wi-Fi LED / USB-C PD power board',
    kind: ['Power electronics', 'Embedded'],
    year: '2026',
    status: 'V1 built · Rev B in design',
    role: 'Solo project',
    summary:
      'A battery box I designed from the ground up: my own 4-cell LiFePO4 battery management board, plus a power board that runs a 24 V LED strip over Wi-Fi and charges phones and laptops over USB-C.',
    specs: [
      { label: 'Battery', value: '4S LiFePO4, 20 Ah (10.0–14.6 V)' },
      { label: 'BMS current', value: '20 A continuous, 40 A bursts' },
      { label: 'LED output', value: '24 V, 2 A, 20 kHz PWM' },
      { label: 'USB-C', value: '100 W bidirectional PD; charge 14.40 V / 5 A' },
      { label: 'BMS board', value: '76.6 × 59.1 mm, 2 layers, 76 parts' },
      { label: 'Secondary OV', value: '3.85 V/cell, independent of the MCU' },
    ],
    stack: [
      'Battery management',
      'LiFePO4',
      'Power electronics',
      'USB-C PD',
      'KiCad',
      'PCB design',
      'STM32',
      'ESP32',
      'Embedded C',
      'Hardware bring-up',
    ],
    image: '/img/led-power-box/bms-v1/pcb-3d-top.png',
    imageAlt: '3D render of the green BMS PCB with two XT60 connectors, two power MOSFETs, the BQ76922 and STM32 chips',
    imageBack: '/img/led-power-box/bms-v1/pcb-3d-bottom.png',
    page: '/projects/led-power-box',
    cta: { label: 'Schematics & downloads', href: '/projects/led-power-box#downloads' },
    featured: true,
  },
  {
    slug: 'solar-flow',
    title: 'Solar Flow',
    tagline: 'A surplus-following load-shifting controller for residential rooftop solar.',
    kind: ['Energy', 'Embedded', 'IoT'],
    year: '2026',
    status: 'UNSW ELEC3117 · Complete',
    role: 'Control board, power supply, system integration',
    team: 'Two-person project with Malloy Huang, who built the house simulator and the display node',
    summary:
      'Four ESP32-S3 nodes that work out how much solar surplus exists right now, which appliances actually need energy, and switch the ones that fit — raising self-consumption from 14% to 55% in a metered side-by-side test.',
    specs: [
      { label: 'Self-consumption', value: '55% vs 14%', note: 'metered side-by-side over 1.10 emulated days' },
      { label: 'Projected saving', value: '$898/yr', note: 'at 30 c/kWh buy, 5 c/kWh feed-in' },
      { label: 'Grid electricity avoided', value: '18.182 kWh', note: 'over the measured run' },
    ],
    stack: ['ESP32-S3', 'ESP-IDF', 'FreeRTOS', 'I²C', 'MQTTS', 'KiCad', 'MP8759GD-Z buck', 'Oscilloscope'],
    image: '/img/solar-flow/fig01_system_overview.jpg',
    imageAlt:
      'Four green ESP32-S3 circuit boards wired together on a pegboard, with a blue four-channel relay module and a small colour display',
    video: { src: '/video/solarflow.mp4', poster: '/video/solarflow-poster.webp' },
    // page: '/projects/solar-flow',  (switched on when its page is added)
    featured: true,
  },
  {
    slug: 'cochlear-model',
    title: 'Digital model of the human cochlea',
    tagline:
      'A 512-filter transmission-line model of the inner ear, turned into a spectrum analyser and a speech pitch tracker.',
    kind: ['Signal processing'],
    year: '2026',
    status: 'UNSW ELEC3104 · Course project',
    role: 'Individual project',
    summary:
      'I modelled the inner ear as a chain of 512 digital filters, sharpened its tuning with spatial differentiation, added hair cells, and used it to track the pitch of speech.',
    specs: [
      { label: 'Filters', value: '512' },
      { label: 'Range', value: '7.5 kHz → 35 Hz' },
      { label: 'After sharpening', value: 'Q ≈ 11' },
      { label: 'Speech pitch', value: '203 Hz, matched by hand' },
    ],
    stack: ['MATLAB', 'Digital signal processing', 'Filter design', 'Auditory modelling', 'Speech processing', 'Pitch detection'],
    image: '/img/cochlear-model/matlab-ten-filter-bank.png',
    imageAlt:
      'Two MATLAB plots of ten magnitude responses, low-pass before and band-pass after spatial differentiation',
    imageFit: 'contain',
    // page: '/projects/cochlear-model',  (switched on when its page is added)
  },
  {
    slug: 'ai-power-systems',
    title: 'AI for Power Systems',
    tagline: 'Four small studies: forecasting, reinforcement learning and classification on grid problems.',
    kind: ['Machine learning', 'Energy'],
    year: '2026',
    status: 'UNSW ELEC9781 · Coursework',
    role: 'Individual assignments',
    summary:
      'Four assignments from ELEC9781, AI Applications in Power Systems with Renewable Energy (UNSW, Term 2 2026). Each one is a small end-to-end study, from the data or simulator to a measured result.',
    highlights: [
      'Day-ahead load forecasting (UCI electricity data, 15-minute steps, 24 h ahead): LightGBM beat persistence by 22% MAE (2.90 vs 3.72 kW). A Temporal Fusion Transformer reached 3.63 kW and gave P10–P90 bands, though they covered only 55.1% of actual values',
      'Home microgrid (6 kW PV, 6 kWh battery, time-of-use tariff): a DQN recovered 68.0% of the perfect-foresight saving over 30 days, against 65.9% for fine-grid Q-learning',
      'Transient stability (IEEE 9-bus data): an RBF-kernel SVM classified all 100 test cases correctly (97.0% in 5-fold cross-validation), and tabular Q-learning learned to steer a generator to its 180 MW target',
      'Battery arbitrage (100 MWh / 10 MW on 5-minute prices): a DQN earned a net $49,307.68 after degradation cost over a 7-day test, keeping state of charge within 20–80%',
    ],
    stack: ['Python', 'PyTorch', 'LightGBM', 'scikit-learn', 'Gymnasium', 'SciPy (HiGHS LP)', 'Streamlit'],
    image: '/img/coursework/bess-dashboard.png',
    imageAlt:
      'Dashboard of a seven-day battery arbitrage test: electricity price, battery power and state of charge over time',
  },
  {
    slug: 'ncrtc-mrts-evc3',
    title: 'NCRTC MRTS Delhi — EVC3 Onboard',
    tagline: 'Onboard ETCS data engineering for a rapid-transit fleet.',
    kind: ['Railway', 'Safety-critical'],
    year: '2023 — 2025',
    status: 'Professional',
    role: 'ETCS Application Engineer · Alstom',
    summary:
      'Led onboard EVC3 data engineering for MRTS trains in the NCRTC project — configuration data preparation, validation, and cross-functional coordination serving 50,000+ daily passengers.',
    highlights: [
      'EVC3 onboard data preparation and end-to-end validation',
      'SIL4 safety process, configuration management and traceability',
      'Cross-functional coordination with system, test and integration teams',
    ],
    stack: ['Onboard ETCS', 'Data Engineering', 'SIL4', 'EVC3'],
    image: '/img/MRTS.jpeg',
    link: 'https://ncrtc.in/details/',
  },
  {
    slug: 'iot-smart-panel',
    title: 'IoT Smart Panel — Motor Control',
    tagline: 'Cloud-connected control for a three-phase induction motor.',
    kind: ['IoT', 'Industrial', 'Embedded'],
    status: 'Personal build',
    summary:
      'ESP32-based IoT controller to manage a three-phase induction motor via VFD with cloud connectivity for data logging and predictive analysis.',
    highlights: [
      'ESP32 controller driving a three-phase squirrel-cage induction motor through a VFD',
      'Cloud connectivity for data logging and predictive analysis',
      'Remote monitoring and control of motor performance',
    ],
    stack: ['ESP32', 'VFD', 'Industrial IoT', 'MQTT', 'Cloud'],
    image: '/img/1.jpg',
  },
  {
    slug: 'industrial-efficiency',
    title: 'Industrial Efficiency Monitor',
    tagline: 'Real-time asset monitoring & predictive control — final-year project.',
    kind: ['Embedded', 'Industrial', 'Energy'],
    year: '2023',
    status: 'Academic · 10/10',
    summary:
      'Electrical Efficiency Optimization in the Industrial Sector: an embedded-systems approach to real-time asset monitoring and predictive control. Designed and implemented an embedded system for real-time monitoring of industrial assets, enabling data-driven efficiency improvements and predictive maintenance.',
    highlights: [
      'Real-time monitoring of industrial assets',
      'Data-driven efficiency improvements and predictive maintenance',
      'Final-year B.Tech project, graded 10/10',
    ],
    stack: ['Embedded systems', 'Sensors', 'Data logging', 'Predictive control'],
    image: '/img/6.jpg',
  },
  {
    slug: 'smart-irrigation',
    title: 'IoT Smart Irrigation System',
    tagline: 'Per-plant automatic watering with ESP32 and Home Assistant.',
    kind: ['IoT', 'Embedded'],
    year: '2022',
    status: 'Personal build',
    role: 'Team lead',
    summary:
      'ESP32 + Home Assistant based smart irrigation for soil moisture and temperature monitoring with automated per-plant watering.',
    highlights: [
      'Senses soil moisture at up to 16 locations and drives up to 16 water outlets',
      'Two ESP32 boards, a 16:1 multiplexer, relay-driven solenoid valves and a 24 V pump',
      'Built for about ₹3,500 in parts',
    ],
    stack: ['ESP32', 'Home Assistant', 'Sensors', 'Automation'],
    image: '/img/portfolio1.png',
    docs: [{ label: 'Project report (PDF)', href: '/pdf/UsingEsp32andHomeassistant1.pdf' }],
  },
  {
    slug: 'multilevel-inverter',
    title: '5-Level Multilevel Inverter',
    tagline: 'Five output levels from five MOSFETs, STM32-controlled.',
    kind: ['Power electronics', 'Embedded'],
    status: 'Personal build',
    summary:
      '5-level H-bridge inverter using 5 MOSFETs with STM32 control. Focused on switching strategy optimisation, efficiency, and safe low-power operation.',
    highlights: [
      'Five output levels: +24, +12, 0, −12, −24 V',
      'Five MOSFETs with an I-type power supply, controlled by an STM32',
      'Focus on switching strategy, efficiency and safe low-power operation',
    ],
    stack: ['STM32', 'Power Electronics', 'MOSFETs', 'PWM'],
    image: '/img/portfolio4.jpg',
  },
]

export const testimonials = [
  {
    name: 'Amit Gohel',
    role: 'CEO',
    company: 'eleics design',
    image: '/img/amit_gohel.jpg',
    highlight: 'Munjal is a brilliant out-of-the-box thinker and a quick problem solver.',
    quote:
      'As CEO of eleics, I had the pleasure of working with Munjal during his time as an intern at Eleics Design Private Limited, and I must say that he has exceeded my expectations. Munjal is a brilliant out-of-the-box thinker and a quick problem solver. He is a true all-rounder, who was able to contribute effectively to multiple projects during his time with us. I was particularly impressed with his ability to take the initiative and work independently when necessary. he was able to complete his assigned tasks in a timely and efficient manner, and his contributions to the team were always of high quality. Overall, I would highly recommend Munjal for any future role. His skills, work ethic, and attitude make them a valuable asset to any team or organization.',
  },
  {
    name: 'Pavan Venkata',
    role: 'Assistant Professor',
    company: 'PDEU',
    image: '/img/pavan-venkata.jpeg',
    highlight:
      'He is very enthusiastic about learning new things and always asks very important questions during lectures and laboratory sessions.',
    quote:
      'Hey.. This is Dr. Pavan Venkata and I am working as an Assistant Professor in the Electrical Engineering Department of Pandit Deendayal Energy University. Munjal Nayak is pursuing his B.Tech in our department of PDEU and I am his faculty advisor for the last four years. I have taught him Analog and Digital Electronics (Theory and Lab), Power system Protection Laboratory courses in his under graduation. I found him very obedient with lots of respect towards elders and faculties. He is very enthusiastic about learning new things and always asks very important questions during lectures and laboratory sessions. I have seen him so many times in the laboratory doing some sort of experiments during his free time. He is a good human being with a positive attitude. I wish him all the best in his all endeavours.',
  },
  {
    name: 'Meera Karamta',
    role: 'Assistant Professor',
    company: 'PDEU',
    image: '/img/meera.karamta_photo.jpg',
    highlight: 'He possesses remarkable skill to think out of the box.',
    quote:
      'When it comes to academics, Munjal is extremely dedicated. I see the urge in him to succeed in his work by challenging himself and through hard-work. He was always an active participant in classroom discussions and comes along with new ideas. He possesses remarkable skill to think out of the box. He was keen to apply the theoretical classroom learning into projects and prototypes. He performed well in all the courses taught by me which reflects his disciplined attitude towards learning. Munjal is a person of perseverance. He is one of the students who leaves a remarkable impression through his dedication. He possesses qualities that makes him thrive in challenging environment.',
  },
  {
    name: 'Dr. Manju bhashini',
    role: 'Assistant Professor',
    company: 'PDEU',
    image: '',
    highlight: 'Munjal is an exceptionally talented and dedicated engineer.',
    quote:
      'Munjal is an exceptionally talented and dedicated engineer. He has a firm root in the essential subjects and stands above in understanding and responding to questions. He also strongly desires to know about recent technology and aspires to contribute to that field. I have observed him grow into an individual who excels in all academic pursuits. It is evident he has a passion for electrical engineering, and his attention to detail is unmatched. Additionally, he is a voracious learner seeking learning opportunities in every session. I noticed from his submission works he solves problems independently and consistently delivers high-quality work. He is always looking for ways to improve and innovate. It was a pleasant experience to teach, and he has my support.',
  },
]

export const publications = [
  {
    journal: 'ELSEVIER — Engineering Applications of Artificial Intelligence',
    title:
      'An explainable artificial intelligence based approach for the prediction of key performance indicators for a 1 megawatt solar plant under local steppe climate conditions.',
    year: '2023',
  },
  {
    journal: 'ICSECT 2022 — International Conference',
    title:
      'Using machine learning techniques to predict the effect of different parameters on inverter efficiency.',
    year: '2022',
  },
]

/* ── Gallery ("Bench log") — photo + caption. Photos live in assets/img/ */
export const gallery: { src: string; caption: string }[] = [
  { src: '/img/1.jpg', caption: 'Smart panel enclosure build' },
  { src: '/img/2.jpg', caption: 'ESP32 board bring-up' },
  { src: '/img/3.jpg', caption: 'Smart panel bench testing' },
  { src: '/img/4.jpg', caption: 'Alstom graduate cohort wall' },
  { src: '/img/5.jpg', caption: 'Late-night workstation' },
  { src: '/img/6.jpg', caption: 'Final-year project presentation' },
  { src: '/img/7.jpg', caption: 'Final-year project presentation' },
  { src: '/img/8.jpg', caption: 'At the soldering bench' },
  { src: '/img/9.jpg', caption: 'Soldering a prototype board' },
  { src: '/img/10.jpg', caption: 'Award recognition' },
  { src: '/img/11.jpg', caption: 'With colleagues in the lab' },
  { src: '/img/12.jpg', caption: 'Alstom Engineering Graduates — welcome day' },
  { src: '/img/13.jpg', caption: 'Alstom YEGP welcome, 2023' },
  { src: '/img/14.jpg', caption: 'Graduate cohort' },
  { src: '/img/15.jpg', caption: 'Team photo' },
  { src: '/img/16.jpg', caption: 'Alstom YEGP recognition' },
  { src: '/img/17.jpg', caption: 'Beside a railway signal' },
  { src: '/img/18.jpg', caption: 'Signalling Experience Centre, India' },
  { src: '/img/19.jpg', caption: 'In the driving cab' },
  { src: '/img/20.jpg', caption: 'RRTS depot visit' },
  { src: '/img/21.jpg', caption: 'RRTS depot visit' },
  { src: '/img/22.jpg', caption: 'Electrical switchgear room' },
  { src: '/img/23.jpg', caption: 'Convocation day' },
  { src: '/img/24.jpg', caption: 'Control centre' },
  { src: '/img/25.jpg', caption: 'On-site visit' },
  { src: '/img/26.jpg', caption: 'Behind the controls' },
  { src: '/img/27.jpg', caption: 'UNSW Sydney' },
]

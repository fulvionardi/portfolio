// ─────────────────────────────────────────────────────────────
//  Your projects live here. Edit, add or remove entries freely.
//
//  id           – used in deep links (yoursite/#id opens this card).
//                 Optional: defaults to a slug of the title.
//  title        – shown on the card
//  summary      – one-liner shown on the collapsed card
//  skills       – tags shown on the card (also power the filter bar)
//  year         – optional
//  image        – path to an image, e.g. "assets/my-project.png"
//                 (leave "" to show a placeholder)
//  imagePosition – optional: which part of the image stays visible when
//                 it's cropped, e.g. "right", "top", "center" (default)
//  video        – optional MP4, e.g. "assets/demo.mp4". Shown instead of the
//                 image (which becomes its preview frame); plays while the
//                 card is open. Keep it short and under ~5 MB.
//  model        – optional interactive 3D preview (.glb), with an optional
//                 Outside / Circuit x-ray toggle and part labels. See the
//                 e-paper project below for an example.
//  description  – longer text shown when the card is expanded.
//                 Use an array for multiple paragraphs.
//  highlights   – optional bullet points shown when expanded
//  links        – optional buttons shown when expanded
// ─────────────────────────────────────────────────────────────

const PROJECTS = [
  {
    id: "grocery-assistant",
    title: "ShopSmart Assistant",
    summary: "An AI grocery assistant that turns a chat message into a full shopping cart.",
    skills: ["React", "TypeScript", "Python", "FastAPI", "Pydantic AI", "Turso"],
    year: "2026",
    image: "assets/shopsmart-assistant.png",
    imagePosition: "right", // keep the chatbot panel in view when the image is cropped
    video: "assets/freshmart-demo.mp4",
    description: [
      "FreshMart is a grocery store web app with a built-in AI assistant. Instead of searching the catalogue item by item, you can just ask: \"do you have any dairy?\" or \"give me a pasta recipe\". The assistant finds the products, or writes a step-by-step recipe with quantities and timing.",
      "For recipes, the app checks every ingredient against the store's live stock and shows which are available, out of stock or not carried, so you can add everything available to your cart in one click."
    ],
    highlights: [
      "Used Pydantic AI to make the LLM (Qwen 2.5 via Together.ai) return typed, validated objects instead of free text, so the backend never has to parse strings",
      "The model simplifies ingredient names into store search terms (\"fresh free-range eggs\" → \"eggs\") to improve database matches",
      "Real-time stock in a Turso database: adding to cart decrements inventory",
      "React + Vite frontend on Vercel, FastAPI backend"
    ],
    links: [
      { label: "Live demo", url: "https://shopsmart-assistant.vercel.app/" },
      { label: "Source code", url: "https://github.com/fulvionardi/shopsmart-assistant" }
    ]
  },
  {
    title: "BYOM: Build Your Own Mail Server",
    summary: "An SMTP mail server written from scratch in Java, built during my internship at Moneybird.",
    skills: ["Java", "SMTP", "DKIM", "REST API", "SQLite", "DNS"],
    year: "2022",
    image: "assets/byom-poster.jpg",
    video: "assets/byom-demo.mp4",
    description: [
      "Moneybird sends 75,000–120,000 emails a day through third-party providers like Amazon SES and Mailgun. As one of a team of three interns, I helped build a proof-of-concept replacement: a custom SMTP client and server, written from scratch in Java, that Moneybird could host itself.",
      "An email is sent to the server as JSON through a REST API (Jersey). The server signs it with DKIM so it can be sent on behalf of a customer's own domain, finds the recipient's mail server through a DNS lookup, and delivers it over SMTP. Bounced emails are received and parsed, and the delivery status is reported back through the API."
    ],
    highlights: [
      "My focus: DKIM signing and domain delegation. Adding a domain generates an RSA key pair and selector, stored in SQLite with prepared statements",
      "Built parts of the sending client: MX and A record lookups with dnsjava, and a state machine that walks the SMTP handshake (HELO → MAIL FROM → RCPT TO → DATA → QUIT)",
      "Emails are sent concurrently, each on its own thread, so one slow server doesn't hold up the queue",
      "Demoed end to end: Postman request → signed email in a real Gmail inbox, plus bounce detection for invalid addresses"
    ],
    links: []
  },
  {
    id: "epaper-driver",
    title: "NFC E-Paper Display",
    summary: "A card-thin colour e-paper display, powered and updated over NFC.",
    skills: ["KiCad", "PCB Design", "Flex PCB", "Embedded", "NFC", "three.js"],
    year: "", // TODO: add the year
    image: "",
    // Interactive 3D preview with an Outside / Circuit toggle (see viewer3d.js)
    model: {
      src: "assets/epaper-device.glb",
      xray: {
        show: "Internals", // group revealed in Circuit view
        fade: { PVC: 0.84, PVCMark: 0.84, Coverlay: 0.84, DisplayGlass: 0.92, ScreenMaterial: 0.92 },
        noDepthWrite: ["FlexPCB"]
      },
      // Part labels shown in Circuit view (positions in metres, model space)
      labels: [
        { text: "Panel ribbon · 32 pins, 0.8 mm pitch, folded under the panel", p: [0, -0.03682, 0.00012] },
        { text: "ATtiny1616 · pins 9–14: BUSY, RES#, DC, CS#, SCK, MOSI", p: [-0.0325, -0.00852, 0.00093] },
        { text: "Booster · L1 47 µH, Q1, R2 2.2 Ω (pins 2, 3)", p: [-0.0326, -0.02732, 0.00088] },
        { text: "C15–C18, C21, C2, R9, R1 · pins 1–8, 15, 16", p: [-0.0312, -0.01892, 0.00088] },
        { text: "Pump caps C11–C14 · pins 25–32", p: [0.0312, -0.02052, 0.00088] },
        { text: "C3–C5, C8–C10, C22 · pins 17–24", p: [0.0312, -0.00772, 0.00088] },
        { text: "D1–D3 + C6 · VGH / VGL pump", p: [0.0337, -0.01092, 0.00078] },
        { text: "ST25DV NFC chip · energy harvest + data", p: [0.024, 0.04632, 0.00063] },
        { text: "LDO + 4 × 22 µF buffer", p: [0.0307, 0.04632, 0.00088] },
        { text: "NFC coil · copper trace on the flex, 5 turns", p: [0.027, 0.013, 0.00008] },
        { text: "Back contacts · GND · VCC · RX · TX · UPDI · GPIO", p: [0, 0.04632, 0] },
        { text: "Flex PCB · 2 layers, 0.1 mm", p: [-0.0338, 0.039, 0.00008] }
      ]
    },
    description: [
      "A colour e-paper display the size of a card and under 1 mm thick: a 3.7\" GoodDisplay Spectra 6 panel (480 × 720) laminated onto a 2-layer, 0.1 mm flex PCB. An NFC chip harvests energy and receives image data from a phone, so the display can be updated without a battery or cable.",
      "Switch to Circuit view to see the board inside: the panel's 32-pin ribbon folded under the display, the GoodDisplay reference drive circuit, an ATtiny1616 microcontroller and the NFC coil etched as a copper trace on the flex."
    ],
    highlights: [
      "Designed in KiCad: schematic, flex PCB layout and BOM for hand assembly",
      "Battery-free: ST25DV NFC energy harvesting with an LDO and buffer capacitors",
      "Whole device 72 × 99.6 × 0.95 mm",
      "Interactive 3D model built for the web with three.js"
    ],
    links: []
  },
  {
    id: "blue-and-go",
    title: "Blue&Go Button",
    // TODO: check the summary, description and highlights; they're based only on the 3D model
    summary: "A wireless, rechargeable light-up button with sound, built around an ESP32.",
    skills: ["ESP32", "Embedded", "Electronics", "3D Printing", "three.js"],
    year: "", // TODO: add the year
    image: "",
    model: {
      src: "assets/bluego-button.glb",
      pose: "flat", // sits on the desk instead of leaning back
      camera: [0.17, 0.16, 0.25],
      xray: {
        // parts (node names in the .glb) that fade out in Circuit view
        fadeParts: { Dome: 0.92, Body: 0.94, Diffuser: 0.9, Case: 0.86, BottomPlate: 0.8 }
      },
      labels: [
        { text: "Arcade switch · under the dome", p: [0.0087, 0.068, 0] },
        { text: "Custom PCB · my own board design", p: [0.02, 0.059, 0.012] },
        { text: "ESP32 · Wi-Fi + Bluetooth", p: [0, 0.0469, -0.03] },
        { text: "Boost converter", p: [-0.022, 0.0514, -0.002] },
        { text: "Speaker", p: [-0.045, 0.036, 0] },
        { text: "Audio amplifier", p: [-0.02, 0.0236, 0.0058] },
        { text: "LiPo battery", p: [0.03, 0.0139, -0.02] },
        { text: "Wireless charging coil", p: [-0.02, 0.0026, -0.03] },
        { text: "USB-C charger", p: [0.021, 0.0124, 0.038] },
        { text: "Charge LED", p: [0.0077, 0.0137, 0.049] },
        { text: "Power switch", p: [0, 0.009, 0.034] }
      ]
    },
    description: [
      "Blue&Go is a palm-sized smart button: a big translucent dome on top, with an ESP32, a speaker and its amplifier, and a rechargeable battery packed inside a 3D-printed case.",
      "Switch to Circuit view to see how it all fits: the arcade switch under the dome, the electronics stacked around it, and the charging hardware at the bottom. It charges over USB-C or wirelessly through the coil in the base."
    ],
    highlights: [
      "ESP32 with Wi-Fi and Bluetooth",
      "Speaker with its own amplifier, and a boost converter for the battery",
      "Charges over USB-C or wirelessly, with a charge LED",
      "Case designed for 3D printing, 110 mm across",
      "Interactive 3D model built for the web with three.js"
    ],
    links: []
  },
  {
    id: "indoor-localization",
    title: "Smartphone Indoor Localization",
    summary: "An Android app that tracks where you are inside a building using only Wi-Fi signals and the phone's motion sensors.",
    skills: ["Android", "Java", "Particle Filter", "Bayesian Inference", "Signal Processing", "Machine Learning"],
    year: "2024", // TODO: check the year
    image: "",
    description: [
      "Built with a teammate for the Smartphone Sensing course at TU Delft: three Android apps of increasing complexity, all running on the phone itself (a Samsung Galaxy S10). No GPS, no extra hardware: just the Wi-Fi signal strengths the phone can already see, and its accelerometer, gyroscope and magnetometer.",
      "The first app recognises what you're doing (walking, standing or doing squats) from accelerometer data, and makes a first guess at which room you're in. The second locates you among 14 areas of a floor with a Bayesian filter over Wi-Fi signal strengths. The final app tracks you continuously on a map of the floor with a particle filter: many guesses of your position that move as you walk, die when they pass through walls, and converge on your real position."
    ],
    highlights: [
      "Activity recognition at ~99% accuracy: Fourier transform of accelerometer data (JTransforms) and a kNN classifier",
      "Bayesian Wi-Fi localization across 14 areas at ~93% accuracy, using kernel density estimates of signal strength per access point. Still 90% accurate two weeks after the training data was collected",
      "Particle filter motion model from step counting and phone orientation, with noise on stride length and heading",
      "My part of the final app: mapping floor-plan coordinates to the screen, the live map view, weighted resampling, and detecting particles in impossible positions, such as outside the floor or through a wall (cell checks with JTS Topology Suite)",
      "Weighted resampling lets the filter recover when the particles get stuck in the wrong part of the floor"
    ],
    links: []
  },
  {
    title: "Project Four",
    summary: "A full-stack web app placeholder.",
    skills: ["TypeScript", "Node.js", "PostgreSQL"],
    year: "2024",
    image: "",
    description: [
      "Placeholder description for a full-stack project."
    ],
    highlights: ["Placeholder highlight", "Another placeholder highlight"],
    links: [{ label: "Live demo", url: "#" }]
  },
  {
    title: "Project Five",
    summary: "A design or UI/UX project placeholder.",
    skills: ["Figma", "UI Design", "CSS"],
    year: "2024",
    image: "",
    description: [
      "Placeholder description for a design project."
    ],
    highlights: [],
    links: [{ label: "Case study", url: "#" }]
  },
  {
    title: "Project Six",
    summary: "A data or automation project placeholder.",
    skills: ["Python", "SQL", "Automation"],
    year: "2023",
    image: "",
    description: [
      "Placeholder description for a data or scripting project."
    ],
    highlights: ["Placeholder highlight"],
    links: [{ label: "Source code", url: "#" }]
  }
];

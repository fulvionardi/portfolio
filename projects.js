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
//                 (leave "" for no image: the text takes the full width)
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
//  built        – how it was made: "hand" (by hand), "partial" (AI-assisted)
//                 or "ai" (built with AI). Shown as a badge on the card.
//  story        – optional "How it came together" timeline shown under the
//                 details: steps with when, title, text and images
//                 (style: "cutout" for transparent photos, "diagram" for
//                 renders on white). See Blue&Go below.
// ─────────────────────────────────────────────────────────────

const PROJECTS = [
  {
    id: "grocery-assistant",
    title: "ShopSmart Assistant",
    built: "ai",
    summary: "An AI grocery assistant that turns a chat message into a full shopping cart.",
    skills: ["React", "TypeScript", "Python", "FastAPI", "Pydantic AI", "Turso"],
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
    built: "hand",
    summary: "An SMTP mail server written from scratch in Java, built during my internship at Moneybird.",
    skills: ["Java", "SMTP", "DKIM", "REST API", "SQLite", "DNS"],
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
    built: "partial",
    summary: "A card-thin colour e-paper display, powered and updated over NFC.",
    skills: ["KiCad", "PCB Design", "Embedded", "Hardware", "NFC"],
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
    story: [
      {
        when: "Prototypes",
        title: "From PCB layout to custom board",
        sequence: true,
        images: [
          { src: "assets/ep-layout.webp", style: "diagram", ratio: 1.11, label: "1. PCB layout", caption: "The driver board, laid out in KiCad." },
          { src: "assets/ep-breadboard.webp", ratio: 1.371, label: "2. Breadboard", caption: "Testing the drive circuit with an ESP32." },
          { src: "assets/ep-board.webp", style: "cutout", ratio: 0.918, label: "3. Assembled board", caption: "The finished driver board." },
          { ratio: 0.918, label: "4. NFC flex version", caption: "The card-thin display in the 3D model above.", pending: "In progress" }
        ]
      }
    ],
    links: []
  },
  {
    id: "blue-and-go",
    title: "Blue&Go Button",
    built: "hand",
    summary: "Like Kahoot, but with big physical buttons: teams race to press first, and the teacher runs the quiz from a web page.",
    skills: ["ESP32", "C++", "Embedded", "Hardware", "Electronics", "3D Printing"],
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
      "Blue&Go is a quiz game for lectures, like Kahoot, but instead of answering on their phones each team gets a big dome button. When the teacher starts a question, every button lights up blue, and the first team to slam theirs gets to answer. The teacher marks the answer right or wrong with a presentation clicker, the button flashes green or red with a matching tune, and a web page keeps the leaderboard.",
      "We built it in 10 weeks as a team of five for the BSc Computer Science design project at the University of Twente. Switch to Circuit view to see what's inside, or scroll down for how it came together."
    ],
    highlights: [
      "Every button is an ESP32. They talk to a master ESP32 over ESP-NOW, and the master talks to the browser through the Web Serial API",
      "Compact radio protocol: each message is a single byte, with 5 bits for the button ID and 3 for the command",
      "Enclosure modelled in Fusion 360 with screw mounts, so every module can be swapped out. We 3D-printed four buttons in total"
    ],
    story: [
      {
        when: "Prototypes",
        title: "From laser-cut box to 3D print",
        sequence: true,
        images: [
          { src: "assets/bluego-lofi.webp", style: "cutout", ratio: 1.08, label: "1. Lo-fi", caption: "Laser-cut plywood, to test size and feel." },
          { src: "assets/bluego-protoboard.webp", ratio: 1.34, label: "2. Electronics", caption: "Modules on headers, easy to swap." },
          { src: "assets/bluego-fusion.webp", style: "diagram", ratio: 1.08, label: "3. 3D model", caption: "Enclosure modelled in Fusion 360." },
          { src: "assets/bluego-hifi.webp", style: "cutout", ratio: 1, label: "4. Hi-fi", caption: "The 3D-printed button." }
        ]
      },
      {
        when: "Hardware",
        title: "One byte per message",
        text: [
          "Every button is an ESP32, and so is the master unit plugged into the teacher's laptop. They talk over ESP-NOW, which sends short messages straight from one ESP32 to another, with no Wi-Fi network in between. (Our first design used Arduinos with separate radio modules, but it kept dropping messages.)",
          "Each message is a single byte. The last 3 bits hold one of 7 commands (begin, question, first, correct, wrong, stop, end), and the first 5 bits hold the button's ID. That allows up to 31 buttons, with ID 0 meaning \"all buttons\". Each button runs a small state machine, and the master keeps track of the game, so a stray command can't arrive at the wrong moment."
        ],
        bits: {
          fields: [
            { label: "Button ID", note: "1–31 (0 = all)", bits: 5, value: 3 },
            { label: "Command", note: "7 types", bits: 3, value: 6 }
          ],
          caption: "Example: 00011 110 tells button 3 that its answer was correct."
        }
      },
      {
        when: "Web app",
        title: "How the website runs the game",
        stack: true,
        text: [
          "The teacher's side is a Next.js web app with Firebase for accounts and saved games. It talks to the master unit over USB through the Web Serial API: the browser asks which port to use, and from then on the page can send and receive those single-byte messages directly.",
          "Setting up takes three steps: connect the master, sync each team's button (it blinks green), and start. During a round, the page opens the question, pops up the team that pressed first, and the teacher marks the answer right or wrong, on screen or with a presentation clicker. Scores go to a leaderboard and are saved for later."
        ],
        images: [
          { src: "assets/bluego-webapp-connect.webp", style: "diagram", caption: "Connecting to the master over USB, then syncing team buttons." },
          { src: "assets/bluego-webapp-game.webp", style: "diagram", caption: "A button was pressed: the teacher marks the answer." }
        ]
      }
    ],
    links: []
  },
  {
    id: "indoor-localization",
    title: "Smartphone Indoor Localization",
    built: "hand",
    summary: "Android apps that work out where you are inside a building using only Wi-Fi signals and the phone's motion sensors.",
    skills: ["Android", "Java", "Particle Filter", "kNN", "Machine Learning"],
    image: "",
    description: [
      "Built with a teammate for the Smartphone Sensing course at TU Delft: a series of Android apps, each one smarter than the last. No GPS and no extra hardware, just the Wi-Fi access points the phone can already see, plus its accelerometer, gyroscope and magnetometer. Everything runs on the phone.",
      "The first app recognises what you're doing and guesses which of 4 areas you're in. The second narrows it down to 14 areas of a university floor, and the final one tracks you live on a map. Scroll down for how each method works."
    ],
    highlights: [
      "Activity recognition (walking, standing or squats) at 99% accuracy with a kNN classifier",
      "Wi-Fi fingerprinting: matches the signal strengths the phone sees against recorded scans",
      "Particle filter that tracks you on a floor map, combining step counting, compass heading and wall collisions"
    ],
    story: [
      {
        when: "App 1",
        title: "Activity recognition and Wi-Fi fingerprinting",
        text: [
          "First, the app works out whether you're walking, standing or doing squats from the accelerometer alone. Every 2 seconds it looks at how fast and how strongly the phone moves: standing barely moves, while walking and squats move about as much but at a different rhythm. A kNN classifier compares that with labelled recordings and gets the activity right 99% of the time.",
          "For location, every spot in a building sees the Wi-Fi access points at its own mix of signal strengths. That mix is a fingerprint. We recorded 280 scans across 4 areas at different times of day, and a kNN classifier matched new scans against them.",
          "Two tricks helped. The app ignores phone hotspots and keeps only the university's own access points, recognised by their hardware address. And an access point missing from a scan counts as -105 dBm (too weak to detect) instead of being skipped."
        ],
        images: [
          { src: "assets/sps-app1.webp", style: "diagram", caption: "App 1: current area and activity." }
        ]
      },
      {
        when: "App 2",
        title: "Narrowing it down to 14 areas",
        text: [
          "The second app covers 14 areas of a university floor. Instead of only picking the closest match, it keeps a probability for every area and updates them all with each new Wi-Fi scan (a Bayesian filter). The guess gets more confident over time, and one bad reading can't throw it off. Tested 20 times in each of the 14 areas, it picked the right one 93% of the time."
        ],
        images: [
          { src: "assets/sps-app2-phone.webp", style: "diagram", caption: "App 2: the floor plan with the estimated area circled (B1)." }
        ]
      },
      {
        when: "Final app",
        title: "Particle filter: tracking you on the map",
        text: [
          "The final app tracks you continuously. It scatters particles, each one a guess of your position, across a map of the floor. Every second it counts your steps with the accelerometer, reads your heading from the phone's rotation sensor, and moves every particle that far in that direction, each with its own stride length and compass offset plus a little noise.",
          "The floor plan is stored as wall segments, so a particle whose move crosses a wall dies. Survivors gain weight each time they move without hitting one, and new particles are spawned near the heavy ones, so the cloud quickly settles where you really are."
        ],
        images: [
          { src: "assets/sps-app3-phone.webp", style: "diagram", caption: "Final app: the particle cloud (red) has settled in the user's area." }
        ]
      }
    ],
    links: [
      { label: "Source code", url: "https://github.com/fulvionardi/Android-App-Localisation" }
    ]
  }
];

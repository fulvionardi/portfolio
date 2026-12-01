(function () {
  const grid = document.getElementById("project-grid");
  const filterBar = document.getElementById("filters");
  let activeSkill = "All";

  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const chevron = `<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 1v12M1 7h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;

  // Deep-link id for each card: explicit `id` in projects.js, else a slug of the title
  const slug = (s) => String(s).toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_-]+/g, "-");
  const projectId = (p) => p.id || slug(p.title);

  // ── Story timeline (optional `story` array in projects.js) ──
  function bitsHTML(b) {
    const total = b.fields.reduce((n, f) => n + f.bits, 0);
    const cells = b.fields
      .map((f) => String(Number(f.value ?? 0).toString(2)).padStart(f.bits, "0")
        .split("").map((d) => `<span class="bit">${d}</span>`).join(""))
      .join("");
    const labels = b.fields
      .map((f) => `<span class="bits-field" style="grid-column: span ${f.bits}">${esc(f.label)}${f.note ? `<small>${esc(f.note)}</small>` : ""}</span>`)
      .join("");
    return `<div class="bits" style="--bits: ${total}">
        <div class="bits-row">${cells}</div>
        <div class="bits-row bits-labels">${labels}</div>
        ${b.caption ? `<p class="bits-caption">${esc(b.caption)}</p>` : ""}
      </div>`;
  }

  // A stage without an image (src) shows an "In progress" tile instead
  const PENDING = `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2h12M6 22h12M7 2v4a5 5 0 0 0 5 5 5 5 0 0 0 5-5V2M7 22v-4a5 5 0 0 1 5-5 5 5 0 0 1 5 5v4"/></svg>`;

  function figureHTML(f) {
    // ratio (width / height) lets the photos in a sequence line up at the same height
    return `<figure class="story-fig${f.style ? " is-" + esc(f.style) : ""}"${f.ratio ? ` style="--ar: ${Number(f.ratio)}"` : ""}>
        <div class="fig-frame">
          ${f.src ? `<button class="zoom" type="button" aria-label="Enlarge image: ${esc(f.label ? f.label + ". " : "")}${esc(f.caption || f.alt)}">
            <img src="${esc(f.src)}" alt="${esc(f.alt || f.caption)}" loading="lazy" />
          </button>` : `<div class="pending-tile">${PENDING}<span>${esc(f.pending || "In progress")}</span></div>`}
        </div>
        ${f.label || f.caption ? `<figcaption>${f.label ? `<b>${esc(f.label)}</b>` : ""}${esc(f.caption)}</figcaption>` : ""}
      </figure>`;
  }

  function storyHTML(p) {
    if (!(p.story || []).length) return "";
    const steps = p.story.map((s, k) => {
      const text = [].concat(s.text || []).map((t) => `<p>${esc(t)}</p>`).join("");
      const figs = (s.images || []).map(figureHTML).join("");
      // sequence: the images become one full-width row (e.g. prototype stages) with arrows between them
      // stack: the images sit one above the other instead of side by side
      return `<li class="story-step${figs ? "" : " no-media"}${figs && s.sequence ? " is-sequence" : ""}${figs && s.stack ? " is-stacked" : ""}">
          <span class="story-marker" aria-hidden="true">${k + 1}</span>
          <div class="story-body">
            ${s.when ? `<div class="story-when">${esc(s.when)}</div>` : ""}
            <h3 class="story-heading">${esc(s.title)}</h3>
            ${text}
            ${s.bits ? bitsHTML(s.bits) : ""}
          </div>
          ${figs ? `<div class="story-media" data-count="${s.images.length}">${figs}</div>` : ""}
        </li>`;
    }).join("");
    return `<section class="story" aria-label="${esc(p.title)}: how it was built">
        <h4 class="story-title">${esc(p.storyTitle || "How it came together")}</h4>
        <ol class="story-steps">${steps}</ol>
      </section>`;
  }

  // ── How each project was built: by hand, AI-assisted or built with AI ──
  const HAND = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 11V6a2 2 0 0 0-4 0v5M14 10V4a2 2 0 0 0-4 0v6M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></svg>`;
  const SPARK = `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.1 6.4L20.5 10.5 14.1 12.6 12 19l-2.1-6.4L3.5 10.5l6.4-2.1z"/><path d="M19 15l.9 2.6 2.6.9-2.6.9L19 22l-.9-2.6-2.6-.9 2.6-.9z"/></svg>`;
  const BUILT = {
    hand: { icon: HAND, label: "By hand", title: "Written by hand, without AI coding tools" },
    partial: { icon: HAND + SPARK, label: "AI-assisted", title: "Written by hand, with help from AI coding tools" },
    ai: { icon: SPARK, label: "Built with AI", title: "Mostly written with AI coding tools" }
  };
  const builtBadge = (kind, extra = "") => {
    const b = BUILT[kind];
    return b ? `<span class="built built-${kind}${extra}" title="${b.title}">${b.icon}<span>${b.label}</span></span>` : "";
  };

  function cardHTML(p, i) {
    const paragraphs = [].concat(p.description || []).map((t) => `<p>${esc(t)}</p>`).join("");
    const highlights = (p.highlights || []).length
      ? `<h4>Highlights</h4><ul>${p.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>`
      : "";
    const links = (p.links || []).length
      ? `<div class="card-links">${p.links
          .map((l, j) => `<a class="btn ${j === 0 ? "btn-primary" : "btn-ghost"}" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`)
          .join("")}</div>`
      : "";
    const media = p.model
      ? `<div class="model3d" data-project="${i}"></div>`
      : p.video
      ? `<video src="${esc(p.video)}"${p.image ? ` poster="${esc(p.image)}"` : ""} muted loop playsinline controls preload="none" aria-label="${esc(p.title)} demo video"></video>`
      : p.image
      ? `<img src="${esc(p.image)}" alt="${esc(p.title)} screenshot" loading="lazy"${p.imagePosition ? ` style="object-position: ${esc(p.imagePosition)}"` : ""} />`
      : ""; // no image: the text takes the full width

    return `
      <article class="card" id="${esc(projectId(p))}" data-skills="${esc((p.skills || []).join("|"))}">
        <button class="card-toggle" aria-expanded="false" aria-controls="details-${i}">
          <div class="card-top">
            <div>
              <h3 class="card-title">${esc(p.title)}</h3>
              ${p.year ? `<div class="card-year">${esc(p.year)}</div>` : ""}
              ${builtBadge(p.built)}
            </div>
            <span class="chevron">${chevron}</span>
          </div>
          <p class="card-summary">${esc(p.summary)}</p>
          <ul class="tags">${(p.skills || []).map((s) => `<li class="tag">${esc(s)}</li>`).join("")}</ul>
        </button>
        <div class="card-details" id="details-${i}" role="region" aria-label="${esc(p.title)} details">
          <div class="card-details-inner">
            <div class="card-details-content${p.video || p.model ? " has-wide-media" : ""}${media ? "" : " no-media"}">
              ${media ? `<div class="media">${media}</div>` : ""}
              <div class="details-text">
                <h4>About this project</h4>
                ${paragraphs}
                ${highlights}
                ${links}
              </div>
              ${storyHTML(p)}
              <div class="card-footer">
                <button class="btn btn-ghost back-btn" type="button">↑ Back to projects</button>
              </div>
            </div>
          </div>
        </div>
      </article>`;
  }

  function renderCards() {
    grid.innerHTML = PROJECTS.map(cardHTML).join("");
    grid.querySelectorAll(".card").forEach((card) => {
      const btn = card.querySelector(".card-toggle");
      const details = card.querySelector(".card-details-inner");
      details.inert = true;
      btn.addEventListener("click", () => toggle(card));
      card.querySelector(".back-btn").addEventListener("click", () => closeAndReturn(card));
    });
  }

  // ── Getting back out of a long open card ─────────────────
  const header = document.querySelector(".site-header");
  const setHeaderHeight = () =>
    document.documentElement.style.setProperty("--header-h", header.offsetHeight + "px");

  // Floating ✕ near the top right, shown once the card's own header has scrolled away
  const floatClose = document.createElement("button");
  floatClose.className = "float-close";
  floatClose.type = "button";
  floatClose.title = "Close project (Esc)";
  floatClose.setAttribute("aria-label", "Close project");
  floatClose.innerHTML = `<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`;
  document.body.appendChild(floatClose);

  const openCard = () => grid.querySelector(".card.is-open");

  function closeAndReturn(card) {
    if (!card) return;
    toggle(card, false);
    card.scrollIntoView({ behavior: "smooth", block: "start" });
    card.querySelector(".card-toggle").focus({ preventScroll: true });
  }

  function updateFloatClose() {
    const card = openCard();
    let show = false;
    if (card) {
      const top = header.offsetHeight;
      const cardHeader = card.querySelector(".card-toggle").getBoundingClientRect();
      const rect = card.getBoundingClientRect();
      show = cardHeader.bottom < top + 8 && rect.bottom > top + 140;
    }
    floatClose.classList.toggle("is-visible", show);
  }

  // Lightbox for story images: click a photo to see it full size
  const lightbox = document.createElement("dialog");
  lightbox.className = "lightbox";
  lightbox.innerHTML = `<figure><img alt="" /><figcaption></figcaption></figure>
    <button class="lightbox-close" type="button" aria-label="Close image">
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>
    </button>`;
  document.body.appendChild(lightbox);
  lightbox.addEventListener("click", () => lightbox.close()); // any click closes it
  grid.addEventListener("click", (e) => {
    const zoom = e.target.closest(".zoom");
    if (!zoom) return;
    const img = zoom.querySelector("img");
    const fig = zoom.closest("figure");
    lightbox.querySelector("img").src = img.currentSrc || img.src;
    lightbox.querySelector("img").alt = img.alt;
    const label = fig.querySelector("figcaption b")?.textContent;
    const caption = fig.querySelector("figcaption")?.textContent || "";
    lightbox.querySelector("figcaption").textContent = label ? label + ": " + caption.slice(label.length) : caption;
    lightbox.querySelector("figure").className = fig.classList.contains("is-cutout") ? "is-cutout" : "";
    lightbox.showModal();
  });

  floatClose.addEventListener("click", () => closeAndReturn(openCard()));
  document.addEventListener("keydown", (e) => {
    if (lightbox.open) return; // Escape closes the lightbox first, not the card
    if (e.key === "Escape" && openCard()) closeAndReturn(openCard());
  });
  let floatTicking = false;
  window.addEventListener("scroll", () => {
    if (!floatTicking) {
      floatTicking = true;
      requestAnimationFrame(() => { floatTicking = false; updateFloatClose(); });
    }
  }, { passive: true });
  window.addEventListener("resize", () => { setHeaderHeight(); updateFloatClose(); });
  setHeaderHeight();

  function toggle(card, force) {
    const open = force ?? !card.classList.contains("is-open");
    // Only one card open at a time
    if (open) grid.querySelectorAll(".card.is-open").forEach((c) => c !== card && toggle(c, false));
    card.classList.toggle("is-open", open);
    card.querySelector(".card-toggle").setAttribute("aria-expanded", String(open));
    // Keep the URL in sync so an open card's link can be copied.
    // replaceState doesn't scroll or fire hashchange.
    if (open) history.replaceState(null, "", "#" + card.id);
    else if (location.hash === "#" + card.id) history.replaceState(null, "", location.pathname + location.search);
    card.querySelector(".card-details-inner").inert = !open;
    // Demo videos play only while their card is open
    const video = card.querySelector("video");
    if (video) {
      if (open && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) video.play().catch(() => {});
      if (!open) video.pause();
    }
    // 3D previews load the first time their card opens, and only render while open
    const model = card.querySelector(".model3d");
    if (model) {
      if (open && !card._viewer) {
        card._viewer = import("./viewer3d.js")
          .then((m) => m.mountModel(model, PROJECTS[model.dataset.project].model))
          .catch(() => {
            model.innerHTML = `<div class="m3d-loading">${location.protocol === "file:"
              ? "The 3D preview needs the site to be served over http (see README)."
              : "Couldn't load the 3D viewer."}</div>`;
          });
      } else if (card._viewer) {
        card._viewer.then((v) => v && (card.classList.contains("is-open") ? v.resume() : v.pause()));
      }
    }
    setTimeout(updateFloatClose, 380);
    if (open) {
      setTimeout(() => {
        const r = card.getBoundingClientRect();
        if (r.top < 80 || r.bottom > window.innerHeight) card.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 360);
    }
  }

  function renderFilters() {
    const skills = ["All", ...new Set(PROJECTS.flatMap((p) => p.skills || []))];
    filterBar.innerHTML = skills
      .map((s) => `<button class="filter" aria-pressed="${s === activeSkill}" data-skill="${esc(s)}">${esc(s)}</button>`)
      .join("");
    filterBar.querySelectorAll(".filter").forEach((b) =>
      b.addEventListener("click", () => {
        activeSkill = b.dataset.skill;
        filterBar.querySelectorAll(".filter").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        applyFilter();
      })
    );
  }

  function applyFilter() {
    grid.querySelectorAll(".card").forEach((card) => {
      const match = activeSkill === "All" || card.dataset.skills.split("|").includes(activeSkill);
      if (!match && card.classList.contains("is-open")) toggle(card, false);
      card.hidden = !match;
    });
  }

  // ── Rotating greeting: Hi → Ciao → こんにちは ────────────────
  const GREETING_INTERVAL_MS = 2000;

  function setupGreeting() {
    const slot = document.getElementById("greet-slot");
    const greet = document.getElementById("greet");
    const greetings = [
      { text: "Hi", lang: "en" },
      { text: "Ciao", lang: "it" },
      { text: "こんにちは", lang: "ja" }
    ];
    let current = 0;

    // 1. old word fades out  2. slot glides to the new width  3. new word fades in
    function show(i) {
      current = i;
      slot.style.width = slot.offsetWidth + "px"; // lock current width so it can animate
      greet.classList.add("is-out");
      setTimeout(() => {
        greet.textContent = greetings[i].text;
        greet.lang = greetings[i].lang;
        slot.style.width = greet.offsetWidth + "px"; // glide; "I'm Fulvio Nardi" slides along
        setTimeout(() => {
          greet.classList.add("is-below");
          greet.classList.remove("is-out");
          void greet.offsetWidth; // restart the transition from below
          greet.classList.remove("is-below");
          setTimeout(() => (slot.style.width = ""), 320); // back to natural width
        }, 350);
      }, 180);
    }

    setInterval(() => {
      if (!document.hidden) show((current + 1) % greetings.length);
    }, GREETING_INTERVAL_MS);
  }

  // ── Deep links: #blue-and-go opens that card ─────────────
  function openFromHash() {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    const card = [...grid.querySelectorAll(".card")].find((c) => c.id === id);
    if (card) {
      if (card.hidden) {
        // The active filter hides this card: switch back to "All"
        activeSkill = "All";
        filterBar.querySelectorAll(".filter").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.skill === "All")));
        applyFilter();
      }
      if (!card.classList.contains("is-open")) toggle(card, true);
      card.scrollIntoView({ block: "start" });
    } else if (!document.getElementById(id)) {
      // Unknown hash (not a card, not a section like #about): fall back to the projects section
      document.getElementById("projects").scrollIntoView({ block: "start" });
    }
  }

  // Legend under the Projects heading, only listing the kinds that are in use
  const legend = document.getElementById("built-legend");
  if (legend) {
    const used = Object.keys(BUILT).filter((k) => PROJECTS.some((p) => p.built === k));
    legend.innerHTML = used.map((k) => `<span class="legend-item">${builtBadge(k)}<span class="built-desc">${BUILT[k].title}</span></span>`).join("");
    legend.hidden = !used.length;
  }

  renderCards();
  renderFilters();
  setupGreeting();
  openFromHash();
  window.addEventListener("hashchange", openFromHash);
  document.getElementById("year").textContent = new Date().getFullYear();
})();

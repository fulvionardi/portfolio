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
      : `<div class="media-placeholder"><div><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>Image placeholder</div></div>`;

    return `
      <article class="card" id="${esc(projectId(p))}" data-skills="${esc((p.skills || []).join("|"))}">
        <button class="card-toggle" aria-expanded="false" aria-controls="details-${i}">
          <div class="card-top">
            <div>
              <h3 class="card-title">${esc(p.title)}</h3>
              ${p.year ? `<div class="card-year">${esc(p.year)}</div>` : ""}
            </div>
            <span class="chevron">${chevron}</span>
          </div>
          <p class="card-summary">${esc(p.summary)}</p>
          <ul class="tags">${(p.skills || []).map((s) => `<li class="tag">${esc(s)}</li>`).join("")}</ul>
        </button>
        <div class="card-details" id="details-${i}" role="region" aria-label="${esc(p.title)} details">
          <div class="card-details-inner">
            <div class="card-details-content${p.video || p.model ? " has-wide-media" : ""}">
              <div class="media">${media}</div>
              <div class="details-text">
                <h4>About this project</h4>
                ${paragraphs}
                ${highlights}
                ${links}
              </div>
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

  floatClose.addEventListener("click", () => closeAndReturn(openCard()));
  document.addEventListener("keydown", (e) => {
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

  renderCards();
  renderFilters();
  setupGreeting();
  openFromHash();
  window.addEventListener("hashchange", openFromHash);
  document.getElementById("year").textContent = new Date().getFullYear();
})();

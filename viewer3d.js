// Interactive 3D preview for project cards (three.js).
// Loaded on demand by script.js the first time a card with a `model` is opened.
// The model can switch between an "Outside" view and a "Circuit" (x-ray) view:
// the casing materials fade out and the hidden circuit group fades in.

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

export function mountModel(host, cfg) {
  host.innerHTML = `
    <div class="m3d-stage"></div>
    <svg class="m3d-leaders" aria-hidden="true"></svg>
    <div class="m3d-labels"></div>
    <div class="m3d-loading">Loading 3D model…</div>
    <p class="m3d-hint">Drag to rotate</p>
    <div class="m3d-controls" role="group" aria-label="Model view">
      <button type="button" class="is-on" aria-pressed="true" data-xray="0">Outside</button>
      <button type="button" aria-pressed="false" data-xray="1">Circuit</button>
    </div>`;
  const stage = host.querySelector(".m3d-stage");
  const labelLayer = host.querySelector(".m3d-labels");
  const labelSvg = host.querySelector(".m3d-leaders");
  const loading = host.querySelector(".m3d-loading");

  // ── Scene ─────────────────────────────────────────────────
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.85;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 10);
  camera.position.set(...(cfg.camera || [0.11, 0.09, 0.22]));
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enableZoom = false; // keep the mouse wheel for scrolling the page
  controls.enablePan = false;
  controls.addEventListener("start", () => host.classList.add("was-dragged"));

  const sun = new THREE.DirectionalLight(0xfffaf3, 2.1);
  sun.position.set(-0.12, 0.26, 0.16);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 10;
  Object.assign(sun.shadow.camera, { left: -0.12, right: 0.12, top: 0.12, bottom: -0.12, near: 0.01, far: 0.8 });
  scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.ShadowMaterial({ opacity: 0.16 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // ── Model ─────────────────────────────────────────────────
  const xrayCfg = cfg.xray || {};
  let device = null, internals = null, xray = 0, target = 0;
  const fadeMats = []; // [material, how far it fades]

  new GLTFLoader().load(
    cfg.src,
    (gltf) => {
      device = gltf.scene;
      device.traverse((o) => { if (o.isMesh) o.castShadow = true; });

      const box = new THREE.Box3().setFromObject(device);
      const h = box.max.y - box.min.y;
      if (cfg.pose === "flat") {
        // sits on the desk as modelled (y up), centred
        const c = box.getCenter(new THREE.Vector3());
        device.rotation.set(0, cfg.turn ?? 0.32, 0);
        device.position.set(-c.x, -box.min.y, -c.z);
        controls.target.set(0, h * (cfg.targetHeight ?? 0.45), 0);
      } else {
        // stand it on the desk, leaning back slightly
        const lean = cfg.lean ?? 0.3;
        device.rotation.set(-lean, 0.32, 0, "YXZ");
        device.position.set(0, (h / 2) * Math.cos(lean), -(h / 2) * Math.sin(lean));
        controls.target.set(0, (h / 2) * Math.cos(lean) - 0.004, -(h / 2) * Math.sin(lean) + 0.004);
      }
      scene.add(device);

      const size = new THREE.Vector3();
      device.traverse((o) => {
        if (!o.isMesh) return;
        // Flat "decal" parts (contacts, markers, screen image) lie exactly on another
        // surface, which makes them flicker (z-fighting). Nudge them towards the camera.
        o.geometry.computeBoundingBox();
        o.geometry.boundingBox.getSize(size);
        if (Math.min(size.x, size.y, size.z) < 1e-6) {
          Object.assign(o.material, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
        }
        // fade by material name, or by the name of a part (node) the mesh belongs to
        const name = o.material.name;
        let fade = xrayCfg.fade?.[name];
        if (fade === undefined && xrayCfg.fadeParts) {
          for (let p = o; p && fade === undefined; p = p.parent) fade = xrayCfg.fadeParts[p.name];
          if (fade !== undefined) o.material = o.material.clone(); // materials can be shared with inner parts
        }
        if (fade !== undefined) {
          const m = o.material;
          m.userData.transmission = m.transmission || 0;
          fadeMats.push([m, fade]);
          o.renderOrder = fade < 0.9 ? 3 : 2;
        }
        if (xrayCfg.noDepthWrite?.includes(name)) o.material.depthWrite = false;
      });
      internals = xrayCfg.show ? device.getObjectByName(xrayCfg.show) : null;
      setXray(0);
      loading.remove();
    },
    undefined,
    () => {
      loading.textContent = location.protocol === "file:"
        ? "The 3D preview needs the site to be served over http (see README)."
        : "Couldn't load the 3D model.";
    }
  );

  function setXray(v) {
    xray = v;
    if (!device) return;
    if (internals) internals.visible = v > 0.001;
    for (const [m, k] of fadeMats) {
      const base = m.userData.baseOpacity ??= m.opacity;
      const wasTransparent = m.userData.baseTransparent ??= m.transparent;
      m.transparent = wasTransparent || v > 0;
      m.opacity = base * (1 - k * v);
      m.depthWrite = !wasTransparent && v < 0.3;
      // glass-like (transmission) materials ignore opacity, so turn that down too
      if (m.userData.transmission) m.transmission = m.userData.transmission * (1 - v);
      m.needsUpdate = true;
    }
  }

  // ── Outside / Circuit toggle ──────────────────────────────
  const buttons = host.querySelectorAll(".m3d-controls button");
  buttons.forEach((b) => b.addEventListener("click", () => {
    target = Number(b.dataset.xray);
    buttons.forEach((x) => { x.classList.toggle("is-on", x === b); x.setAttribute("aria-pressed", String(x === b)); });
  }));

  // ── Part labels (shown in Circuit view) ───────────────────
  const labels = cfg.labels || [];
  const labelEls = labels.map((l) => {
    const el = document.createElement("div");
    el.className = "m3d-lbl";
    const [title, ...rest] = l.text.split(" · ");
    el.append(
      Object.assign(document.createElement("b"), { textContent: title }),
      Object.assign(document.createElement("span"), { textContent: rest.join(" · ") })
    );
    labelLayer.appendChild(el);
    return el;
  });
  const v3 = new THREE.Vector3();
  function toScreen(x, y, z, w, h) {
    v3.set(x, y, z); device.localToWorld(v3); v3.project(camera);
    return [((v3.x + 1) / 2) * w, ((1 - v3.y) / 2) * h];
  }
  function layoutLabels() {
    const vis = device && labels.length && xray > 0.5;
    const op = vis ? Math.min(1, (xray - 0.5) * 4) : 0;
    labelLayer.style.opacity = labelSvg.style.opacity = op;
    if (!vis) { if (labelSvg.innerHTML) labelSvg.innerHTML = ""; return; }
    const w = host.clientWidth, h = host.clientHeight;
    const bb = new THREE.Box3().setFromObject(device);
    let minX = Infinity, maxX = -Infinity;
    for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) {
      v3.set(x, y, z).project(camera);
      const sx = ((v3.x + 1) / 2) * w;
      minX = Math.min(minX, sx); maxX = Math.max(maxX, sx);
    }
    const cx = (minX + maxX) / 2, gap = Math.max(30, h * 0.075);
    const items = labels.map((l, i) => { const [sx, sy] = toScreen(...l.p, w, h); return { i, sx, sy, left: sx < cx }; });
    let svg = "";
    for (const left of [true, false]) {
      const col = items.filter((it) => it.left === left).sort((a, b) => a.sy - b.sy);
      const ys = col.map((c) => c.sy);
      for (let k = 1; k < ys.length; k++) ys[k] = Math.max(ys[k], ys[k - 1] + gap);
      const over = ys.length ? Math.max(0, ys[ys.length - 1] - (h - 76)) : 0;
      for (let k = 0; k < ys.length; k++) ys[k] = Math.max(ys[k] - over, 22 + k * gap);
      const colX = left ? Math.max(12, minX - 30) : Math.min(w - 12, maxX + 30);
      col.forEach((c, k) => {
        const el = labelEls[c.i];
        el.classList.toggle("left", left);
        el.style.top = `${ys[k]}px`;
        el.style.left = left ? "auto" : `${colX + 8}px`;
        el.style.right = left ? `${w - colX + 8}px` : "auto";
        svg += `<polyline points="${c.sx},${c.sy} ${colX + (left ? 12 : -12)},${ys[k]} ${colX},${ys[k]}"/><circle cx="${c.sx}" cy="${c.sy}" r="3"/>`;
      });
    }
    labelSvg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    labelSvg.innerHTML = svg;
  }

  // ── Loop (only runs while the card is open) ───────────────
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (xray !== target) setXray(Math.abs(target - xray) < 0.005 ? target : xray + (target - xray) * Math.min(1, dt * 5));
    controls.update();
    renderer.render(scene, camera);
    layoutLabels();
  }
  new ResizeObserver(() => {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }).observe(stage);

  const api = {
    resume() { last = performance.now(); renderer.setAnimationLoop(frame); },
    pause() { renderer.setAnimationLoop(null); }
  };
  api.resume();
  return api;
}

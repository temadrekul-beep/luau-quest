// Luau Quest playground: a tiny blocky 3D world that shows what your script builds.
// It plays back the timeline recorded by the Luau simulation (luau/prelude.luau) and
// sends player actions (touching parts, clicking, prompts, respawning) back as inputs.
// Every input re-runs the script from t=0 with all inputs so far; the simulation is
// deterministic, so the world continues seamlessly from that moment.

import * as THREE from "./vendor/three.module.min.js";

const PART_CLASSES = new Set(["Part", "WedgePart", "TrussPart", "SpawnLocation", "BasePart"]);
const LIGHT_CLASSES = new Set(["PointLight", "SpotLight", "SurfaceLight"]);
const HORIZON_STEP = 30;
const MAX_TIME = 600;

// ------------------------------------------------------------------ textures
const texCache = {};
function canvasTex(key, draw, size = 128) {
  if (!texCache[key]) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    draw(c.getContext("2d"), size);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    texCache[key] = t;
  }
  return texCache[key];
}
const noise = (g, s, lo, hi, n = 2200, sz = 2) => {
  g.fillStyle = "#fff"; g.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) {
    const v = Math.floor(255 * (lo + Math.random() * (hi - lo)));
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(Math.random() * s, Math.random() * s, sz, sz);
  }
};
const MATERIAL_TEX = {
  Plastic: (g, s) => { g.fillStyle = "#fff"; g.fillRect(0, 0, s, s); g.strokeStyle = "rgba(0,0,0,.06)"; g.lineWidth = 2; g.strokeRect(1, 1, s - 2, s - 2); },
  Grass: (g, s) => noise(g, s, 0.72, 1, 3000, 3),
  LeafyGrass: (g, s) => noise(g, s, 0.65, 1, 3200, 4),
  Sand: (g, s) => noise(g, s, 0.85, 1, 4000, 1.5),
  Snow: (g, s) => noise(g, s, 0.92, 1, 1500, 2),
  Concrete: (g, s) => noise(g, s, 0.8, 1, 3500, 1.5),
  Slate: (g, s) => noise(g, s, 0.7, 1, 1800, 5),
  Granite: (g, s) => noise(g, s, 0.6, 1, 4000, 2),
  Rock: (g, s) => noise(g, s, 0.6, 1, 1500, 6),
  Asphalt: (g, s) => noise(g, s, 0.75, 1, 5000, 1),
  Pebble: (g, s) => noise(g, s, 0.7, 1, 600, 7),
  Ice: (g, s) => noise(g, s, 0.9, 1, 600, 3),
  Wood: (g, s) => { g.fillStyle = "#fff"; g.fillRect(0, 0, s, s); for (let y = 0; y < s; y += 3) { const v = 200 + Math.floor(Math.sin(y * 0.35) * 25 + Math.random() * 20); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, s, 2); } },
  WoodPlanks: (g, s) => { MATERIAL_TEX.Wood(g, s); g.fillStyle = "rgba(0,0,0,.28)"; for (let y = 0; y < s; y += s / 4) { g.fillRect(0, y, s, 2); g.fillRect(((y / (s / 4)) % 2) * s / 2 + s / 4, y, 2, s / 4); } },
  Brick: (g, s) => { g.fillStyle = "#c8c8c8"; g.fillRect(0, 0, s, s); g.fillStyle = "#fff"; const h = s / 8; for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) g.fillRect(c * s / 4 + (r % 2) * s / 8 + 2, r * h + 2, s / 4 - 4, h - 4); },
  Cobblestone: (g, s) => { g.fillStyle = "#999"; g.fillRect(0, 0, s, s); for (let i = 0; i < 40; i++) { const v = 190 + Math.random() * 65; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(Math.random() * s, Math.random() * s, 9 + Math.random() * 6, 7 + Math.random() * 5, Math.random() * 3, 0, 7); g.fill(); } },
  DiamondPlate: (g, s) => { g.fillStyle = "#ddd"; g.fillRect(0, 0, s, s); g.fillStyle = "#fff"; for (let y = 0; y < s; y += 16) for (let x = 0; x < s; x += 16) { g.save(); g.translate(x + ((y / 16) % 2) * 8 + 4, y + 8); g.rotate(((y / 16) % 2 ? 1 : -1) * 0.8); g.fillRect(-5, -1.5, 10, 3); g.restore(); } },
  Fabric: (g, s) => { g.fillStyle = "#fff"; g.fillRect(0, 0, s, s); g.fillStyle = "rgba(0,0,0,.07)"; for (let i = 0; i < s; i += 4) { g.fillRect(i, 0, 1, s); g.fillRect(0, i, s, 1); } },
};
const baseplateTex = () => canvasTex("__grid", (g, s) => {
  g.fillStyle = "#fff"; g.fillRect(0, 0, s, s);
  g.strokeStyle = "rgba(0,0,0,.16)"; g.lineWidth = 3; g.strokeRect(0, 0, s, s);
});
function faceTex(skin) {
  return canvasTex("__face" + skin, (g, s) => {
    g.fillStyle = skin; g.fillRect(0, 0, s, s);
    g.fillStyle = "#222";
    g.beginPath(); g.ellipse(s * 0.34, s * 0.42, s * 0.06, s * 0.1, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(s * 0.66, s * 0.42, s * 0.06, s * 0.1, 0, 0, 7); g.fill();
    g.fillStyle = "#fff";
    g.beginPath(); g.arc(s * 0.355, s * 0.38, s * 0.022, 0, 7); g.fill();
    g.beginPath(); g.arc(s * 0.675, s * 0.38, s * 0.022, 0, 7); g.fill();
    g.strokeStyle = "#222"; g.lineWidth = s * 0.045; g.lineCap = "round";
    g.beginPath(); g.arc(s * 0.5, s * 0.58, s * 0.16, 0.25 * Math.PI, 0.75 * Math.PI); g.stroke();
  });
}

// ------------------------------------------------------------------ avatar
const SKIN = "#f5c99b";
function buildAvatar() {
  const root = new THREE.Group();
  const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 });
  const box = (w, h, d, m) => { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); me.castShadow = true; return me; };
  const shirt = mat("#58cc02"), pants = mat("#2f3a4a"), skin = mat(SKIN), shoes = mat("#1d1d1d");
  const torso = box(2, 2, 1, shirt); torso.position.y = 3; root.add(torso);
  const stripe = box(2.02, 0.35, 1.02, mat("#46a302")); stripe.position.y = 2.2; root.add(stripe);
  const headMats = [skin, skin, skin, skin, new THREE.MeshStandardMaterial({ map: faceTex(SKIN), roughness: 0.7 }), skin];
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.2, 1.15), headMats); head.castShadow = true; head.position.y = 4.62; root.add(head);
  const hair = box(1.32, 0.35, 1.22, mat("#3b2a1e")); hair.position.y = 5.2; root.add(hair);
  const limb = (x, y, m, footMat) => {
    const pivot = new THREE.Group(); pivot.position.set(x, y, 0);
    const me = box(1, 2, 1, m); me.position.y = -1; pivot.add(me);
    if (footMat) { const f = box(1.02, 0.35, 1.05, footMat); f.position.set(0, -1.83, 0.02); pivot.add(f); }
    root.add(pivot); return pivot;
  };
  const armL = limb(-1.5, 4, shirt), armR = limb(1.5, 4, shirt);
  const handL = box(1.01, 0.5, 1.01, skin); handL.position.y = -1.75; armL.add(handL);
  const handR = box(1.01, 0.5, 1.01, skin); handR.position.y = -1.75; armR.add(handR);
  const legL = limb(-0.5, 2, pants, shoes), legR = limb(0.5, 2, pants, shoes);
  root.userData = { armL, armR, legL, legR, head, torso };
  return root;
}

// ------------------------------------------------------------------ playground
export class Playground {
  constructor(host, opts) {
    this.host = host;
    this.opts = opts; // { runWorld(code, setup, inputs, horizon) -> Promise<result>, onOutput(lines), onError(res) }
    this.code = "";
    this.setup = opts.setup || "";
    this.inputs = [];
    this.events = [];
    this.applied = 0;
    this.horizon = HORIZON_STEP;
    this.reqId = 0;
    this.clock = 0;
    this.running = false;
    this.inst = new Map();
    this.meshes = new Map();
    this.lights = new Map();
    this.charId = null;
    this.keys = {};
    this.touching = new Set();
    this.dead = false;
    this.deadAt = 0;
    this.lastOutputCount = -1;
    this._build();
    window.__playground = this; // handy for debugging in the dev tools console
  }

  // ---------- setup
  _build() {
    const host = this.host;
    host.classList.add("pg");
    host.innerHTML = `
      <div class="pg-head"><span>🎮 Playground</span><span class="pg-btns">
        <button class="pg-btn" data-a="reset" title="Restart the game">↻</button>
        <button class="pg-btn" data-a="expand" title="Bigger view">⛶</button></span></div>
      <div class="pg-view" tabindex="0">
        <div class="pg-hud"><div class="pg-health"><i></i></div><div class="pg-time"></div></div>
        <div class="pg-msg"></div><div class="pg-prompt"></div>
        <div class="pg-overlay">Click to play<small>WASD move · Space jump · drag to look · scroll to zoom</small></div>
      </div>`;
    this.view = host.querySelector(".pg-view");
    this.hpBar = host.querySelector(".pg-health i");
    this.timeEl = host.querySelector(".pg-time");
    this.msgEl = host.querySelector(".pg-msg");
    this.promptEl = host.querySelector(".pg-prompt");
    this.overlay = host.querySelector(".pg-overlay");
    host.querySelector('[data-a="reset"]').onclick = () => this.restart();
    host.querySelector('[data-a="expand"]').onclick = () => { host.classList.toggle("pg-big"); this._resize(); this.view.focus(); };

    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true }));
    r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.outputColorSpace = THREE.SRGBColorSpace;
    this.view.prepend(r.domElement);

    const scene = (this.scene = new THREE.Scene());
    this.camera = new THREE.PerspectiveCamera(65, 1, 0.1, 3000);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x8d7c64, 1.1);
    scene.add(this.hemi);
    const sun = (this.sun = new THREE.DirectionalLight(0xffffff, 2.2));
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 400 });
    sun.shadow.bias = -0.0005;
    scene.add(sun, sun.target);

    this.avatar = buildAvatar();
    scene.add(this.avatar);
    this.player = { pos: new THREE.Vector3(0, 0, 0), vel: new THREE.Vector3(), grounded: false, yaw: Math.PI, walk: 0 };
    this.cam = { yaw: 0, pitch: 0.35, dist: 16 };

    // input
    const v = this.view;
    v.addEventListener("focus", () => (this.overlay.style.display = "none"));
    v.addEventListener("blur", () => { this.overlay.style.display = ""; this.keys = {}; });
    v.addEventListener("keydown", (e) => {
      if (["KeyW", "KeyA", "KeyS", "KeyD", "Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyE"].includes(e.code)) e.preventDefault();
      this.keys[e.code] = true;
      if (e.code === "KeyE") this._usePrompt();
    });
    v.addEventListener("keyup", (e) => (this.keys[e.code] = false));
    let drag = null;
    v.addEventListener("pointerdown", (e) => { v.focus(); drag = { x: e.clientX, y: e.clientY, moved: 0 }; v.setPointerCapture(e.pointerId); });
    v.addEventListener("pointermove", (e) => {
      if (drag) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        drag.moved += Math.abs(dx) + Math.abs(dy);
        drag.x = e.clientX; drag.y = e.clientY;
        this.cam.yaw -= dx * 0.008;
        this.cam.pitch = Math.max(-0.2, Math.min(1.35, this.cam.pitch + dy * 0.006));
      } else this._hover(e);
    });
    v.addEventListener("pointerup", (e) => { if (drag && drag.moved < 5) this._click(e); drag = null; });
    v.addEventListener("wheel", (e) => { e.preventDefault(); this.cam.dist = Math.max(6, Math.min(60, this.cam.dist * (e.deltaY > 0 ? 1.12 : 0.89))); }, { passive: false });
    v.addEventListener("contextmenu", (e) => e.preventDefault());
    this.raycaster = new THREE.Raycaster();

    this._ro = new ResizeObserver(() => this._resize());
    this._ro.observe(v);
    this._resize();
    this._last = performance.now();
    this._frame = this._frame.bind(this);
    this._raf = requestAnimationFrame(this._frame);
  }

  dispose() {
    cancelAnimationFrame(this._raf);
    this._ro.disconnect();
    this.renderer.dispose();
    this.renderer.forceContextLoss?.();
    this.disposed = true;
  }

  _resize() {
    const w = this.view.clientWidth, h = this.view.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  // ---------- running scripts
  async run(code, setup) {
    this.code = code;
    if (setup !== undefined) this.setup = setup;
    this.restart();
  }

  restart() {
    this.inputs = [];
    this.horizon = HORIZON_STEP;
    this.clock = 0;
    this.dead = false;
    this.touching.clear();
    this.msgEl.textContent = "";
    this._spawned = false;
    this.events = [];
    this.applied = 0;
    this._resetMirror();
    this.running = true;
    this._request();
  }

  async _request() {
    const id = ++this.reqId;
    const res = await this.opts.runWorld(this.code, this.setup, this.inputs, this.horizon);
    if (this.disposed || id !== this.reqId || !res) return;
    if (res.status === "error" || res.status === "timeout") {
      this.running = false;
      this.opts.onError && this.opts.onError(res);
      this.msgEl.textContent = res.status === "timeout" ? "⏸ Script froze the game" : "⚠ Script error";
      return;
    }
    // Rebuild the mirror up to the current clock from the fresh timeline.
    this.events = res.events || [];
    this._resetMirror();
    this.applied = 0;
    this._applyUntil(this.clock);
    this.lastOutputCount = -1;
  }

  _input(type, extra = {}) {
    if (!this.running || this.clock < 0.06) return;
    const t = Math.round(this.clock * 1000) / 1000 + 0.001;
    const root = this.player.pos;
    this.inputs.push(Object.assign({ t, type, pos: [root.x, root.y + 3, root.z] }, extra));
    this.horizon = Math.min(MAX_TIME, Math.max(this.horizon, t + HORIZON_STEP));
    this._request();
  }

  // ---------- mirror of the simulated world
  _resetMirror() {
    this.inst.clear();
    this.charId = null;
    this.playerId = null;
    this.workspaceId = null;
    this.lightingId = null;
  }

  _applyUntil(t) {
    const ev = this.events;
    let changed = false;
    while (this.applied < ev.length && ev[this.applied][0] <= t) {
      this._apply(ev[this.applied++]);
      changed = true;
    }
    if (changed) this._sync();
  }

  _apply(e) {
    const kind = e[1];
    if (kind === "N") {
      const [, , id, cls, props] = e;
      this.inst.set(id, { id, cls, props: Object.assign({}, props), parent: null });
      if (cls === "Workspace") this.workspaceId = id;
      if (cls === "Lighting") this.lightingId = id;
    } else if (kind === "P") {
      const o = this.inst.get(e[2]);
      if (o) o.props[e[3]] = e[4];
    } else if (kind === "S") {
      const o = this.inst.get(e[2]);
      if (o) Object.assign(o.props, e[3]);
    } else if (kind === "A") {
      const o = this.inst.get(e[2]);
      if (o) o.parent = e[3];
    } else if (kind === "C") {
      this.playerId = e[2];
      this.charId = e[3];
      this._spawn();
    }
  }

  _isUnder(o, ancestorId) {
    let p = o.parent, guard = 0;
    while (p && guard++ < 200) {
      if (p === ancestorId) return true;
      const po = this.inst.get(p);
      p = po ? po.parent : null;
    }
    return false;
  }

  _humanoid() {
    if (!this.charId) return null;
    for (const o of this.inst.values()) if (o.cls === "Humanoid" && o.parent === this.charId) return o;
    return null;
  }

  // Create / update / remove meshes so the 3D scene matches the mirror.
  _sync() {
    const seen = new Set();
    const lightsSeen = new Set();
    for (const o of this.inst.values()) {
      if (!this.workspaceId || !this._isUnder(o, this.workspaceId)) continue;
      if (this.charId && (o.id === this.charId || this._isUnder(o, this.charId))) continue;
      if (PART_CLASSES.has(o.cls)) {
        seen.add(o.id);
        this._updateMesh(o);
      } else if (LIGHT_CLASSES.has(o.cls) && o.props.Enabled !== false) {
        const parent = this.inst.get(o.parent);
        if (parent && PART_CLASSES.has(parent.cls) && lightsSeen.size < 8) {
          lightsSeen.add(o.id);
          this._updateLight(o, parent);
        }
      }
    }
    for (const [id, m] of this.meshes) if (!seen.has(id)) { this.scene.remove(m); m.geometry.dispose(); this.meshes.delete(id); }
    for (const [id, l] of this.lights) if (!lightsSeen.has(id)) { this.scene.remove(l); this.lights.delete(id); }
    this._colliders = null;
    const L = this.lightingId && this.inst.get(this.lightingId);
    if (L) this._updateLighting(L.props);
  }

  _updateMesh(o) {
    const p = o.props;
    const size = p.Size || [4, 1, 2];
    const shape = p.Shape || "Block";
    const key = `${o.cls}|${shape}|${size.join(",")}`;
    let m = this.meshes.get(o.id);
    if (!m || m.userData.key !== key) {
      if (m) { this.scene.remove(m); m.geometry.dispose(); }
      let geo;
      if (shape === "Ball") geo = new THREE.SphereGeometry(Math.min(...size) / 2, 28, 18);
      else if (shape === "Cylinder") { geo = new THREE.CylinderGeometry(Math.min(size[1], size[2]) / 2, Math.min(size[1], size[2]) / 2, size[0], 28); geo.rotateZ(Math.PI / 2); }
      else if (o.cls === "WedgePart" || shape === "Wedge") {
        const [w, h, d] = size;
        const s = new THREE.Shape([new THREE.Vector2(-d / 2, -h / 2), new THREE.Vector2(d / 2, -h / 2), new THREE.Vector2(-d / 2, h / 2)]);
        geo = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
        geo.translate(0, 0, -w / 2); geo.rotateY(Math.PI / 2);
      } else geo = new THREE.BoxGeometry(size[0], size[1], size[2]);
      m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial());
      m.castShadow = true;
      m.receiveShadow = true;
      m.userData = { key, id: o.id };
      this.scene.add(m);
      this.meshes.set(o.id, m);
    }
    const pos = p.Position || [0, 0, 0];
    m.position.set(pos[0], pos[1], pos[2]);
    const ori = p.Orientation || [0, 0, 0];
    m.rotation.set(THREE.MathUtils.degToRad(ori[0]), THREE.MathUtils.degToRad(ori[1]), THREE.MathUtils.degToRad(ori[2]), "YXZ");
    // material
    const mat = m.material;
    const c = p.Color || [0.64, 0.64, 0.65];
    const matName = p.Material || "Plastic";
    const matKey = `${matName}|${c.join(",")}|${p.Transparency}|${p.Reflectance}|${p.Name === "Baseplate"}`;
    if (m.userData.matKey !== matKey) {
      m.userData.matKey = matKey;
      mat.color.setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace);
      const transp = Math.max(0, Math.min(1, p.Transparency || 0));
      mat.transparent = transp > 0 || matName === "Glass" || matName === "ForceField";
      mat.opacity = matName === "Glass" ? Math.min(1 - transp, 0.55) : matName === "ForceField" ? 0.35 * (1 - transp) : 1 - transp;
      mat.depthWrite = mat.opacity > 0.98;
      m.visible = transp < 0.999;
      m.castShadow = transp < 0.5;
      mat.emissive.setRGB(0, 0, 0);
      mat.emissiveIntensity = 1;
      mat.roughness = 0.75; mat.metalness = 0;
      if (matName === "Neon") { mat.emissive.setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace); mat.emissiveIntensity = 1.6; }
      if (matName === "Metal" || matName === "DiamondPlate" || matName === "CorrodedMetal" || matName === "Foil") { mat.metalness = 0.55; mat.roughness = 0.35; }
      if (matName === "Glass" || matName === "Ice" || matName === "SmoothPlastic") mat.roughness = 0.15;
      if (p.Reflectance) mat.roughness = Math.max(0.05, mat.roughness - p.Reflectance);
      let tex = null;
      if (p.Name === "Baseplate") tex = baseplateTex();
      else if (MATERIAL_TEX[matName]) tex = canvasTex(matName, MATERIAL_TEX[matName]);
      if (tex) {
        tex = tex.clone(); tex.needsUpdate = true;
        const rep = p.Name === "Baseplate" ? 4 : matName === "Plastic" ? 1 : 6;
        tex.repeat.set(Math.max(1, Math.max(size[0], size[2]) / rep), Math.max(1, Math.max(size[1], size[2]) / rep));
      }
      if (mat.map) mat.map.dispose();
      mat.map = tex;
      mat.needsUpdate = true;
    }
  }

  _updateLight(o, parent) {
    let l = this.lights.get(o.id);
    if (!l) { l = new THREE.PointLight(0xffffff, 1, 16, 1.2); this.scene.add(l); this.lights.set(o.id, l); }
    const c = o.props.Color || [1, 1, 1];
    l.color.setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace);
    l.intensity = (o.props.Brightness ?? 1) * 18;
    l.distance = (o.props.Range ?? 8) * 1.6;
    const pos = parent.props.Position || [0, 0, 0];
    l.position.set(pos[0], pos[1], pos[2]);
  }

  _updateLighting(p) {
    const t = (((p.ClockTime ?? 14) % 24) + 24) % 24;
    const sunAngle = ((t - 6) / 12) * Math.PI; // 0 at 6:00, PI at 18:00
    const elev = Math.sin(sunAngle);
    const day = Math.max(0, Math.min(1, elev * 3 + 0.25));
    const sky = new THREE.Color(0x0d1633).lerp(new THREE.Color(0x8fd0ff), day);
    if (elev > -0.1 && elev < 0.35) sky.lerp(new THREE.Color(0xff9c6b), (0.35 - Math.abs(elev - 0.1)) * 0.9);
    this.scene.background = sky;
    const br = (p.Brightness ?? 2) / 2;
    this.sun.intensity = 2.4 * day * br + 0.05;
    this.hemi.intensity = (0.35 + 0.85 * day) * Math.min(1.5, br + 0.3);
    this._sunDir = new THREE.Vector3(Math.cos(sunAngle) * 0.8, Math.max(0.15, elev), 0.45).normalize();
    const fogEnd = p.FogEnd ?? 100000;
    this.scene.fog = fogEnd < 2000 ? new THREE.Fog(sky, Math.min(fogEnd * 0.2, 50), fogEnd) : null;
  }

  // ---------- player
  _spawn() {
    let spawn = new THREE.Vector3(0, 0.05, 0);
    for (const o of this.inst.values()) {
      if (o.cls === "SpawnLocation" && this.workspaceId && this._isUnder(o, this.workspaceId)) {
        const p = o.props.Position, s = o.props.Size;
        spawn = new THREE.Vector3(p[0], p[1] + s[1] / 2 + 0.05, p[2]);
        break;
      }
    }
    // When the timeline is replayed after an input, keep the current position instead of teleporting.
    if (this._spawned && !this._respawning) return;
    this._spawned = true;
    this._respawning = false;
    this.dead = false;
    this.player.pos.copy(spawn);
    this.player.vel.set(0, 0, 0);
    this.avatar.rotation.set(0, this.player.yaw, 0);
    this.avatar.traverse((ch) => ch.material && (ch.material.opacity = 1));
    this.msgEl.textContent = "";
    this.touching.clear();
  }

  _colliderList() {
    if (this._colliders) return this._colliders;
    const list = [];
    for (const [id, m] of this.meshes) {
      const o = this.inst.get(id);
      if (!o) continue;
      m.updateMatrixWorld();
      const box = new THREE.Box3().setFromObject(m);
      list.push({ id, box, collide: o.props.CanCollide !== false, touch: o.props.CanTouch !== false });
    }
    return (this._colliders = list);
  }

  _playerBox(pos, shrink = 0) {
    return new THREE.Box3(new THREE.Vector3(pos.x - 1 + shrink, pos.y + 0.02, pos.z - 0.5 + shrink), new THREE.Vector3(pos.x + 1 - shrink, pos.y + 5.2, pos.z + 0.5 - shrink));
  }

  _step(dt) {
    const pl = this.player;
    const hum = this._humanoid();
    const health = hum ? hum.props.Health : 100;
    const maxH = hum ? hum.props.MaxHealth || 100 : 100;
    this.hpBar.style.width = Math.max(0, (health / maxH) * 100) + "%";
    this.hpBar.parentElement.classList.toggle("low", health / maxH < 0.3);

    if (hum && health <= 0 && !this.dead && this._spawned) this._die();
    if (this.dead) {
      this.avatar.rotation.x = Math.max(-Math.PI / 2, this.avatar.rotation.x - dt * 5);
      if (this.clock - this.deadAt > 3 && !this._respawning) { this._respawning = true; this._input("respawn"); }
      return;
    }

    const ws = this.inst.get(this.workspaceId);
    const gravity = ws ? ws.props.Gravity ?? 196.2 : 196.2;
    const speed = hum ? hum.props.WalkSpeed ?? 16 : 16;
    const jump = hum ? hum.props.JumpPower ?? 50 : 50;

    // movement relative to camera
    const k = this.keys;
    let fx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
    let fz = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0);
    const move = new THREE.Vector3(fx, 0, fz);
    if (move.lengthSq() > 0) {
      move.normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), this.cam.yaw);
      pl.yaw = Math.atan2(move.x, move.z);
    }
    pl.vel.x = move.x * speed;
    pl.vel.z = move.z * speed;
    if ((k.Space) && pl.grounded) { pl.vel.y = jump; pl.grounded = false; }
    pl.vel.y -= gravity * dt;

    const cols = this._colliderList().filter((c) => c.collide);
    const tryAxis = (axis, amount) => {
      if (!amount) return;
      pl.pos[axis] += amount;
      const pb = this._playerBox(pl.pos);
      for (const c of cols) {
        if (!pb.intersectsBox(c.box)) continue;
        if (axis === "y") {
          if (amount < 0) { pl.pos.y = c.box.max.y; pl.grounded = true; } else pl.pos.y = c.box.min.y - 5.21;
          pl.vel.y = 0;
        } else {
          // step up small ledges
          if (c.box.max.y - pl.pos.y <= 1.1 && wasGrounded) { pl.pos.y = c.box.max.y + 0.01; continue; }
          pl.pos[axis] -= amount;
          return;
        }
        return;
      }
    };
    const wasGrounded = pl.grounded;
    pl.grounded = false;
    tryAxis("x", pl.vel.x * dt);
    tryAxis("z", pl.vel.z * dt);
    tryAxis("y", pl.vel.y * dt);
    if (!pl.grounded) {
      // grounded check (standing still on something)
      const below = this._playerBox(new THREE.Vector3(pl.pos.x, pl.pos.y - 0.06, pl.pos.z));
      if (pl.vel.y <= 0 && cols.some((c) => below.intersectsBox(c.box))) pl.grounded = true;
    }
    if (pl.pos.y < -80) { this._die(true); return; }

    // touches (only once the player has joined the simulated game)
    if (this.clock < 0.1) return;
    const tb = this._playerBox(pl.pos, -0.08);
    tb.min.y = pl.pos.y - 0.15; // standing on a part counts as touching it
    const now = new Set();
    for (const c of this._colliderList()) if (c.touch && tb.intersectsBox(c.box)) now.add(c.id);
    for (const id of now) if (!this.touching.has(id)) this._input("touch", { part: +id.slice(1) });
    for (const id of this.touching) if (!now.has(id)) this._input("untouch", { part: +id.slice(1) });
    this.touching = now;

    // animate avatar
    const moving = move.lengthSq() > 0;
    pl.walk += dt * (moving ? speed * 0.55 : 0);
    const swing = moving ? Math.sin(pl.walk) * 0.9 : 0;
    const u = this.avatar.userData;
    const air = !pl.grounded ? 0.6 : 0;
    u.armL.rotation.x = swing + air; u.armR.rotation.x = -swing + air;
    u.legL.rotation.x = -swing; u.legR.rotation.x = swing;
    const cur = this.avatar.rotation.y;
    let diff = pl.yaw - cur; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    this.avatar.rotation.y = cur + diff * Math.min(1, dt * 14);
  }

  _die(fell) {
    this.dead = true;
    this.deadAt = this.clock;
    this.msgEl.textContent = fell ? "💀 You fell off the world!" : "💀 You died!";
    if (fell) { this.player.vel.set(0, 0, 0); this._respawning = true; this._input("respawn"); }
  }

  // ---------- clicking and prompts
  _pick(e) {
    const rect = this.view.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const hit = this.raycaster.intersectObjects([...this.meshes.values()].filter((m) => m.visible))[0];
    return hit ? hit.object.userData.id : null;
  }
  _hasChild(id, cls) {
    const o = this.inst.get(id);
    for (const c of this.inst.values()) if (c.cls === cls && (c.parent === id || (o && o.parent && c.parent === o.parent && this.inst.get(o.parent)?.cls === "Model"))) return c;
    return null;
  }
  _hover(e) {
    const id = this._pick(e);
    this.view.style.cursor = id && this._hasChild(id, "ClickDetector") ? "pointer" : "";
  }
  _click(e) {
    const id = this._pick(e);
    if (id && this._hasChild(id, "ClickDetector")) this._input("click", { part: +id.slice(1) });
  }
  _nearPrompt() {
    let best = null, bestD = Infinity;
    for (const o of this.inst.values()) {
      if (o.cls !== "ProximityPrompt" || o.props.Enabled === false) continue;
      const part = this.inst.get(o.parent);
      if (!part || !part.props.Position || !this.meshes.has(part.id)) continue;
      const p = part.props.Position;
      const d = Math.hypot(p[0] - this.player.pos.x, p[1] - (this.player.pos.y + 3), p[2] - this.player.pos.z);
      if (d <= (o.props.MaxActivationDistance ?? 10) && d < bestD) { best = { prompt: o, part }; bestD = d; }
    }
    return best;
  }
  _usePrompt() {
    const n = this._nearPrompt();
    if (n && !this.dead) this._input("prompt", { part: +n.part.id.slice(1) });
  }

  // ---------- frame loop
  _frame(now) {
    this._raf = requestAnimationFrame(this._frame);
    const dt = Math.min(0.05, (now - this._last) / 1000);
    this._last = now;
    if (this.running) {
      this.clock += dt;
      if (this.clock > MAX_TIME) { this.running = false; this.msgEl.textContent = "⏸ 10 minute limit - press ↻ to restart"; }
      if (this.clock > this.horizon - 8 && this.horizon < MAX_TIME && this._extending !== this.horizon) {
        this._extending = this.horizon;
        this.horizon = Math.min(MAX_TIME, this.horizon + HORIZON_STEP);
        this._request();
      }
      this._applyUntil(this.clock);
      this._step(dt);
      // output lines up to now
      const out = [];
      for (let i = 0; i < this.applied; i++) { const e = this.events[i]; if (e[1] === "O") out.push({ kind: e[2], text: e[3], hint: e[4], t: e[0] }); }
      if (out.length !== this.lastOutputCount) { this.lastOutputCount = out.length; this.opts.onOutput && this.opts.onOutput(out); }
      const n = this._nearPrompt();
      this.promptEl.innerHTML = n ? `<b>E</b> ${n.prompt.props.ActionText || "Interact"}${n.prompt.props.ObjectText ? `<small>${n.prompt.props.ObjectText}</small>` : ""}` : "";
      this.promptEl.style.display = n ? "" : "none";
      const mm = Math.floor(this.clock / 60), ss = Math.floor(this.clock % 60);
      this.timeEl.textContent = `${mm}:${String(ss).padStart(2, "0")}`;
    }
    // camera
    const pl = this.player;
    this.avatar.position.copy(pl.pos);
    const target = pl.pos.clone().add(new THREE.Vector3(0, 4.5, 0));
    const c = this.cam;
    const off = new THREE.Vector3(Math.sin(c.yaw) * Math.cos(c.pitch), Math.sin(c.pitch), Math.cos(c.yaw) * Math.cos(c.pitch)).multiplyScalar(c.dist);
    this.camera.position.copy(target).add(off);
    this.camera.lookAt(target);
    const sd = this._sunDir || new THREE.Vector3(0.5, 1, 0.4).normalize();
    this.sun.position.copy(pl.pos).add(sd.clone().multiplyScalar(150));
    this.sun.target.position.copy(pl.pos);
    this.renderer.render(this.scene, this.camera);
  }
}

window.Playground = Playground;
window.dispatchEvent(new Event("playground-ready"));

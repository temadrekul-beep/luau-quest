"use strict";
/* Working device screens for the Big Chief Duo V3 and the Muha Meds, ported from the
   user's Roblox place ("decall building and custom prompt test"):
     ReplicatedStorage.BigChief.DuoScreen + ShopItems."Royal Chief Duo V3".DuoServer
     StarterPlayerScripts.MuhaScreens
   Same rules, timings and layout (1000 x 1000 canvas), drawn as SVG instead of SurfaceGuis. */

const DEVICES = (() => {
  const now = () => performance.now() / 1000;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const mixHex = (a, b, t) => {
    const pa = a.match(/\w\w/g).map((h) => parseInt(h, 16)), pb = b.match(/\w\w/g).map((h) => parseInt(h, 16));
    return "#" + pa.map((v, i) => Math.round(lerp(v, pb[i], t)).toString(16).padStart(2, "0")).join("");
  };

  // ================================================================== BIG CHIEF DUO V3
  const GOLD = "#e8b654", GOLD_L = "#ffe296", GOLD_D = "#b07828", RED = "#e84034", WHITE = "#ececec";
  const PREHEAT = 10, BOOT = 1.4, HIT_MAX = 10, CUTOFF = 1.0;
  const SEG = { "0": "1111110", "1": "0110000", "2": "1101101", "3": "1111001", "4": "0110011", "5": "1011011", "6": "1011111", "7": "1110000", "8": "1111111", "9": "1111011", " ": "0000000" };

  function newDuo() {
    return { film: true, power: false, mode: "DUO", pulse: false, boost: false, oilL: 1, oilR: 1, battery: 1 };
  }

  class Duo {
    get oilLeft() { const s = this.s; return s.mode === "L" ? s.oilL : s.mode === "R" ? s.oilR : (s.oilL + s.oilR) / 2; }
    constructor(saved, onSave) {
      this.s = Object.assign(newDuo(), saved || {});
      this.onSave = onSave;
      this.clicks = 0; this.clickT = null;
      this.bootUntil = 0; this.preheatUntil = 0;
      this.hitStart = null; this.lastHit = null; this.blinkerUntil = 0;
      this.pops = {}; this.offAt = null; this.wasOn = this.s.power;
      this.flavors = { L: { name: "Berry Colada", strain: "Indica", icon: "☼" }, R: { name: "Pineapple Whip", strain: "Sativa", icon: "⚖" } };
    }
    save() { this.onSave && this.onSave(this.s); }
    get booting() { return now() < this.bootUntil; }
    // The button: clicks within 0.45 s count as one press of N clicks.
    click() {
      this.clicks++;
      clearTimeout(this.clickT);
      this.clickT = setTimeout(() => { const n = Math.min(this.clicks, 5); this.clicks = 0; this.press(n); }, 450);
    }
    press(n) {
      const s = this.s;
      if (this.booting) return;
      if (s.film) { s.film = false; this.save(); return; } // first click peels the film
      if (n === 5) {
        if (s.power) { s.power = false; this.preheatUntil = 0; this.endHit(); }
        else { this.bootUntil = now() + BOOT; setTimeout(() => { s.power = true; this.save(); }, BOOT * 1000); }
        this.save();
        return;
      }
      if (!s.power) return;
      const t = now();
      if (n === 1) { s.mode = { DUO: "L", L: "R", R: "DUO" }[s.mode] || "DUO"; this.pops.center = t; }
      else if (n === 2) { s.pulse = !s.pulse; this.pops.pulse = t; }
      else if (n === 3) { s.boost = !s.boost; this.pops.boost = t; }
      else if (n === 4) { this.preheatUntil = t + PREHEAT; }
      this.save();
    }
    canHit() { const s = this.s; return s.power && !this.booting && s.battery > 0 && (s.mode === "L" ? s.oilL : s.mode === "R" ? s.oilR : s.oilL + s.oilR) > 0; }
    startHit() { if (!this.canHit() || this.hitStart) return false; this.hitStart = now(); this.preheatUntil = 0; this.cutoff = false; return true; }
    endHit() {
      if (!this.hitStart) return 0;
      const held = now() - this.hitStart;
      const left = HIT_MAX - held;
      if (left < 0.35) this.blinkerUntil = now() + 1.4; // a full blinker flashes 0.0 afterwards
      this.hitStart = null;
      this.save();
      return Math.min(held, HIT_MAX + CUTOFF);
    }
    // Called every frame: drains oil/battery while hitting, auto cut-off. Returns true if the hit was cut off.
    tick(dt) {
      if (!this.hitStart) return false;
      const s = this.s;
      const rate = 0.0045 * (s.boost ? 1.6 : 1) * dt;
      if (s.mode === "L") s.oilL = Math.max(0, s.oilL - rate);
      else if (s.mode === "R") s.oilR = Math.max(0, s.oilR - rate);
      else { s.oilL = Math.max(0, s.oilL - rate / 2); s.oilR = Math.max(0, s.oilR - rate / 2); }
      s.battery = Math.max(0, s.battery - 0.0016 * dt * (s.boost ? 1.5 : 1));
      if (now() - this.hitStart >= HIT_MAX + CUTOFF || !this.canHit()) return true;
      return false;
    }
    refill() { Object.assign(this.s, { oilL: 1, oilR: 1, battery: 1 }); this.save(); }

    svg(opts = {}) {
      const s = this.s, t = now();
      const booting = this.booting;
      const on = s.power || booting;
      if (!on) { if (this.wasOn) this.offAt = t; } else this.offAt = null;
      this.wasOn = on;
      let fade = 0;
      if (!on) { fade = this.offAt ? clamp((t - this.offAt) / 0.35, 0, 1) : 1; }
      const all = booting;
      const hitLeft = this.hitStart ? HIT_MAX - (t - this.hitStart) : null;
      const inhaling = !!this.hitStart;
      const preheat = Math.max(0, this.preheatUntil - t);
      const preheating = preheat > 0 && !all && on;
      let leftOn = all || s.mode !== "R", rightOn = all || s.mode !== "L";
      if (s.pulse && inhaling && s.mode === "DUO" && !all) { const side = Math.floor(t * 2) % 2 ? "R" : "L"; leftOn = side === "L"; rightOn = side === "R"; }
      const dim = (b) => (b ? 1 : 0.18);
      const popScale = (k) => { const p = this.pops[k]; if (!p) return 1; const f = (t - p) / 0.32; if (f >= 1) return 1; const back = 1 + 2.70158 * Math.pow(f - 1, 3) + 1.70158 * Math.pow(f - 1, 2); return 1.22 - 0.22 * back; };
      const scaleAt = (k, x, y) => { const sc = popScale(k); return sc === 1 ? "" : `transform="translate(${x} ${y}) scale(${sc}) translate(${-x} ${-y})"`; };

      // readout
      let digits = "", dColor = WHITE, dot = false, dotColor = WHITE;
      if (all) { digits = "888"; dot = true; }
      else if (hitLeft !== null && hitLeft <= 0) { const lit = Math.floor(t * 6) % 2 === 0; digits = lit ? "00" : ""; dColor = dotColor = RED; dot = lit; }
      else if (hitLeft !== null) { dColor = dotColor = hitLeft <= 3 ? RED : WHITE; digits = String(clamp(Math.ceil(hitLeft * 10), 0, 999)).padStart(2, "0"); dot = true; }
      else if (t < this.blinkerUntil) { const lit = Math.floor(t * 6) % 2 === 0; digits = lit ? "00" : ""; dColor = dotColor = RED; dot = lit; }
      else if (preheating) { digits = String(Math.ceil(preheat)); dColor = RED; }
      else { const oil = s.mode === "L" ? s.oilL : s.mode === "R" ? s.oilR : (s.oilL + s.oilR) / 2; digits = String(clamp(Math.round(oil * 100), 0, 100)); }
      digits = digits.padStart(3, " ").slice(-3);
      const seg = (x, y, w, h, th, ch, col) => {
        const p = SEG[ch] || SEG[" "], half = h / 2;
        const bars = [[th, 0, w - 2 * th, th], [w - th, th, th, half - th * 1.5], [w - th, half + th / 2, th, half - th * 1.5], [th, h - th, w - 2 * th, th], [0, half + th / 2, th, half - th * 1.5], [0, th, th, half - th * 1.5], [th, half - th / 2, w - 2 * th, th]];
        return bars.map((b, i) => `<rect x="${x + b[0]}" y="${y + b[1]}" width="${b[2]}" height="${b[3]}" rx="${th / 2}" fill="${col}" opacity="${p[i] === "1" ? 1 : 0.07}"/>`).join("");
      };
      const level = all ? 1 : s.battery;
      const nb = clamp(Math.ceil(level * 4), 0, 4);
      const lowBlink = level < 0.15 && Math.floor(t * 2) % 2 === 0;
      const arrowsRot = inhaling && !all ? (t * (s.boost ? 420 : 260)) % 360 : 0;
      const fl = this.flavors;
      const two = (name) => { const i = name.indexOf(" "); return i < 0 ? [name, ""] : [name.slice(0, i), name.slice(i + 1)]; };
      const [l1, l2] = two(fl.L.name.toUpperCase()), [r1, r2] = two(fl.R.name.toUpperCase());
      const logo = (y, size) => `<text x="500" y="${y}" font-size="${size}" text-anchor="middle" font-family="Bodoni MT,Didot,Georgia,serif" font-weight="700" fill="url(#dcGold)" stroke="#5a340e" stroke-width="2"><tspan font-size="${size * 1.32}">R</tspan>OYAL <tspan font-size="${size * 1.32}">C</tspan>HIEF</text>
        ${[[130, y - size * 0.32], [870, y - size * 0.32]].map(([x, yy]) => `<path d="M${x} ${yy - 22} L${x + 5} ${yy - 5} L${x + 22} ${yy} L${x + 5} ${yy + 5} L${x} ${yy + 22} L${x - 5} ${yy + 5} L${x - 22} ${yy} L${x - 5} ${yy - 5} Z" fill="${GOLD_L}"/>`).join("")}`;
      const badge = `<rect x="345" y="822" width="310" height="96" rx="48" fill="#0a0a0a" stroke="#969696" stroke-width="5"/><text x="500" y="890" font-size="56" text-anchor="middle" fill="${WHITE}" font-family="Arial Black,Arial" font-weight="900">DUO V3</text>`;
      const feathers = [-3, -2, -1, 0, 1, 2, 3].map((i) => `<rect x="490" y="${410 + Math.abs(i) * 5}" width="20" height="${78 - Math.abs(i) * 5}" rx="10" fill="none" stroke="${GOLD}" stroke-width="4" transform="rotate(${i * 17} 500 488)"/>`).join("");
      const display = `<g opacity="${1 - fade}">
        ${logo(170, 92)}
        <g opacity="${dim(leftOn)}"><text x="160" y="320" font-size="62" text-anchor="middle" fill="${RED}">${fl.L.icon}</text><text x="160" y="362" font-size="32" text-anchor="middle" fill="${RED}" font-family="Arial Black,Arial" font-weight="900">${fl.L.strain.toUpperCase()}</text>
          <text x="185" y="455" font-size="44" text-anchor="middle" fill="${RED}" font-family="Arial Black,Arial" font-weight="900">${l1}</text><text x="185" y="505" font-size="44" text-anchor="middle" fill="${RED}" font-family="Arial Black,Arial" font-weight="900">${l2}</text></g>
        <g opacity="${dim(rightOn)}"><text x="840" y="320" font-size="62" text-anchor="middle" fill="${RED}">${fl.R.icon}</text><text x="840" y="362" font-size="32" text-anchor="middle" fill="${RED}" font-family="Arial Black,Arial" font-weight="900">${fl.R.strain.toUpperCase()}</text>
          <text x="820" y="455" font-size="44" text-anchor="middle" fill="${RED}" font-family="Arial Black,Arial" font-weight="900">${r1}</text><text x="820" y="505" font-size="44" text-anchor="middle" fill="${RED}" font-family="Arial Black,Arial" font-weight="900">${r2}</text></g>
        ${preheating ? `<text x="500" y="330" font-size="84" text-anchor="middle" fill="${RED}" font-family="Arial Black,Arial" font-weight="900" opacity="${Math.floor(t * 2.5) % 2 === 0 ? 1 : 0.4}">PREHEAT</text>`
          : `<text x="500" y="335" font-size="96" text-anchor="middle" fill="url(#dcGold)" font-family="Arial Black,Arial" font-weight="900" ${scaleAt("center", 500, 300)}>${all || s.mode === "DUO" ? "DUO" : s.mode === "L" ? "LEFT" : "RIGHT"}</text>`}
        ${all || s.pulse || s.boost ? `<text x="415" y="388" font-size="36" text-anchor="middle" fill="${GOLD}" font-family="Arial Black,Arial" font-weight="900" opacity="${dim(all || s.pulse)}" ${scaleAt("pulse", 415, 375)}>PULSE</text>
          <text x="585" y="388" font-size="36" text-anchor="middle" fill="${GOLD}" font-family="Arial Black,Arial" font-weight="900" opacity="${dim(all || s.boost)}" ${scaleAt("boost", 585, 375)}>BOOST</text>` : ""}
        <g transform="rotate(${arrowsRot} 500 500)"><circle cx="500" cy="500" r="100" fill="none" stroke="${GOLD}" stroke-width="9" stroke-dasharray="250 63" />
          <path d="M572 425 l22 -6 l-4 22 Z M428 575 l-22 6 l4 -22 Z" fill="${GOLD}"/></g>
        ${feathers}<rect x="470" y="522" width="60" height="16" rx="8" fill="none" stroke="${GOLD}" stroke-width="4"/><rect x="473" y="534" width="54" height="52" rx="24" fill="none" stroke="${GOLD}" stroke-width="4"/>
        ${seg(112, 630, 72, 128, 13, digits[0], dColor)}${seg(204, 630, 72, 128, 13, digits[1], dColor)}${seg(296, 630, 72, 128, 13, digits[2], dColor)}
        ${dot ? `<circle cx="286" cy="751" r="7" fill="${dotColor}"/>` : ""}
        <g opacity="${level <= 0 && Math.floor(t * 2) % 2 === 0 ? 0 : 1}"><rect x="700" y="652" width="156" height="84" rx="12" fill="none" stroke="${WHITE}" stroke-width="7"/><rect x="860" y="678" width="12" height="32" rx="4" fill="${WHITE}"/>
          ${[0, 1, 2, 3].map((i) => (i < nb && !(lowBlink && i === nb - 1) ? `<rect x="${716 + i * 34}" y="667" width="24" height="54" rx="4" fill="${WHITE}"/>` : "")).join("")}</g>
      </g>`;
      const film = s.film ? `<g><rect width="1000" height="1000" rx="112" fill="#0e0c0a"/>${logo(190, 84)}
        <text x="500" y="300" font-size="58" text-anchor="middle" fill="${WHITE}" font-family="Arial Black,Arial" font-weight="900">READ BEFORE USE</text>
        ${["Device On/Off: 5 CLICKS", "Toggle Flavors: 1 CLICK (L/R/DUO)", "Duo Pulse: 2 CLICKS", "Duo Boost: 3 CLICKS (Enter/Exit)", "Preheat: 4 CLICKS"].map((l, i) => `<text x="500" y="${385 + i * 64}" font-size="40" text-anchor="middle" fill="${WHITE}" font-family="Arial">${l}</text>`).join("")}
        <text x="500" y="715" font-size="36" text-anchor="middle" fill="${WHITE}" font-family="Arial" font-style="italic">Duo Pulse &amp; Duo Boost can be combined!</text></g>` : "";
      const defs = opts.noDefs ? "" : `<defs><linearGradient id="dcGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${GOLD_L}"/><stop offset=".5" stop-color="${GOLD}"/><stop offset="1" stop-color="${GOLD_D}"/></linearGradient></defs>`;
      return `${defs}<rect width="1000" height="1000" rx="112" fill="#060608" stroke="#28241e" stroke-width="6"/>${display}${badge}${film}
        <path d="M0 112 Q0 0 112 0 L560 0 L180 1000 L112 1000 Q0 1000 0 888 Z" fill="#fff" opacity=".07"/>`;
    }
  }

  // ================================================================== MUHA MEDS
  const M_WHITE = "e8eaee", M_BLUE = "34acff", S_BLUE = "4680ff";
  const BAR_COLORS = ["#c6ec62", "#c6ec62", "#ece45a", "#f03c30", "#f03c30"];
  const TICK_FIRST = 0.3, TICK_STEP = 0.4, DRAIN_STEP = 0.06, IDLE = 30, DIM_DURING_PUFF = 0.8, PULL_MAX = 6;

  class Muha {
    constructor(saved, onSave) {
      this.s = Object.assign({ battery: 1 }, saved || {});
      this.onSave = onSave;
      this.puffStart = null; this.puffEnd = null; this.warnAt = null; this.warnCount = 0;
      this.alpha = 0; this.on = false; this.wakeAt = 0; this._lastT = now();
    }
    save() { this.onSave && this.onSave(this.s); }
    startHit() {
      const t = now();
      if (this.s.battery <= 0) { this.warnAt = t; this.warnCount = 10; return false; } // flat: blinks 10 times, won't fire
      if (this.s.battery < 0.1) { this.warnAt = t; this.warnCount = 4; }
      this.puffStart = t; this.puffEnd = null; this.cutoff = false;
      return true;
    }
    endHit() {
      if (this.puffStart === null || this.puffEnd !== null) return 0;
      this.puffEnd = now();
      this.save();
      return this.puffEnd - this.puffStart;
    }
    get pulling() { return this.puffStart !== null && this.puffEnd === null; }
    tick(dt) {
      if (!this.pulling) return false;
      this.s.battery = Math.max(0, this.s.battery - 0.004 * dt);
      return now() - this.puffStart >= PULL_MAX || this.s.battery <= 0;
    }
    refill() { this.s.battery = 1; this.save(); }
    target(t) {
      const s = { on: false, level: 0, puff: 0, warning: false, flat: false, blinkLow: false };
      if (this.warnAt !== null && t - this.warnAt < this.warnCount * 0.24) {
        s.on = true; s.warning = true; s.flat = this.warnCount >= 10; s.blinkLow = Math.floor((t - this.warnAt) / 0.12) % 2 === 1;
      }
      if (this.puffStart === null) return s;
      if (this.pulling) { s.on = true; s.level = clamp((t - this.puffStart - TICK_FIRST) / TICK_STEP + 1, 0, 11); s.puff = 1; return s; }
      const drawn = Math.max(0, this.puffEnd - this.puffStart);
      const released = clamp((drawn - TICK_FIRST) / TICK_STEP + 1, 0, 11);
      const since = t - this.puffEnd;
      if (since < IDLE || s.on) {
        s.on = true;
        s.level = Math.max(0, released - since / DRAIN_STEP);
        s.puff = clamp(1 - (since - released * DRAIN_STEP) / 0.3, 0, 1);
      }
      return s;
    }
    svg() {
      const t = now(), dt = Math.min(0.1, t - this._lastT); this._lastT = t;
      const s = this.target(t);
      if (s.on && !this.on) this.wakeAt = t;
      this.on = s.on;
      const goal = s.on ? 1 : 0;
      this.alpha = lerp(this.alpha, goal, Math.min(1, dt * (s.on ? 14 : 6)));
      if (Math.abs(this.alpha - goal) < 0.01) this.alpha = goal;
      const a = this.alpha;
      const bezel = `<circle cx="500" cy="500" r="480" fill="none" stroke="url(#mhBezel)" stroke-width="18"/>`;
      const defs = `<defs><linearGradient id="mhBezel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe488"/><stop offset=".45" stop-color="#d6ac3e"/><stop offset=".7" stop-color="#8c681e"/><stop offset="1" stop-color="#f0cc6e"/></linearGradient>
        <linearGradient id="mhMono" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffee6e"/><stop offset=".5" stop-color="#ffb834"/><stop offset="1" stop-color="#ff6024"/></linearGradient>
        <radialGradient id="mhGlow"><stop offset="0" stop-color="#ff8c28" stop-opacity=".9"/><stop offset="1" stop-color="#ff8c28" stop-opacity="0"/></radialGradient></defs>`;
      const glass = `<circle cx="500" cy="500" r="472" fill="#030304"/>`;
      if (a <= 0) return defs + glass + bezel;
      const woke = t - this.wakeAt;
      const showLogo = a * (s.flat ? 0 : clamp(woke / 0.15, 0, 1));
      const showBattery = a * clamp((woke - 0.12) / 0.15, 0, 1);
      const showDial = a * (s.flat ? 0 : clamp((woke - 0.25) / 0.2, 0, 1));
      let ticks = "";
      for (let i = 0; i <= 10; i++) {
        const angle = 135 + 27 * i;
        const fill = clamp(s.level - i, 0, 1);
        const unlit = lerp(0, DIM_DURING_PUFF, s.puff);
        const op = (1 - lerp(unlit, 0, fill)) * showDial;
        const col = mixHex(M_WHITE, M_BLUE, fill);
        const rad = (angle * Math.PI) / 180;
        const v = i * 0.5;
        ticks += `<g transform="rotate(${angle} 500 500)" opacity="${op}"><path d="M440 62 Q500 52 560 62" stroke="${col}" stroke-width="22" fill="none" stroke-linecap="round"/><rect x="491" y="62" width="18" height="52" rx="6" fill="${col}"/></g>
          <text x="${500 + Math.sin(rad) * 336}" y="${500 - Math.cos(rad) * 336 + 17}" font-size="47" text-anchor="middle" fill="${col}" opacity="${op}" font-family="Merriweather,Georgia,serif" font-weight="700">${v === Math.floor(v) ? v : v.toFixed(1)}</text>`;
      }
      const lit = this.s.battery <= 0 ? 0 : clamp(Math.ceil(this.s.battery * 5 - 1e-6), 1, 5);
      const low = this.s.battery < 0.1;
      let bars = "";
      [-152, -83, -14, 55, 124].forEach((y, idx) => {
        const fromBottom = 5 - idx;
        let on = fromBottom <= lit;
        if (fromBottom === 1) { if (s.warning) on = s.blinkLow; else if (low) on = Math.floor(t / 0.3) % 2 === 0; }
        bars += `<rect x="${746 - 42}" y="${500 + y - 15}" width="84" height="30" rx="4" fill="${BAR_COLORS[idx]}" opacity="${on ? showBattery : 0}"/>`;
      });
      const sCol = mixHex(M_WHITE, S_BLUE, s.puff);
      return defs + glass + `<g>
        <circle cx="488" cy="514" r="270" fill="url(#mhGlow)" opacity="${showLogo * lerp(0.22, 0.5, s.puff) * 1.4}"/>
        <g opacity="${showLogo}" font-family="Georgia,serif" font-weight="700" text-anchor="middle" fill="url(#mhMono)">
          <text x="488" y="590" font-size="230">M</text><text x="488" y="590" font-size="230" transform="rotate(180 488 514)" opacity=".85">M</text></g>
        <text x="496" y="300" font-size="66" text-anchor="middle" fill="${sCol}" opacity="${showLogo}" font-family="Merriweather,Georgia,serif" font-weight="700">S</text>
        ${ticks}${bars}
        <text x="860" y="360" font-size="30" fill="${BAR_COLORS[0]}" opacity="${showBattery}" font-family="Georgia,serif" font-weight="700">100%</text>
        <text x="844" y="636" font-size="30" fill="${BAR_COLORS[4]}" opacity="${showBattery}" font-family="Georgia,serif" font-weight="700">0%</text>
        <path d="M884 428 L852 500 L874 500 L862 560 L904 478 L880 478 L894 428 Z" fill="#2256ff" opacity="${showBattery}"/>
      </g>` + bezel;
    }
  }

  // ================================================================== panel next to the mascot
  // Shows the live screen big, with the device's real controls, and makes the mascot hit it.
  const devices = {};
  function get(kind, store) {
    if (!devices[kind]) devices[kind] = kind === "bigchief" ? new Duo(store.load(kind), (s) => store.save(kind, s)) : new Muha(store.load(kind), (s) => store.save(kind, s));
    return devices[kind];
  }

  // Small live screens on the device in the mascot's hand (nested <svg>s).
  function miniScreen(kind) {
    const d = devices[kind];
    if (!d) return null;
    if (kind === "bigchief") return `<svg x="-10.5" y="-34.5" width="21" height="27" viewBox="0 0 1000 1000" preserveAspectRatio="none">${d.svg({ noDefs: false })}</svg>`;
    if (kind === "muha") return `<svg x="-5.2" y="-12.7" width="10.4" height="10.4" viewBox="0 0 1000 1000">${d.svg()}</svg>`;
    return null;
  }

  // The live screen next to the mascot. No controls: Lu works the device himself (see app.js brain).
  function panel(host, view, kind, store) {
    const d = get(kind, store);
    host.innerHTML = `<div class="dev ${kind === "bigchief" ? "duo" : "muha"}"><svg class="dev-screen" viewBox="0 0 1000 1000"></svg></div>`;
    const screen = host.querySelector(".dev-screen");
    let raf, lastT = now(), miniT = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const t = now(), dt = Math.min(0.1, t - lastT); lastT = t;
      if (d.tick(dt)) d.cutoff = true; // the device cut the hit off; the brain notices and lets go
      screen.innerHTML = d.svg();
      miniT -= dt;
      if (miniT <= 0 && !view.destroyed) { miniT = 0.1; view.refreshHeld && view.refreshHeld(); }
    };
    loop();
    return { device: d, destroy() { cancelAnimationFrame(raf); } };
  }

  return { panel, miniScreen, get, Duo, Muha };
})();

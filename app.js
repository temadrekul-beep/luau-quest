"use strict";
/* Luau Quest front-end. Plain JS, no build step.
   Screens: home (learn path / profile), lesson, lesson-complete, out-of-hearts. */

const app = document.getElementById("app");

// ---------------------------------------------------------------- helpers
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const todayStr = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const dayOffset = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return todayStr(d); };
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const KW = new Set("and break do else elseif end false for function if in local nil not or repeat return then true until while continue".split(" "));
const BI = new Set("print warn game workspace script Instance Vector3 Color3 Enum task math string table typeof tostring tonumber pairs ipairs wait TweenInfo require".split(" "));
function highlight(code) {
  const re = /(--\[(=*)\[[\s\S]*?\]\2\]|--[^\n]*)|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|`(?:\\.|[^`\\])*`?|\[(=*)\[[\s\S]*?\]\4\])|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)/g;
  let out = "", last = 0, m;
  while ((m = re.exec(code))) {
    out += esc(code.slice(last, m.index));
    const t = m[0];
    if (m[1]) out += `<span class="t-com">${esc(t)}</span>`;
    else if (m[3]) out += `<span class="t-str">${esc(t)}</span>`;
    else if (m[5]) out += `<span class="t-num">${t}</span>`;
    else if (m[6]) out += KW.has(t) ? `<span class="t-kw">${t}</span>` : BI.has(t) ? `<span class="t-bi">${t}</span>` : t;
    last = re.lastIndex;
  }
  return out + esc(code.slice(last));
}

// Tiny markdown: paragraphs, "- " lists, ```code```, `inline`, **bold**.
function md(text) {
  if (!text) return "";
  const blocks = String(text).trim().split(/\n```\n?|```\n?/);
  let html = "";
  blocks.forEach((chunk, i) => {
    if (i % 2 === 1) { html += `<div class="codeblock">${highlight(chunk.replace(/\n$/, ""))}</div>`; return; }
    for (const para of chunk.split(/\n\s*\n/)) {
      const p = para.trim();
      if (!p) continue;
      const inline = (s) => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
      const lines = p.split("\n");
      if (lines.every((l) => /^\s*- /.test(l))) html += "<ul>" + lines.map((l) => `<li>${inline(l.replace(/^\s*- /, ""))}</li>`).join("") + "</ul>";
      else html += `<p>${inline(p).replace(/\n/g, "<br>")}</p>`;
    }
  });
  return html;
}

// ---------------------------------------------------------------- sound
const sfx = (() => {
  let ctx = null;
  const play = (notes, dur = 0.09, type = "sine", vol = 0.07) => {
    if (!progress || progress.sound === false) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      notes.forEach((f, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * dur;
        o.type = type; o.frequency.value = f;
        g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 1.6);
        o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur * 1.7);
      });
    } catch (e) { /* audio is optional */ }
  };
  return {
    correct: () => play([784, 1047], 0.08, "triangle", 0.09),
    wrong: () => play([233, 196], 0.12, "sawtooth", 0.035),
    complete: () => play([523, 659, 784, 1047, 1319], 0.09, "triangle", 0.09),
    click: () => play([600], 0.03, "sine", 0.03),
  };
})();

// ---------------------------------------------------------------- backend bridge
// In the desktop app pywebview injects window.pywebview.api. With `python main.py --serve`
// the same calls go over HTTP so the UI can be developed in a normal browser.
// Three ways to run: the desktop app (pywebview + Python), the dev server (python main.py --serve,
// open with ?dev), and the website (everything in the browser: Luau web build + localStorage).
const appMode = () =>
  window.pywebview && window.pywebview.api ? "desktop" : new URLSearchParams(location.search).has("dev") ? "dev" : "web";
const api = {
  async call(name, ...args) {
    const mode = appMode();
    if (mode === "desktop") return window.pywebview.api[name](...args);
    if (mode === "dev") {
      const r = await fetch("/api/" + name, { method: "POST", body: JSON.stringify(args) });
      return r.json();
    }
    switch (name) {
      case "load_progress": return JSON.parse(localStorage.getItem("lq-progress") || "null");
      case "save_progress": localStorage.setItem("lq-progress", JSON.stringify(args[0])); return true;
      case "load_sync_config": return JSON.parse(localStorage.getItem("lq-sync") || "null");
      case "save_sync_config": if (args[0]) localStorage.setItem("lq-sync", JSON.stringify(args[0])); else localStorage.removeItem("lq-sync"); return true;
      case "run_code": return LuauRuntime.runCode(...args);
      case "run_world": return LuauRuntime.runWorld(...args);
    }
  },
};

// ---------------------------------------------------------------- course + progress
const UNITS = COURSE.units;
const ALL = [];
// Lessons are written with 4-space indents; the editor uses tabs.
const tabify = (s) => (typeof s === "string" ? s.replace(/^(?: {4})+/gm, (m) => "	".repeat(m.length / 4)) : s);
UNITS.forEach((u) => u.lessons.forEach((l) => l.steps.forEach((st) => {
  for (const k of ["code", "starter", "solution"]) st[k] = tabify(st[k]);
  for (const k of ["lines", "extra"]) if (st[k]) st[k] = st[k].map(tabify);
})));
UNITS.forEach((u, ui) => u.lessons.forEach((l, li) => ALL.push(Object.assign({}, l, { unit: u, ui, li, idx: ALL.length }))));

let progress = null;
const newProgress = () => ({
  version: 1, xp: 0, completed: {}, streak: { count: 0, last: null }, history: {}, dailyGoal: 20, perfect: 0, sound: true,
  coins: 100, owned: ["lighter"], equip: { personality: "chill" }, mascot: {},
});
const save = () => {
  progress.updatedAt = Date.now();
  Sync.schedulePush(progress);
  return api.call("save_progress", progress).catch(() => {});
};
const isDone = (l) => !!progress.completed[l.id];
const isUnlocked = (i) => i === 0 || isDone(ALL[i - 1]) || isDone(ALL[i]);
const currentIdx = () => { const i = ALL.findIndex((l) => !isDone(l)); return i === -1 ? null : i; };
const todayXp = () => progress.history[todayStr()] || 0;
function streakNow() {
  const s = progress.streak;
  return s.last === todayStr() || s.last === dayOffset(-1) ? s.count : 0;
}

// ---------------------------------------------------------------- HOME
let view = "learn";
let openPopover = null;

function renderHome() {
  document.onkeydown = null;
  clearMascots();
  const streak = streakNow();
  const doneCount = ALL.filter(isDone).length;
  app.innerHTML = `
  <div class="home">
    <aside class="sidebar">
      <div class="logo"><span class="cube"></span>luau quest</div>
      <div class="nav-item ${view === "learn" ? "active" : ""}" data-view="learn"><span class="ico">🏠</span>Learn</div>
      <div class="nav-item ${view === "shop" ? "active" : ""}" data-view="shop"><span class="ico">🛒</span>Shop</div>
      <div class="nav-item ${view === "profile" ? "active" : ""}" data-view="profile"><span class="ico">👤</span>Profile</div>
      <div class="nav-item soon"><span class="ico">🎯</span>Practice<span class="tag">SOON</span></div>
      <div class="nav-item soon"><span class="ico">🧊</span>Modeling<span class="tag">SOON</span></div>
    </aside>
    <main class="main-col" id="mainCol"><div class="inner" id="mainInner"></div></main>
    <aside class="side-col">
      <div class="stat-row">
        <div class="stat-chip streak ${streak ? "" : "off"}" title="Day streak"><span class="e">🔥</span>${streak}</div>
        <div class="stat-chip xp" title="Total XP"><span class="e">⚡</span>${progress.xp}</div>
        <div class="stat-chip coins" title="Coins - spend them in the Shop"><span class="e">🪙</span><span id="coinCount">${progress.coins}</span></div>
      </div>
      ${view === "shop" ? "" : `<div class="card mascot-card"><div id="homeMascot"></div><div id="homeDev"></div></div>`}
      <div class="card">
        <h3>Daily Goal</h3>
        <p>Earn ${progress.dailyGoal} XP today</p>
        <div class="goal-bar"><div class="bar"><i style="width:${Math.min(100, (todayXp() / progress.dailyGoal) * 100)}%"></i></div>
        <span class="n">${Math.min(todayXp(), progress.dailyGoal)}/${progress.dailyGoal}</span></div>
      </div>
      <div class="card">
        <h3>${streak ? `🔥 ${streak} day streak!` : "Start a streak"}</h3>
        <p>${streak ? (progress.streak.last === todayStr() ? "You've practised today. See you tomorrow!" : "Do a lesson today to keep your streak going.") : "Finish a lesson every day to build a streak."}</p>
      </div>
      <div class="card">
        <h3>💡 Tip</h3>
        <p>In code challenges, press <b>Ctrl + Enter</b> to check your code. Running it first with <b>Run</b> is free - experiment!</p>
      </div>
    </aside>
  </div>`;
  app.querySelectorAll(".nav-item[data-view]").forEach((n) => (n.onclick = () => { view = n.dataset.view; renderHome(); }));
  if (view === "learn") renderPath(); else if (view === "shop") renderShop(); else renderProfile();
  const hm = document.getElementById("homeMascot");
  if (hm) {
    const v = addMascot(hm, { size: 200 });
    startBrain(v, document.getElementById("homeDev"));
    if (!renderHome.greeted) { renderHome.greeted = true; setTimeout(() => v.say(MASCOT.line(progress.equip.personality, "greet")), 400); }
  }
}

function renderPath() {
  const inner = document.getElementById("mainInner");
  const OFF = [0, 46, 72, 46, 0, -46, -72, -46];
  const cur = currentIdx();
  let html = "";
  UNITS.forEach((u, ui) => {
    const lessons = ALL.filter((l) => l.ui === ui);
    const unitLocked = !isUnlocked(lessons[0].idx);
    html += `<section class="unit">
      <div class="unit-banner ${unitLocked ? "locked" : ""}" style="${unitLocked ? "" : `--uc:${u.color};--ucd:${u.colorDark}`}">
        <div><div class="lbl">Unit ${ui + 1}</div><h2>${esc(u.title)}</h2><div class="desc">${esc(u.description)}</div></div>
        <button class="guide-btn" data-guide="${ui}">📖 GUIDE</button>
      </div><div class="path">`;
    lessons.forEach((l, li) => {
      const done = isDone(l), unlocked = isUnlocked(l.idx), current = l.idx === cur;
      const cls = done ? "done" : current ? "current" : unlocked ? "" : "locked";
      const icon = done ? "✔" : current ? "★" : li === lessons.length - 1 ? "🏆" : "🔒";
      html += `<div class="node-wrap" style="transform:translateX(${OFF[li % OFF.length]}px)">
        ${current ? `<div class="start-bubble">START</div>` : ""}
        <button class="node ${cls}" data-idx="${l.idx}" style="${unlocked && !done ? `--nc:${u.color};--ncd:${u.colorDark}` : ""}">${icon}</button>
        <div class="node-label">${esc(l.title)}</div>
      </div>`;
    });
    html += `</div></section>`;
  });
  html += `<div class="coming-soon"><div class="big">🧱</div>More units (UI, data saving, modeling...) are on the way!</div>`;
  inner.innerHTML = html;

  inner.querySelectorAll(".node").forEach((n) => (n.onclick = (e) => { e.stopPropagation(); showPopover(+n.dataset.idx, n.parentElement); }));
  inner.querySelectorAll("[data-guide]").forEach((b) => (b.onclick = () => showGuide(+b.dataset.guide)));
  document.getElementById("mainCol").onclick = () => closePopover();
  const curNode = inner.querySelector(".node.current");
  if (curNode) curNode.scrollIntoView({ block: "center" });
}

function closePopover() { if (openPopover) { openPopover.parentElement.style.zIndex = ""; openPopover.remove(); openPopover = null; } }

function showPopover(idx, wrap) {
  const same = openPopover && openPopover.parentElement === wrap;
  closePopover();
  if (same) return;
  const l = ALL[idx], unlocked = isUnlocked(idx), done = isDone(l);
  const count = l.unit.lessons.length;
  const pop = document.createElement("div");
  pop.className = "popover" + (unlocked ? "" : " locked");
  if (unlocked) pop.style.setProperty("--pc", l.unit.color);
  pop.innerHTML = `<h3>${esc(l.title)}</h3>
    <p>${unlocked ? `Lesson ${l.li + 1} of ${count}${l.blurb ? " · " + esc(l.blurb) : ""}` : "Complete the lessons above to unlock this one!"}</p>
    <button class="btn">${!unlocked ? "LOCKED" : done ? "PRACTICE +5 XP" : "START +15 XP"}</button>`;
  pop.onclick = (e) => e.stopPropagation();
  if (unlocked) pop.querySelector(".btn").onclick = () => { closePopover(); startLesson(idx); };
  wrap.appendChild(pop);
  wrap.style.zIndex = "30"; // above the nodes below it
  openPopover = pop;
  pop.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

function showGuide(ui) {
  const u = UNITS[ui];
  let body = "";
  for (const l of u.lessons) {
    for (const s of l.steps.filter((s) => s.type === "info")) {
      body += `<div class="guide-sec"><h3>${esc(s.title || l.title)}</h3><div class="prose">${md(s.body)}</div>${s.code ? `<div class="codeblock">${highlight(s.code)}</div>` : ""}</div>`;
    }
  }
  modal(`<div class="modal-head"><div><div class="kicker green">Unit ${ui + 1} guidebook</div><h1>${esc(u.title)}</h1></div>
    <button class="x-btn" data-close>✕</button></div>${body}`);
}

function modal(html) {
  const bg = document.createElement("div");
  bg.className = "modal-bg";
  bg.innerHTML = `<div class="modal">${html}</div>`;
  bg.onclick = (e) => { if (e.target === bg || e.target.closest("[data-close]")) bg.remove(); };
  document.body.appendChild(bg);
  return bg;
}

function confirmModal(title, text, yesLabel, onYes, noLabel = "CANCEL") {
  const bg = modal(`<div style="text-align:center;padding:10px 10px 0"><h2>${title}</h2><p class="prose" style="color:var(--muted)">${text}</p>
    <div style="display:flex;flex-direction:column;gap:12px;margin-top:20px"><button class="btn blue" data-no>${noLabel}</button>
    <button class="btn ghost" data-yes style="--tc:var(--red)">${yesLabel}</button></div></div>`);
  bg.querySelector(".modal").style.width = "min(440px, 92vw)";
  bg.querySelector("[data-no]").onclick = () => bg.remove();
  bg.querySelector("[data-yes]").onclick = () => { bg.remove(); onYes(); };
}

// ---------------------------------------------------------------- PROFILE
function renderProfile() {
  const inner = document.getElementById("mainInner");
  const days = [];
  for (let i = -6; i <= 0; i++) days.push(dayOffset(i));
  const max = Math.max(progress.dailyGoal, ...days.map((d) => progress.history[d] || 0));
  const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  inner.innerHTML = `<div class="profile">
    <h1>Your stats</h1>
    <div class="stat-grid">
      <div class="stat-box"><span class="e">🔥</span><div><div class="v">${streakNow()}</div><div class="l">Day streak</div></div></div>
      <div class="stat-box"><span class="e">⚡</span><div><div class="v">${progress.xp}</div><div class="l">Total XP</div></div></div>
      <div class="stat-box"><span class="e">📘</span><div><div class="v">${ALL.filter(isDone).length}</div><div class="l">Lessons completed</div></div></div>
      <div class="stat-box"><span class="e">💎</span><div><div class="v">${progress.perfect || 0}</div><div class="l">Perfect lessons</div></div></div>
    </div>
    <h2>This week</h2>
    <div class="week">${days.map((d) => {
      const xp = progress.history[d] || 0;
      return `<div class="day" title="${xp} XP"><div class="col"><i style="height:${(xp / max) * 100}%"></i></div><div class="d">${names[new Date(d + "T12:00").getDay()]}</div></div>`;
    }).join("")}</div>
    <h2>Settings</h2>
    <div class="card" style="margin-bottom:14px"><h3>Daily goal</h3><div style="display:flex;gap:10px;margin-top:10px">
      ${[10, 20, 30, 50].map((g) => `<button class="btn small ${progress.dailyGoal === g ? "blue" : "ghost"}" data-goal="${g}">${g} XP</button>`).join("")}
    </div></div>
    <div class="card" style="margin-bottom:14px"><h3>Sound effects</h3><div style="margin-top:10px">
      <button class="btn small ${progress.sound !== false ? "blue" : "ghost"}" id="soundBtn">${progress.sound !== false ? "ON" : "OFF"}</button></div></div>
    <div class="card" style="margin-bottom:14px" id="syncCard"></div>
    <div class="card"><h3>Reset progress</h3><p>Start the course over from scratch.</p>
      <div style="margin-top:12px"><button class="btn small red" id="resetBtn">Reset everything</button></div></div>
  </div>`;
  inner.querySelectorAll("[data-goal]").forEach((b) => (b.onclick = () => { progress.dailyGoal = +b.dataset.goal; save(); renderHome(); }));
  inner.querySelector("#soundBtn").onclick = () => { progress.sound = progress.sound === false; save(); renderHome(); };
  renderSyncCard(inner.querySelector("#syncCard"));
  inner.querySelector("#resetBtn").onclick = () =>
    confirmModal("Reset all progress?", "Your XP, streak and completed lessons will be erased. This can't be undone.", "RESET", () => {
      progress = newProgress(); save(); view = "learn"; renderHome();
    });
}

function renderSyncCard(el) {
  const st = Sync.status;
  if (!Sync.connected) {
    el.innerHTML = `<h3>☁️ Cloud save</h3>
      <p>Sync your progress between the desktop app and the website. Your save goes in a private (secret) GitHub Gist.</p>
      <ol class="sync-steps"><li>Press <b>Create my sync key</b> (GitHub opens with the right box already ticked)</li>
        <li>Scroll down, press <b>Generate token</b>, then copy it</li><li>Paste it below and press Connect (once on each device)</li></ol>
      <button class="btn small gold" id="makeKey">🔑 Create my sync key</button>
      <div class="sync-row"><input type="password" id="tokenIn" placeholder="ghp_..." autocomplete="off" spellcheck="false">
      <button class="btn small blue" id="connectBtn">Connect</button></div>
      ${st.error ? `<p class="sync-err">⚠ ${esc(st.error)}</p>` : ""}`;
    el.querySelector("#makeKey").onclick = () => {
      const url = "https://github.com/settings/tokens/new?scopes=gist&description=Luau%20Quest%20sync";
      if (appMode() === "desktop") api.call("open_url", url); else window.open(url, "_blank", "noopener");
    };
    el.querySelector("#connectBtn").onclick = async () => {
      const t = el.querySelector("#tokenIn").value;
      if (!t.trim()) return;
      el.querySelector("#connectBtn").disabled = true;
      try { progress = Object.assign(newProgress(), await Sync.connect(t, progress)); save(); } catch (e) { /* shown below */ }
      renderSyncCard(el);
    };
    return;
  }
  const when = st.at ? new Date(st.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "-";
  el.innerHTML = `<h3>☁️ Cloud save: ${st.state === "error" ? "⚠ problem" : "on ✓"}</h3>
    <p>${st.state === "error" ? esc(st.error) : `Last synced ${when}. Progress syncs automatically.`}</p>
    <div class="sync-row"><button class="btn small blue" id="syncNow">Sync now</button><button class="btn small ghost" id="disc">Disconnect this device</button></div>`;
  el.querySelector("#syncNow").onclick = async () => { progress = Object.assign(newProgress(), await Sync.pullMerge(progress)); save(); await Sync.pushNow(progress); renderHome(); };
  el.querySelector("#disc").onclick = async () => { await Sync.disconnect(); renderSyncCard(el); };
}

// ---------------------------------------------------------------- LESSON ENGINE
let L = null; // current lesson state

function startLesson(idx) {
  const lesson = ALL[idx];
  L = {
    lesson, idx,
    queue: lesson.steps.map((s, i) => Object.assign({ _i: i }, s)),
    pos: 0, total: lesson.steps.length, done: new Set(),
    hearts: 5, mistakes: 0, startTime: Date.now(),
    phase: "answer", ctrl: null, code: {}, failCount: {},
  };
  clearMascots();
  app.innerHTML = `<div class="lesson">
    <div class="lesson-top"><button class="x-btn" id="quitBtn" title="Quit (Esc)">✕</button>
      <div id="lessonLu" role="img" aria-label="Lu, your lesson companion"></div>
      <div class="progress"><i id="progBar" style="width:0%"></i></div>
      <div class="hearts" id="hearts">❤️ 5</div></div>
    <div class="lesson-body" id="lessonBody"></div>
    <div class="lesson-foot" id="foot"><div class="foot-inner" id="footInner"></div></div>
  </div>`;
  L.companion = addMascot(document.getElementById("lessonLu"), { bubble: false, onClick: false });
  document.getElementById("quitBtn").onclick = quitLesson;
  document.onkeydown = lessonKeys;
  renderStep();
}

function quitLesson() {
  confirmModal("Wait, don't go!", "You'll lose your progress in this lesson if you quit now.", "END LESSON", () => { cleanupStep(); L = null; renderHome(); }, "KEEP LEARNING");
}

function lessonKeys(e) {
  if (!L || document.querySelector(".modal-bg")) return;
  if (e.key === "Escape") { quitLesson(); return; }
  const inEditor = e.target.tagName === "TEXTAREA";
  if (e.key === "Enter" && (!inEditor || e.ctrlKey)) {
    const b = document.querySelector("#footInner .btn.primary:not(:disabled)");
    if (b) { e.preventDefault(); b.click(); }
    return;
  }
  if (!inEditor && L.phase === "answer" && L.ctrl && L.ctrl.onKey) L.ctrl.onKey(e);
}

function updateTop() {
  document.getElementById("progBar").style.width = (L.done.size / L.total) * 100 + "%";
  const h = document.getElementById("hearts");
  h.textContent = (L.hearts ? "❤️ " : "🤍 ") + L.hearts;
  h.className = "hearts" + (L.hearts ? "" : " empty");
}

function cleanupStep() {
  if (L && L.ctrl && L.ctrl.dispose) L.ctrl.dispose();
}

function renderStep() {
  cleanupStep();
  updateTop();
  if (L.pos >= L.queue.length) return finishLesson();
  const step = L.queue[L.pos];
  L.phase = "answer";
  const body = document.getElementById("lessonBody");
  body.scrollTop = 0;
  const stage = document.createElement("div");
  stage.className = "stage" + (step.type === "code" ? " wide" : "");
  body.innerHTML = "";
  body.appendChild(stage);
  const R = { info: stepInfo, quiz: stepQuiz, fill: stepFill, order: stepOrder, code: stepCode }[step.type];
  L.ctrl = R(step, stage);
  renderFoot();
}

// Footer: either the answer bar (CHECK / CONTINUE) or the feedback bar.
function renderFoot(fb) {
  const foot = document.getElementById("foot"), inner = document.getElementById("footInner");
  const c = L.ctrl;
  if (!fb) {
    foot.className = "lesson-foot";
    const left = c.leftButton ? `<button class="btn ghost blue-text" id="leftBtn">${c.leftButton}</button>` : "<span></span>";
    inner.innerHTML = `${left}<button class="btn primary" id="mainBtn" ${c.ready() ? "" : "disabled"}>${c.mainLabel || "CHECK"}</button>`;
    document.getElementById("mainBtn").onclick = onMain;
    if (c.leftButton) document.getElementById("leftBtn").onclick = () => c.onLeft();
    return;
  }
  foot.className = "lesson-foot " + (fb.ok ? "correct" : "wrong");
  inner.innerHTML = `<div class="feedback">
    <div><h2>${esc(fb.title)}</h2>${fb.msg ? `<div class="msg">${fb.msg}</div>` : ""}</div></div>
    <button class="btn primary ${fb.ok ? "" : "red"}" id="mainBtn">${fb.button || "CONTINUE"}</button>`;
  document.getElementById("mainBtn").onclick = fb.onButton || nextStep;
  L.companion.react(fb.ok ? "correct" : "wrong");
}

const PRAISE = ["Nice!", "Great job!", "Correct!", "Awesome!", "You got it!", "Excellent!"];

async function onMain() {
  const c = L.ctrl;
  if (L.phase !== "answer" || !c.ready()) return;
  if (c.isInfo) { markDone(); return nextStep(); }
  const btn = document.getElementById("mainBtn");
  btn.disabled = true;
  const res = await c.check();
  if (!L) return;
  if (res.pending) { btn.disabled = false; return; }
  L.phase = "feedback";
  const step = L.queue[L.pos];
  if (res.ok) {
    sfx.correct();
    markDone();
    renderFoot({ ok: true, title: MASCOT.line(progress.equip.personality, "correct"), msg: res.msg || (step.explain ? md(step.explain).replace(/^<p>|<\/p>$/g, "") : "") });
  } else if (res.retry) {
    // Code challenges: free retries, stay on the step.
    sfx.wrong();
    renderFoot({ ok: false, title: MASCOT.line(progress.equip.personality, "wrong"), msg: res.msg, button: "TRY AGAIN", onButton: () => { L.phase = "answer"; renderFoot(); c.afterFail && c.afterFail(); } });
  } else {
    sfx.wrong();
    L.mistakes++;
    L.hearts = Math.max(0, L.hearts - 1);
    updateTop();
    L.queue.push(Object.assign({}, step)); // see it again at the end
    const explain = step.explain ? "<br>" + md(step.explain).replace(/^<p>|<\/p>$/g, "") : "";
    renderFoot({
      ok: false, title: MASCOT.line(progress.equip.personality, "wrong"), msg: (res.msg || "") + explain, button: "GOT IT",
      onButton: () => (L.hearts <= 0 ? outOfHearts() : nextStep()),
    });
  }
}

function markDone() { L.done.add(L.queue[L.pos]._i); updateTop(); }
function nextStep() { L.pos++; renderStep(); }

function outOfHearts() {
  cleanupStep();
  clearMascots();
  document.onkeydown = null;
  const idx = L.idx;
  L = null;
  app.innerHTML = `<div class="center-screen"><div class="big-emoji">💔</div><h1 class="red">Out of hearts!</h1>
    <p class="prose" style="color:var(--muted);max-width:480px">Mistakes are how you learn. Give the lesson another go - you'll remember more this time.</p>
    <button class="btn" id="retry">TRY AGAIN</button><button class="btn ghost" id="home">BACK TO PATH</button></div>`;
  document.getElementById("retry").onclick = () => startLesson(idx);
  document.getElementById("home").onclick = renderHome;
}

function finishLesson() {
  cleanupStep();
  clearMascots();
  document.onkeydown = null;
  const first = !isDone(L.lesson);
  const perfect = L.mistakes === 0;
  const xp = first ? 10 + (perfect ? 5 : 0) : 5;
  const secs = Math.round((Date.now() - L.startTime) / 1000);
  const answered = L.queue.filter((s) => s.type !== "info").length;
  const acc = answered ? Math.round(((answered - L.mistakes) / answered) * 100) : 100;

  const today = todayStr();
  progress.xp += xp;
  let coinsEarned = first ? 20 + (perfect ? 10 : 0) : 5;
  if (progress.streak.last !== today) coinsEarned += 5 * Math.min(10, (progress.streak.last === dayOffset(-1) ? progress.streak.count : 0) + 1);
  progress.coins = (progress.coins || 0) + coinsEarned;
  progress.history[today] = (progress.history[today] || 0) + xp;
  const rec = progress.completed[L.lesson.id] || { count: 0 };
  rec.count++; rec.last = today;
  progress.completed[L.lesson.id] = rec;
  if (perfect && first) progress.perfect = (progress.perfect || 0) + 1;
  const s = progress.streak;
  let streakUp = false;
  if (s.last !== today) { s.count = s.last === dayOffset(-1) ? s.count + 1 : 1; s.last = today; streakUp = true; }
  save();
  sfx.complete();

  const unitDone = L.lesson.unit.lessons.every((l) => isDone(l));
  const lastOfUnit = L.lesson.li === L.lesson.unit.lessons.length - 1;
  L = null;
  app.innerHTML = `<div class="center-screen">
    <div id="doneMascot"></div>
    <h1>${lastOfUnit && unitDone && first ? "Unit complete!" : perfect ? "Perfect lesson!" : "Lesson complete!"}</h1>
    <div class="result-boxes">
      <div class="result-box" style="--c:var(--gold)"><div class="lbl">Total XP</div><div class="val">⚡ ${xp}</div></div>
      <div class="result-box" style="--c:var(--green)"><div class="lbl">Accuracy</div><div class="val">🎯 ${acc}%</div></div>
      <div class="result-box" style="--c:var(--blue)"><div class="lbl">Time</div><div class="val">⏱ ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}</div></div>
    </div>
    <div class="result-boxes" style="margin-top:-8px"><div class="result-box" style="--c:#e0a100"><div class="lbl">Coins</div><div class="val">🪙 +${coinsEarned}</div></div></div>
    ${streakUp ? `<p class="prose" style="color:var(--orange);margin:0">🔥 ${s.count} day streak!</p>` : ""}
    <button class="btn" id="cont">CONTINUE</button></div>`;
  const dm = addMascot(document.getElementById("doneMascot"), { size: 190 });
  setTimeout(() => dm.react("complete"), 300);
  const go = () => { view = "learn"; renderHome(); };
  document.getElementById("cont").onclick = go;
  document.onkeydown = (e) => { if (e.key === "Enter") go(); };
}

// ---------------------------------------------------------------- STEP: info
function stepInfo(step, stage) {
  stage.innerHTML = `<div class="kicker">📖 ${esc(step.kicker || "New concept")}</div>
    <h1>${esc(step.title || "")}</h1><div class="prose">${md(step.body)}</div>
    ${step.code ? `<div class="codeblock">${highlight(step.code)}</div>` : ""}
    ${step.code && step.run ? `<div class="run-row"><button class="btn small blue" id="tryRun">▶ Run it</button></div><div id="tryOut"></div>` : ""}
    ${step.after ? `<div class="prose">${md(step.after)}</div>` : ""}`;
  const runBtn = stage.querySelector("#tryRun");
  if (runBtn) runBtn.onclick = async () => {
    runBtn.disabled = true;
    const res = await api.call("run_code", step.code, "", "", step.setup || "");
    runBtn.disabled = false;
    const out = stage.querySelector("#tryOut");
    out.innerHTML = `<div class="console mini-console"><div class="console-head">Output</div><div class="console-body"></div></div>`;
    fillConsole(out.querySelector(".console-body"), res);
  };
  return { isInfo: true, ready: () => true, mainLabel: "CONTINUE" };
}

// ---------------------------------------------------------------- STEP: quiz (multiple choice)
function stepQuiz(step, stage) {
  const order = shuffle(step.options.map((o, i) => i));
  let sel = null;
  stage.innerHTML = `<div class="kicker blue">❓ ${esc(step.kicker || "Quick question")}</div>
    <h1>${md(step.q).replace(/^<p>|<\/p>$/g, "")}</h1>
    ${step.code ? `<div class="codeblock">${highlight(step.code)}</div>` : ""}
    <div class="options">${order.map((oi, n) => `<button class="option" data-oi="${oi}"><span class="num">${n + 1}</span><span>${md(step.options[oi]).replace(/^<p>|<\/p>$/g, "")}</span></button>`).join("")}</div>`;
  const btns = [...stage.querySelectorAll(".option")];
  const choose = (b) => { if (L.phase !== "answer") return; sfx.click(); btns.forEach((x) => x.classList.remove("sel")); b.classList.add("sel"); sel = +b.dataset.oi; renderFoot(); };
  btns.forEach((b) => (b.onclick = () => choose(b)));
  return {
    ready: () => sel !== null,
    onKey: (e) => { const n = parseInt(e.key, 10); if (n >= 1 && n <= btns.length) choose(btns[n - 1]); },
    check: () => {
      stage.querySelector(".options").classList.add("locked-input");
      const ok = sel === step.answer;
      btns.forEach((b) => { b.classList.remove("sel"); if (+b.dataset.oi === step.answer) b.classList.add("right"); else if (+b.dataset.oi === sel) b.classList.add("wrong"); });
      return { ok, msg: ok ? "" : `Correct answer: ${md(step.options[step.answer]).replace(/^<p>|<\/p>$/g, "")}` };
    },
  };
}

// ---------------------------------------------------------------- STEP: fill in the blanks with tiles
function stepFill(step, stage) {
  const parts = step.code.split("___");
  const nBlanks = parts.length - 1;
  const bank = shuffle(step.bank.map((t, i) => ({ t, i })));
  const slots = new Array(nBlanks).fill(null); // index into bank
  stage.innerHTML = `<div class="kicker orange">🧩 ${esc(step.kicker || "Fill in the blanks")}</div>
    <h1>${md(step.q).replace(/^<p>|<\/p>$/g, "")}</h1>
    <div class="codeblock fill-code" id="fillCode"></div><div class="tiles" id="bank"></div>`;
  const codeEl = stage.querySelector("#fillCode"), bankEl = stage.querySelector("#bank");
  const draw = () => {
    codeEl.innerHTML = parts.map((p, i) => highlight(p) + (i < nBlanks
      ? `<span class="slot" data-s="${i}">${slots[i] !== null ? `<span class="tile">${esc(bank[slots[i]].t)}</span>` : ""}</span>` : "")).join("");
    bankEl.innerHTML = bank.map((b, bi) => `<button class="tile ${slots.includes(bi) ? "used" : ""}" data-b="${bi}">${esc(b.t)}</button>`).join("");
    codeEl.querySelectorAll(".slot").forEach((s) => (s.onclick = () => { if (L.phase !== "answer") return; slots[+s.dataset.s] = null; sfx.click(); draw(); renderFoot(); }));
    bankEl.querySelectorAll(".tile").forEach((t) => (t.onclick = () => {
      const bi = +t.dataset.b;
      if (L.phase !== "answer" || slots.includes(bi)) return;
      const free = slots.indexOf(null);
      if (free === -1) return;
      slots[free] = bi; sfx.click(); draw(); renderFoot();
    }));
  };
  draw();
  return {
    ready: () => !slots.includes(null),
    check: () => {
      stage.classList.add("locked-input");
      let ok = true;
      codeEl.querySelectorAll(".slot").forEach((s, i) => {
        const good = bank[slots[i]].t === step.answers[i];
        if (!good) ok = false;
        s.classList.add(good ? "right" : "wrong");
      });
      const full = parts.map((p, i) => p + (i < nBlanks ? step.answers[i] : "")).join("");
      return { ok, msg: ok ? "" : `Answer: <code>${esc(full.trim().split("\n").length > 1 ? step.answers.join("</code>, <code>") : full.trim())}</code>` };
    },
  };
}

// ---------------------------------------------------------------- STEP: put lines in order
function stepOrder(step, stage) {
  const pool = shuffle(step.lines.concat(step.extra || []).map((t, i) => ({ t, i })));
  const picked = [];
  stage.innerHTML = `<div class="kicker orange">🧱 ${esc(step.kicker || "Build the code")}</div>
    <h1>${md(step.q).replace(/^<p>|<\/p>$/g, "")}</h1>
    <div class="order-answer" id="ans"></div><div class="order-bank" id="pool"></div>`;
  const ans = stage.querySelector("#ans"), poolEl = stage.querySelector("#pool");
  const indentOf = (t) => (t.match(/^\t*/)[0].length);
  const draw = () => {
    ans.innerHTML = picked.map((pi, n) => `<button class="tile" data-n="${n}" style="margin-left:${indentOf(pool[pi].t) * 28}px">${highlight(pool[pi].t.replace(/^\t+/, ""))}</button>`).join("");
    poolEl.innerHTML = pool.map((p, pi) => `<button class="tile ${picked.includes(pi) ? "used" : ""}" data-p="${pi}">${highlight(p.t.replace(/^\t+/, ""))}</button>`).join("");
    ans.querySelectorAll(".tile").forEach((t) => (t.onclick = () => { if (L.phase !== "answer") return; picked.splice(+t.dataset.n, 1); sfx.click(); draw(); renderFoot(); }));
    poolEl.querySelectorAll(".tile").forEach((t) => (t.onclick = () => { const pi = +t.dataset.p; if (L.phase !== "answer" || picked.includes(pi)) return; picked.push(pi); sfx.click(); draw(); renderFoot(); }));
  };
  draw();
  return {
    ready: () => picked.length === step.lines.length,
    check: () => {
      stage.classList.add("locked-input");
      const ok = picked.map((pi) => pool[pi].t).join("\n") === step.lines.join("\n");
      ans.classList.add(ok ? "right" : "wrong");
      return { ok, msg: ok ? "" : `Correct order:<div class="codeblock" style="margin:8px 0 0;background:#fff">${highlight(step.lines.join("\n"))}</div>` };
    },
  };
}

// ---------------------------------------------------------------- STEP: code challenge
function fillConsole(el, res) {
  const out = res.output || [];
  let html = out.map((o) => `<div class="${o.kind === "print" ? "" : o.kind}">${o.kind === "warn" ? "⚠ " : o.kind === "error" ? "✕ " : ""}${esc(o.text)}</div>`).join("");
  if (res.status === "error" && res.hint) html += `<div class="sys">💡 ${esc(res.hint)}</div>`;
  if (res.status === "timeout") html += `<div class="error">✕ ${esc(res.message)}</div><div class="sys">💡 ${esc(res.hint)}</div>`;
  if (res.gameTime > 0.05) html += `<div class="sys">⏱ ${Math.round(res.gameTime * 10) / 10}s of game time simulated</div>`;
  if (!html) html = `<div class="sys">(nothing was printed)</div>`;
  el.innerHTML = html;
  el.scrollTop = el.scrollHeight;
}

function createEditor(host, initial, onRunShortcut) {
  host.innerHTML = `<div class="editor"><div class="gutter"></div><div class="ed-area"><pre></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off"></textarea></div></div>`;
  const ta = host.querySelector("textarea"), pre = host.querySelector("pre"), gutter = host.querySelector(".gutter");
  let errLine = null;
  const sync = () => {
    pre.innerHTML = highlight(ta.value) + "\n";
    const n = ta.value.split("\n").length;
    gutter.innerHTML = Array.from({ length: n }, (_, i) => `<div class="${i + 1 === errLine ? "err" : ""}">${i + 1}</div>`).join("");
    pre.scrollTop = ta.scrollTop; pre.scrollLeft = ta.scrollLeft; gutter.scrollTop = ta.scrollTop;
  };
  ta.value = initial;
  ta.addEventListener("input", (e) => {
    errLine = null;
    // Auto-dedent: typing end/else/elseif/until on an indented line moves it out one level.
    if (e.inputType === "insertText" && ta.selectionStart === ta.selectionEnd) {
      const pos = ta.selectionStart, v = ta.value;
      const ls = v.lastIndexOf("\n", pos - 1) + 1;
      const m = v.slice(ls, pos).match(/^(\t+)(end\)?|else|until)$/);
      if (m && (v[pos] === undefined || v[pos] === "\n" || v[pos] === ")")) {
        const prevEnd = ls - 1, prevStart = v.lastIndexOf("\n", prevEnd - 1) + 1;
        const prevIndent = ls > 0 ? v.slice(prevStart, prevEnd).match(/^\t*/)[0].length : 0;
        if (m[1].length >= prevIndent) {
          ta.setSelectionRange(ls, ls + 1);
          document.execCommand("insertText", false, "");
          ta.setSelectionRange(pos - 1, pos - 1);
        }
      }
    }
    sync();
  });
  ta.addEventListener("scroll", () => { pre.scrollTop = ta.scrollTop; pre.scrollLeft = ta.scrollLeft; gutter.scrollTop = ta.scrollTop; });
  const insert = (text) => { ta.focus(); document.execCommand("insertText", false, text); };
  ta.addEventListener("keydown", (e) => {
    if (e.key === "Tab") {
      e.preventDefault();
      if (e.shiftKey) {
        const start = ta.value.lastIndexOf("\n", ta.selectionStart - 1) + 1;
        if (ta.value[start] === "\t") { ta.setSelectionRange(start, start + 1); insert(""); }
      } else insert("\t");
    } else if (e.key === "Enter" && !e.ctrlKey) {
      e.preventDefault();
      const before = ta.value.slice(0, ta.selectionStart);
      const line = before.slice(before.lastIndexOf("\n") + 1);
      let indent = line.match(/^[\t ]*/)[0];
      const code = line.replace(/--.*$/, "").trim();
      if (/(\bthen|\bdo|\belse|\brepeat|\bfunction\s*[\w.:]*\s*\([^)]*\)|[{(])$/.test(code)) indent += "\t";
      insert("\n" + indent);
    }
  });
  sync();
  return {
    get value() { return ta.value; },
    set value(v) { ta.value = v; errLine = null; sync(); },
    markLine(n) { errLine = n; sync(); },
    focus() { ta.focus(); },
  };
}

function stepCode(step, stage) {
  const key = step._i;
  L.failCount[key] = L.failCount[key] || 0;
  stage.innerHTML = `<div class="challenge">
    <div class="task-card">
      <div class="kicker green">💻 ${esc(step.kicker || "Code challenge")}</div>
      <h2>${esc(step.title || "Your turn")}</h2>
      <div class="prose">${md(step.task)}</div>
      <div id="hints"></div>
      <div class="task-actions">
        <button class="btn small ghost" id="hintBtn">💡 Hint</button>
        <button class="btn small ghost" id="resetBtn">↺ Reset</button>
        <button class="btn small ghost" id="solBtn" style="display:none">👀 Solution</button>
      </div>
    </div>
    <div id="edHost"></div>
    <div id="pgHost"></div>
    <div class="console"><div class="console-head"><span>Output</span><span style="font-weight:700;text-transform:none;letter-spacing:0">Ctrl+Enter to check</span></div>
      <div class="console-body" id="cons"><div class="empty">Press RUN to play your code in the playground, or CHECK when you think it's done.</div></div></div>
  </div>`;
  const ed = createEditor(stage.querySelector("#edHost"), L.code[key] != null ? L.code[key] : (step.starter || ""));
  const cons = stage.querySelector("#cons");
  const hints = step.hints || [];
  let shownHints = 0;
  const hintsEl = stage.querySelector("#hints"), hintBtn = stage.querySelector("#hintBtn"), solBtn = stage.querySelector("#solBtn");
  const showHint = () => {
    if (shownHints >= hints.length) return;
    hintsEl.insertAdjacentHTML("beforeend", `<div class="hint"><b>Hint ${shownHints + 1}:</b> ${md(hints[shownHints]).replace(/^<p>|<\/p>$/g, "")}</div>`);
    shownHints++;
    if (shownHints >= hints.length) hintBtn.style.display = "none";
  };
  if (!hints.length) hintBtn.style.display = "none";
  hintBtn.onclick = showHint;
  stage.querySelector("#resetBtn").onclick = () => { ed.value = step.starter || ""; ed.focus(); };
  const updateSol = () => { if (step.solution && L.failCount[key] >= 2) solBtn.style.display = ""; };
  updateSol();
  solBtn.onclick = () => { ed.value = step.solution; cons.innerHTML = `<div class="sys">Here's one way to do it. Read it, then press CHECK.</div>`; };
  setTimeout(() => ed.focus(), 50);

  // The playground: a little 3D world that plays whatever the code builds.
  let pg = null, consoleMode = "idle";
  const pgHost = stage.querySelector("#pgHost");
  const makePg = () => {
    if (pg || !L || !document.body.contains(pgHost)) return;
    pg = new window.Playground(pgHost, {
      setup: step.setup || "",
      runWorld: (c, s, i, h) => api.call("run_world", c, s, i, h),
      onOutput: (lines) => { if (consoleMode === "world") worldConsole(lines); },
      onError: (res) => { if (consoleMode !== "check") { fillConsole(cons, res); if (res.line) ed.markLine(res.line); } },
    });
    pg.run("", step.setup || "");
  };
  if (window.Playground) makePg(); else window.addEventListener("playground-ready", makePg, { once: true });
  const worldConsole = (lines) => {
    if (!lines.length) { cons.innerHTML = `<div class="sys">(nothing printed yet - the game is running in the playground)</div>`; return; }
    cons.innerHTML = lines.map((o) => {
      const time = `<span class="ts">${o.t.toFixed(1)}s</span>`;
      if (o.kind === "error") return `<div class="error">${time}✕ ${esc(o.text)}</div>${o.hint ? `<div class="sys">💡 ${esc(o.hint)}</div>` : ""}`;
      return `<div class="${o.kind === "warn" ? "warn" : ""}">${time}${o.kind === "warn" ? "⚠ " : ""}${esc(o.text)}</div>`;
    }).join("");
    cons.scrollTop = cons.scrollHeight;
  };
  const playInWorld = () => {
    L.code[key] = ed.value;
    if (!pg) return run(false);
    consoleMode = "world";
    cons.innerHTML = `<div class="sys">Starting the game...</div>`;
    pg.run(ed.value, step.setup || "");
  };

  let busy = false;
  const run = async (withCheck) => {
    if (busy) return null;
    busy = true;
    L.code[key] = ed.value;
    cons.innerHTML = `<div class="sys">Running...</div>`;
    if (withCheck) { consoleMode = "check"; if (pg) pg.run(ed.value, step.setup || ""); }
    const res = await api.call("run_code", ed.value, withCheck ? step.check || "" : "", withCheck ? step.watch || "" : "", step.setup || "");
    busy = false;
    if (!L) return null;
    fillConsole(cons, res);
    if (res.line) ed.markLine(res.line);
    return res;
  };

  return {
    leftButton: "▶ RUN",
    onLeft: playInWorld,
    dispose: () => { if (pg) pg.dispose(); pg = null; },
    ready: () => true,
    afterFail: () => { updateSol(); if (L.failCount[key] >= 1 && shownHints === 0 && hints.length) showHint(); ed.focus(); },
    check: async () => {
      const res = await run(true);
      if (!res) return { pending: true };
      if (res.status === "ungraded" || (res.status === "error" && res.message === "The code stopped unexpectedly.")) {
        cons.textContent = "The checker returned no result. Your answer is still in the editor. Press CHECK to retry.";
        return { pending: true };
      }
      const hasCheck = !!(step.check || step.watch);
      if (res.status === "passed" || (!hasCheck && res.status === "ok")) return { ok: true, msg: step.success ? md(step.success).replace(/^<p>|<\/p>$/g, "") : "Your code works!" };
      L.failCount[key]++;
      let msg;
      if (res.status === "failed") msg = esc(res.message);
      else if (res.status === "error") msg = `Your code hit an error: <code>${esc(res.message)}</code>${res.hint ? "<br>💡 " + esc(res.hint) : ""}`;
      else if (res.status === "timeout") msg = esc(res.message) + "<br>💡 " + esc(res.hint);
      else msg = esc(res.message || "Something's not right yet.");
      return { ok: false, retry: true, title: res.status === "error" ? "Oops, an error" : "Not quite", msg };
    },
  };
}

// ---------------------------------------------------------------- MASCOT + SHOP
let activeMascots = [];
function clearMascots() { activeMascots.forEach((m) => m.destroy()); activeMascots = []; }
function mascotState(over) {
  const m = progress.mascot || {};
  const mood = m.mood && m.moodUntil > Date.now() ? m.mood : null;
  return { equip: Object.assign({}, progress.equip, over || {}), mood, rolled: m.rolled || null, cupFilled: !!m.cupFilled };
}
function setMascotState(patch) {
  progress.mascot = Object.assign({}, progress.mascot, patch);
  save();
}
function addMascot(host, opts = {}) {
  const v = new MASCOT.View(host, Object.assign({ getState: () => mascotState(opts.tryOn && opts.tryOn()) }, opts));
  activeMascots.push(v);
  return v;
}
// The Big Chief / Muha have working screens with their own controls (devices.js).
const deviceStore = {
  load: (k) => (progress.devices || {})[k],
  save: (k, st) => { progress.devices = Object.assign({}, progress.devices, { [k]: Object.assign({}, st) }); saveSoon(); },
};
let saveTimer = null;
function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 600); }
function renderDevicePanel(el, view, tryOn) {
  if (!el) return null;
  if (el._dev) { el._dev.destroy(); el._dev = null; }
  const st = mascotState(tryOn);
  const id = st.rolled ? null : st.equip.hand;
  if (id !== "bigchief" && id !== "muha") { el.innerHTML = ""; return null; }
  el._dev = DEVICES.panel(el, view, id, deviceStore);
  return el._dev.device;
}

// ---- Lu's brain: he does his own thing. Nobody presses buttons for him.
const sleepMs = (ms) => new Promise((r) => setTimeout(r, ms));
const rand = (a, b) => a + Math.random() * (b - a);
const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];

function startBrain(view, devHost, tryOn) {
  let alive = true, timer = null;
  const getTry = () => (typeof tryOn === "function" ? tryOn() : tryOn);
  const st = () => mascotState(getTry());
  const pers = () => st().equip.personality;
  const think = (kind, f) => view.think(MASCOT.thought(pers(), kind, f), 2600);
  let device = renderDevicePanel(devHost, view, getTry());
  let deviceFor = st().equip.hand;
  const ok = () => alive && !view.destroyed;
  const busyWait = async () => { while (ok() && view.busy) await sleepMs(150); };
  const actAndWait = async (name, extra = {}) => {
    view.act(name, Object.assign({ setState: (patch) => setMascotState(patch) }, extra));
    await sleepMs(200);
    await busyWait();
  };

  async function hold(d, secs, kind) {
    if (!d.startHit()) return false;
    view.startHit();
    const until = performance.now() + secs * 1000;
    while (ok() && performance.now() < until && !d.cutoff) await sleepMs(100);
    const held = d.endHit();
    if (!ok()) return true;
    view.endHit(held, kind);
    if (held >= 2) setTimeout(() => setMascotState({ mood: "high", moodUntil: Date.now() + 60000 }), 900);
    await sleepMs(400); await busyWait();
    return true;
  }

  async function duo(d) {
    const s = d.s;
    if (s.film) { think("film"); await sleepMs(1400); await view.pressButton(1); d.press(1); await sleepMs(700); return; }
    if (!s.power) { think("power"); await sleepMs(1500); await view.pressButton(5); d.press(5); await sleepMs(2200); }
    if (d.oilLeft <= 0.02 || s.battery <= 0.02) { think("empty"); await sleepMs(1800); d.refill(); await sleepMs(800); }
    const r = Math.random();
    if (r < 0.5) {
      // Which flavour is he feeling? Think it over, then click round to that mode.
      const target = pickOne(["L", "R", "DUO"]);
      const name = target === "L" ? d.flavors.L.name : target === "R" ? d.flavors.R.name : `${d.flavors.L.name} + ${d.flavors.R.name}`;
      think("flavor", name); await sleepMs(2600);
      const order = ["DUO", "L", "R"];
      const steps = (order.indexOf(target) - order.indexOf(s.mode) + 3) % 3;
      for (let i = 0; i < steps && ok(); i++) { await view.pressButton(1); d.press(1); await sleepMs(650); }
    } else if (r < 0.65) { think("pulse"); await sleepMs(1500); await view.pressButton(2); d.press(2); await sleepMs(700); }
    else if (r < 0.8) { think("boost"); await sleepMs(1500); await view.pressButton(3); d.press(3); await sleepMs(700); }
    else if (r < 0.9) { think("preheat"); await sleepMs(1500); await view.pressButton(4); d.press(4); await sleepMs(rand(4000, 10500)); }
    if (!ok()) return;
    if (Math.random() < 0.4) { think("hit"); await sleepMs(1200); }
    // mostly a few seconds, sometimes he goes for the full blinker
    await hold(d, Math.random() < 0.15 ? 12 : rand(2, 7.5), "bigchief");
  }

  async function muha(d) {
    if (d.s.battery <= 0.03) { think("empty"); await sleepMs(1800); d.refill(); await sleepMs(600); }
    if (Math.random() < 0.35) { think("hit"); await sleepMs(1200); }
    await hold(d, rand(1.5, 5.5), "muha");
  }

  async function decide() {
    if (!ok() || view.busy) return;
    const now = st();
    if (now.equip.hand !== deviceFor || (now.rolled ? device : false)) { deviceFor = now.equip.hand; device = renderDevicePanel(devHost, view, getTry()); }
    const held = now.rolled || now.equip.hand;
    const has = (x) => progress.owned.includes(x);
    if (!held) { if (Math.random() < 0.4) think("idle"); return; }
    switch (held) {
      case "rolledJoint": case "rolledBlunt": case "joint": return actAndWait("smoke");
      case "buds": {
        const kinds = has("grinder") ? [has("papers") && "joint", has("leaf") && "blunt"].filter(Boolean) : [];
        think("roll");
        if (!kinds.length) return; // no grinder/papers yet: he just dreams about it
        await sleepMs(1500);
        await actAndWait("roll", { rollKind: pickOne(kinds) });
        await sleepMs(rand(2500, 6000));
        return actAndWait("smoke");
      }
      case "cup":
        if (!now.cupFilled) { think("pour"); await sleepMs(1400); return actAndWait("pour"); }
        return actAndWait(Math.random() < 0.75 ? "sip" : "pour");
      case "bigchief": return device && duo(device);
      case "muha": return device && muha(device);
      case "geekbar": return actAndWait("vape");
      case "glock": return actAndWait("flex");
      case "cash": return actAndWait("rain");
      case "energy": return actAndWait("chug");
      case "coffee": return actAndWait("coffee");
      case "book": return actAndWait("read");
      case "boombox": return actAndWait("music");
      case "finger": return actAndWait("wave");
    }
  }

  const loop = async (first) => {
    if (!ok()) return;
    try { await decide(); } catch (e) { console.warn("Lu got confused:", e); }
    if (!ok()) return;
    timer = setTimeout(() => loop(false), first ? rand(3000, 6000) : rand(9000, 22000));
  };
  timer = setTimeout(() => loop(true), rand(2500, 4500));
  const prevDestroy = view.destroy.bind(view);
  view.destroy = () => { alive = false; clearTimeout(timer); if (devHost && devHost._dev) { devHost._dev.destroy(); devHost._dev = null; } prevDestroy(); };
  return { refresh() { deviceFor = null; } };
}

const PERSONALITY_ICON = { chill: "🧊", yn: "😤", nerdy: "🤓", energetic: "⚡", formal: "🎩" };
let shopTab = "personality";
let shopSel = null; // item id or "p:<personality>"

function renderShop() {
  const inner = document.getElementById("mainInner");
  const tabs = MASCOT.SLOTS.map((t) => `<button class="shop-tab ${shopTab === t.id ? "active" : ""}" data-tab="${t.id}">${t.name}</button>`).join("");
  const items = shopTab === "personality"
    ? Object.entries(MASCOT.PERSONALITIES).map(([id, p]) => ({ id: "p:" + id, pid: id, name: p.name, price: p.price, desc: p.desc, personality: true }))
    : MASCOT.ITEMS.filter((i) => i.slot === shopTab);
  inner.innerHTML = `<div class="shop">
    <div class="shop-top">
      <div class="shop-preview"><div id="shopMascot"></div><div id="shopDev"></div></div>
      <div class="shop-info" id="shopInfo"></div>
    </div>
    <div class="shop-tabs">${tabs}</div>
    <div class="item-grid">${items.map((it) => itemCard(it)).join("")}</div>
  </div>`;
  inner.querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => { shopTab = b.dataset.tab; shopSel = null; renderShop(); }));
  inner.querySelectorAll(".item-card").forEach((c) => (c.onclick = () => { shopSel = c.dataset.id; renderShopInfo(); highlightSel(); }));
  clearMascots();
  const v = addMascot(document.getElementById("shopMascot"), { size: 230, tryOn: shopTryOn });
  renderShop.view = v;
  renderShop.brain = startBrain(v, document.getElementById("shopDev"), shopTryOn);
  renderShopInfo();
  highlightSel();
  const coinEl = document.getElementById("coinCount");
  if (coinEl) coinEl.textContent = progress.coins;
}

function owns(id) {
  if (id.startsWith("p:")) { const pid = id.slice(2); return pid === "chill" || progress.owned.includes(id); }
  return progress.owned.includes(id);
}
function isEquipped(id) {
  if (id.startsWith("p:")) return progress.equip.personality === id.slice(2);
  const it = MASCOT.ITEM[id];
  return it && progress.equip[it.slot] === id;
}
function shopTryOn() {
  if (!shopSel) return {};
  if (shopSel.startsWith("p:")) return { personality: shopSel.slice(2) };
  const it = MASCOT.ITEM[shopSel];
  return it && it.slot !== "stash" ? { [it.slot]: it.id } : {};
}
function itemCard(it) {
  const id = it.id;
  const icon = it.personality ? `<div class="p-icon">${PERSONALITY_ICON[it.pid] || "🙂"}</div>` : MASCOT.iconSvg(it);
  const tag = isEquipped(id) ? `<span class="tag on">EQUIPPED</span>` : owns(id) ? `<span class="tag">OWNED</span>` : `<span class="price">🪙 ${it.price}</span>`;
  return `<button class="item-card" data-id="${id}"><div class="ic">${icon}</div><div class="nm">${esc(it.name)}</div>${tag}</button>`;
}
function highlightSel() {
  document.querySelectorAll(".item-card").forEach((c) => c.classList.toggle("sel", c.dataset.id === shopSel));
}
function renderShopInfo() {
  const box = document.getElementById("shopInfo");
  const v = renderShop.view;
  if (!box || !v) return;
  v.render();
  if (renderShop.brain) renderShop.brain.refresh();
  if (!shopSel) {
    box.innerHTML = `<div class="kicker green">🛒 Shop</div><h1>Deck out Lu</h1>
      <p class="prose" style="color:var(--muted)">Earn coins by finishing lessons (perfect lessons and streaks pay extra). Tap anything to try it on first.</p>
      <div class="coin-big">🪙 ${progress.coins}</div>`;
    return;
  }
  const isP = shopSel.startsWith("p:");
  const it = isP ? Object.assign({ id: shopSel }, MASCOT.PERSONALITIES[shopSel.slice(2)]) : MASCOT.ITEM[shopSel];
  const owned = owns(shopSel), equipped = isEquipped(shopSel);
  const stash = !isP && it.slot === "stash";
  let btn;
  if (!owned) btn = `<button class="btn gold" id="buyBtn">Buy 🪙 ${it.price}</button>`;
  else if (stash) btn = `<button class="btn" disabled>In your stash</button>`;
  else if (equipped && !isP) btn = `<button class="btn ghost" id="unequipBtn">Take off</button>`;
  else if (equipped) btn = `<button class="btn" disabled>Equipped</button>`;
  else btn = `<button class="btn blue" id="equipBtn">Equip</button>`;
  const sample = isP ? `<p class="sample">"${esc(MASCOT.line(shopSel.slice(2), "greet"))}"</p>` : "";
  box.innerHTML = `<div class="kicker green">${isP ? "🎭 Personality" : "🛍️ " + (MASCOT.SLOTS.find((s) => s.id === it.slot) || {}).name}</div>
    <h1>${esc(it.name)}</h1>${it.desc ? `<p class="prose" style="color:var(--muted)">${esc(it.desc)}</p>` : ""}${sample}
    <div class="buy-row">${btn}<span class="coin-big small">🪙 ${progress.coins}</span></div>`;
  if (isP) v.say(MASCOT.line(shopSel.slice(2), "greet"));
  const buy = box.querySelector("#buyBtn"), eq = box.querySelector("#equipBtn"), un = box.querySelector("#unequipBtn");
  if (buy) buy.onclick = () => {
    if (progress.coins < it.price) { v.say(MASCOT.line(progress.equip.personality, "broke")); sfx.wrong(); return; }
    progress.coins -= it.price;
    progress.owned.push(shopSel);
    if (!stash) equipItem(shopSel);
    save(); sfx.complete();
    renderShop();
    setTimeout(() => renderShop.view && renderShop.view.say(MASCOT.line(progress.equip.personality, "buy")), 200);
  };
  if (eq) eq.onclick = () => { equipItem(shopSel); save(); sfx.correct(); renderShop(); setTimeout(() => renderShop.view.say(MASCOT.line(progress.equip.personality, "buy")), 200); };
  if (un) un.onclick = () => { delete progress.equip[it.slot]; if (it.slot === "hand") setMascotState({ rolled: null }); save(); renderShop(); };
}
function equipItem(id) {
  if (id.startsWith("p:")) { progress.equip.personality = id.slice(2); return; }
  const it = MASCOT.ITEM[id];
  progress.equip[it.slot] = id;
  if (it.slot === "hand") setMascotState({ rolled: null });
}

// ---------------------------------------------------------------- boot
async function boot() {
  try { progress = await api.call("load_progress"); } catch (e) { progress = null; }
  // cloud save: merge in whatever the other device saved
  await Sync.init({ load: () => api.call("load_sync_config"), save: (c) => api.call("save_sync_config", c) });
  if (Sync.connected) progress = await Sync.pullMerge(progress);
  const fresh = !progress;
  progress = Object.assign(newProgress(), progress || {});
  // Saves from before the shop existed: start with 100 coins + 20 per finished lesson.
  if (!fresh && progress.coins === 100 && !progress.shopMigrated) progress.coins = 100 + 20 * Object.keys(progress.completed).length;
  progress.shopMigrated = true;
  if (!progress.owned.includes("lighter")) progress.owned.push("lighter");
  progress.equip = Object.assign({ personality: "chill" }, progress.equip);
  api.call("save_progress", progress).catch(() => {});
  renderHome();
  // pick up progress from the other device when coming back to this window
  window.addEventListener("focus", async () => {
    if (!Sync.connected || L) return;
    const before = JSON.stringify(progress);
    progress = Object.assign(newProgress(), await Sync.pullMerge(progress));
    if (JSON.stringify(progress) !== before) { api.call("save_progress", progress).catch(() => {}); if (!L) renderHome(); }
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) Sync.pushNow(progress); });
}

if (window.pywebview && window.pywebview.api) boot();
else {
  let booted = false;
  const go = () => { if (!booted) { booted = true; boot(); } };
  window.addEventListener("pywebviewready", go);
  // Outside the desktop app (browser dev mode) there is no pywebviewready event.
  setTimeout(() => { if (!window.pywebview) go(); }, 400);
  setTimeout(go, 5000);
}

// ---------------------------------------------------------------- dev: lesson self-test
// Run `testAllLessons()` in the dev tools console (python main.py --debug, or --serve in a browser).
// Every challenge's solution must pass, its starter must not, and every "Run it" example must run.
window.testAllLessons = async function () {
  const problems = [];
  for (const l of ALL) for (const s of l.steps) {
    if (s.type === "code") {
      const args = [s.check || "", s.watch || "", s.setup || ""];
      const sol = await api.call("run_code", s.solution, ...args);
      const st = await api.call("run_code", s.starter || "", ...args);
      const hasCheck = !!(s.check || s.watch);
      if (!(sol.status === "passed" || (!hasCheck && sol.status === "ok"))) problems.push(`${l.id} "${s.title}": solution -> ${sol.status} ${sol.message}`);
      if (hasCheck && st.status === "passed") problems.push(`${l.id} "${s.title}": starter already passes`);
    } else if (s.type === "info" && s.run) {
      const r = await api.call("run_code", s.code, "", "", s.setup || "");
      if (r.status !== "ok") problems.push(`${l.id} info "${s.title}": ${r.status} ${r.message}`);
    } else if (s.type === "fill" && (s.code.split("___").length - 1 !== s.answers.length || s.answers.some((a) => !s.bank.includes(a)))) {
      problems.push(`${l.id} fill step: blanks/answers/bank don't match`);
    } else if (s.type === "quiz" && !(s.answer >= 0 && s.answer < s.options.length)) {
      problems.push(`${l.id} quiz step: answer index out of range`);
    }
  }
  console.log(problems.length ? problems.join("\n") : `All ${ALL.length} lessons OK`);
  return problems.length ? problems : `All ${ALL.length} lessons OK`;
};

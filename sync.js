"use strict";
/* Cloud save: keeps progress in a secret GitHub Gist so the desktop app and the website
   share one save. You paste a GitHub token (scope: gist only) once per device; the gist is
   found by its description, so a second device connects to the same save automatically. */

const Sync = (() => {
  const FILE = "luau-quest-progress.json";
  const DESC = "Luau Quest save (do not edit)";
  const API = "https://api.github.com";
  let cfg = null; // { token, gistId }
  let status = { state: "off", at: null, error: "" };
  let pushTimer = null, onStatus = () => {};

  const headers = () => ({ Authorization: "Bearer " + cfg.token, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" });
  const setStatus = (s) => { status = Object.assign({}, status, s); onStatus(status); };

  async function gh(path, opts = {}) {
    const r = await fetch(API + path, Object.assign({ headers: Object.assign(headers(), opts.body ? { "Content-Type": "application/json" } : {}) }, opts));
    if (!r.ok) throw new Error(r.status === 401 ? "GitHub rejected the token" : `GitHub error ${r.status}`);
    return r.json();
  }

  // Merge two saves: everything earned on either device is kept; for the rest the newer one wins.
  function merge(a, b) {
    if (!a) return b;
    if (!b) return a;
    const [older, newer] = (a.updatedAt || 0) <= (b.updatedAt || 0) ? [a, b] : [b, a];
    const out = Object.assign({}, older, newer);
    out.completed = Object.assign({}, older.completed, newer.completed);
    for (const k of Object.keys(out.completed)) {
      const c1 = (older.completed || {})[k], c2 = (newer.completed || {})[k];
      if (c1 && c2) out.completed[k] = Object.assign({}, c1, c2, { count: Math.max(c1.count || 0, c2.count || 0) });
    }
    out.owned = [...new Set([...(older.owned || []), ...(newer.owned || [])])];
    out.history = Object.assign({}, older.history);
    for (const [d, xp] of Object.entries(newer.history || {})) out.history[d] = Math.max(out.history[d] || 0, xp);
    out.xp = Math.max(older.xp || 0, newer.xp || 0);
    out.perfect = Math.max(older.perfect || 0, newer.perfect || 0);
    return out;
  }

  async function findOrCreateGist(initial) {
    // look for an existing save first (connecting a second device)
    for (let page = 1; page <= 5; page++) {
      const list = await gh(`/gists?per_page=100&page=${page}`);
      const hit = list.find((g) => g.description === DESC && g.files && g.files[FILE]);
      if (hit) return hit.id;
      if (list.length < 100) break;
    }
    const g = await gh("/gists", { method: "POST", body: JSON.stringify({ description: DESC, public: false, files: { [FILE]: { content: JSON.stringify(initial || {}, null, 1) } } }) });
    return g.id;
  }

  async function pull() {
    if (!cfg || !cfg.gistId) return null;
    const g = await gh(`/gists/${cfg.gistId}`);
    const f = g.files && g.files[FILE];
    if (!f) return null;
    let text = f.content;
    if (f.truncated && f.raw_url) text = await (await fetch(f.raw_url)).text();
    try { return JSON.parse(text); } catch (e) { return null; }
  }

  async function push(progress, keepalive) {
    if (!cfg || !cfg.gistId) return;
    await fetch(API + `/gists/${cfg.gistId}`, {
      method: "PATCH", keepalive: !!keepalive,
      headers: Object.assign(headers(), { "Content-Type": "application/json" }),
      body: JSON.stringify({ files: { [FILE]: { content: JSON.stringify(progress) } } }),
    }).then((r) => { if (!r.ok) throw new Error(`GitHub error ${r.status}`); });
    setStatus({ state: "ok", at: Date.now(), error: "" });
  }

  return {
    get status() { return status; },
    get connected() { return !!(cfg && cfg.token && cfg.gistId); },
    onStatus(fn) { onStatus = fn; },
    // cfgStore: { load(): Promise<cfg|null>, save(cfg): Promise }
    async init(cfgStore) { this.store = cfgStore; cfg = (await cfgStore.load()) || null; setStatus({ state: this.connected ? "ok" : "off" }); },
    async connect(token, progress) {
      cfg = { token: token.trim() };
      setStatus({ state: "busy", error: "" });
      try {
        cfg.gistId = await findOrCreateGist(progress);
        await this.store.save(cfg);
        const remote = await pull();
        setStatus({ state: "ok", at: Date.now() });
        return merge(progress, remote);
      } catch (e) {
        cfg = null;
        setStatus({ state: "error", error: e.message });
        throw e;
      }
    },
    async disconnect() { cfg = null; await this.store.save(null); setStatus({ state: "off", at: null, error: "" }); },
    // Fetch the cloud save and merge it into `progress`. Returns the merged save (or progress if offline).
    async pullMerge(progress) {
      if (!this.connected) return progress;
      try { const remote = await pull(); setStatus({ state: "ok", at: Date.now(), error: "" }); return merge(progress, remote); }
      catch (e) { setStatus({ state: "error", error: e.message }); return progress; }
    },
    // Debounced upload after each save.
    schedulePush(progress) {
      if (!this.connected) return;
      clearTimeout(pushTimer);
      pushTimer = setTimeout(() => push(progress).catch((e) => setStatus({ state: "error", error: e.message })), 2500);
    },
    pushNow(progress) { if (this.connected) { clearTimeout(pushTimer); return push(progress, true).catch((e) => setStatus({ state: "error", error: e.message })); } },
    merge,
  };
})();

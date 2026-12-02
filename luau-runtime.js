"use strict";
/* Browser version of runner.py: runs learner code with the Luau web build inside the
   simulated Roblox world (luau/prelude.luau). Same results as the desktop app.
   The web build has no loadstring, so setup, learner code (+ check) and watch are
   wrapped as functions in one script, and error line numbers are mapped back. */

const LuauRuntime = (() => {
  const REAL_TIMEOUT = 6000;
  const MAX_LINES = 400;
  let worker = null, nextId = 1;
  const pending = new Map();
  let preludeText = null;

  function startWorker() {
    worker = new Worker("luau-worker.js?v=check-2");
    worker.onmessage = (e) => {
      const p = pending.get(e.data.id);
      if (!p) return;
      pending.delete(e.data.id);
      clearTimeout(p.timer);
      p.resolve(e.data);
    };
  }
  async function prelude() {
    if (preludeText === null) preludeText = await (await fetch("luau/prelude.luau")).text();
    return preludeText;
  }
  function exec(script) {
    if (!worker) startWorker();
    const id = nextId++;
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        // ran forever: kill the worker (and anything else queued on it)
        worker.terminate(); worker = null;
        for (const [pid, p] of pending) { clearTimeout(p.timer); p.resolve({ id: pid, out: p.out || "", err: "", timeout: true }); }
        pending.clear();
      }, REAL_TIMEOUT);
      pending.set(id, { resolve, timer });
      worker.postMessage({ id, script });
    });
  }

  // ---------------------------------------------------------------- helpers ported from runner.py
  function longString(s) {
    let level = 0;
    while (s.includes("]" + "=".repeat(level) + "]")) level++;
    const eq = "=".repeat(level);
    return "[" + eq + "[\n" + s + "]" + eq + "]";
  }
  const HINTS = [
    [/attempt to call a nil value/, "You're calling something that doesn't exist. Check the spelling - Luau is case-sensitive (print, not Print)."],
    [/attempt to index nil/, "You used . or : on something that is nil. Maybe a name is misspelled, or the thing doesn't exist (yet)."],
    [/attempt to perform arithmetic/, "You're doing math with something that isn't a number."],
    [/attempt to concatenate/, "'..' only joins text and numbers. Wrap other values in tostring() first."],
    [/attempt to compare/, "You can only compare things of the same kind (number with number, text with text)."],
    [/Expected 'end'/, "Every if, for, while and function needs its own matching 'end'."],
    [/Expected <eof>/, "There's an extra 'end' (or stray code) - an 'end' with nothing to close."],
    [/Expected 'then'/, "An if/elseif line must finish with 'then'."],
    [/Expected 'do'/, "for and while loops need 'do' before the loop body."],
    [/Expected '\)'/, "A bracket was opened with ( but never closed with )."],
    [/Malformed string|Unfinished string|unfinished string/, "A piece of text is missing its closing quote."],
    [/Incomplete statement/, "Each line must DO something: set a variable (x = 1) or call a function (print(x))."],
    [/is not a valid member of/, "That property or child doesn't exist. Check the spelling and capital letters."],
    [/Unable to assign property/, "You gave a property the wrong kind of value."],
    [/Expected ':' not '\.'/, "Methods are called with a colon: part:Destroy(), not part.Destroy()."],
    [/cannot be assigned to/, "You can't change X/Y/Z of a Vector3 directly - set a whole new Vector3.new(...) instead."],
    [/Unable to create an Instance/, 'That class name doesn\'t exist (or isn\'t supported yet). Check the spelling, e.g. "Part".'],
  ];
  const hintFor = (msg) => { for (const [re, h] of HINTS) if (re.test(msg)) return h; return ""; };

  // A syntax error: compile the learner's code on its own ("do return end" stops it from
  // running) so the error points at their line numbers. Returns {msg, line} or null.
  async function syntaxError(code) {
    const r = await exec("do return end\n" + code);
    if (!r.err) return null;
    const first = String(r.err).split("\nstack backtrace:")[0].trim();
    const m = first.match(/^stdin:(\d+): ([\s\S]*)$/);
    if (!m) return { msg: first, line: null, raw: first };
    const text = m[2].replace(/line (\d+)/g, (_, n) => "line " + (n - 1));
    const line = Math.max(1, m[1] - 1);
    return { msg: `Line ${line}: ${text}`, line, raw: text };
  }

  // Build: prelude + wrapped chunks. Returns the script and where each chunk's lines are.
  function assemble(pre, { setup = "", user = "", userLines, watch = "", extraHead = "", harness }) {
    const parts = [extraHead + pre];
    let line = (extraHead + pre).split("\n").length + 1; // next line number
    const add = (text) => { parts.push(text); const start = line; line += text.split("\n").length; return start; };
    add("local __setupFn = " + (setup ? "function()" : "nil"));
    const setupStart = setup ? add(setup) : -1;
    if (setup) add("end");
    add("local __userFn = function()");
    const userStart = add(user);
    add("end");
    add("local __watchFn = " + (watch ? "function()" : "nil"));
    const watchStart = watch ? add(watch) : -1;
    if (watch) add("end");
    add(harness);
    return { script: parts.join("\n"), map: { userStart, userLines, setupStart, setupLines: setup.split("\n").length, watchStart, watchLines: watch.split("\n").length } };
  }

  // "stdin:57: blah" -> {msg, line} relative to the learner's code.
  function cleanError(msg, map) {
    msg = String(msg).split("\nstack backtrace:")[0].trim();
    const m = msg.match(/^stdin:(\d+): ([\s\S]*)$/);
    if (!m) return { msg, line: null };
    const n = +m[1], text = m[2];
    if (n >= map.userStart && n < map.userStart + map.userLines) return { msg: `Line ${n - map.userStart + 1}: ${text}`, line: n - map.userStart + 1 };
    if (n >= map.userStart + map.userLines && n < map.userStart + map.userLines + 400 && (map.watchStart < 0 || n < map.watchStart)) return { msg: `The lesson's check couldn't use your code: ${text}`, line: null };
    return { msg: text, line: null };
  }

  const HARNESS = `
__source = %SOURCE%
if __setupFn then
	__resume(coroutine.create(__setupFn))
	if __Sched.failed then __emit("X", "Lesson setup failed: " .. tostring(__Sched.failed)) return end
end
local __mainDone = false
__resume(coroutine.create(function() __userFn() __mainDone = true end))
local __hasWatch = __watchFn ~= nil
local __watchDone = false
if __hasWatch and not __Sched.failed then
	task.defer(function() __watchFn() __watchDone = true end)
end
__runScheduler(function() return __watchDone end)
__emit("K", string.format("%g", __Sched.clock))
if __Sched.failed then
	local msg = tostring(__Sched.failed)
	local chk = string.match(msg, "^@@CHECK@@(.*)$")
	if chk then __emit("F", chk) else __emit("E", msg) end
elseif __hasWatch then
	if __watchDone then __emit("P", "") else __emit("F", "The checker never finished - your code may be stuck waiting.") end
elseif not __mainDone then
	__emit("T", "")
else
	__emit("P", "")
end
`;

  async function runCode(code, check = "", watch = "", setup = "", retryMissingResult = true) {
    code = (code || "").replace(/\r\n/g, "\n");
    const userLines = code.split("\n").length;
    const user = code + (check ? "\n" + check : "");
    const pre = await prelude();
    const { script, map } = assemble(pre, { setup, user, userLines, watch, harness: HARNESS.replace("%SOURCE%", () => longString(code)) });
    map.userLines = userLines;
    const r = await exec(script);
    const result = { status: "ok", message: "", hint: "", line: null, gameTime: 0, output: [] };
    let final = null;
    for (const raw of r.out.split("\n")) {
      if (raw.startsWith("\x02") && raw[2] === ":") {
        const kind = raw[1], text = raw.slice(3).replace(/\x03/g, "\n");
        if (kind === "W") result.output.push({ kind: "warn", text });
        else if (kind === "K") result.gameTime = parseFloat(text) || 0;
        else if (["P", "C", "E", "F", "T", "X"].includes(kind)) final = [kind, text];
      } else if (raw !== "" || result.output.length) result.output.push({ kind: "print", text: raw });
    }
    while (result.output.length && result.output[result.output.length - 1].kind === "print" && result.output[result.output.length - 1].text === "") result.output.pop();
    if (result.output.length > MAX_LINES) result.output = result.output.slice(0, MAX_LINES).concat([{ kind: "warn", text: `... output cut off after ${MAX_LINES} lines` }]);
    const hasCheck = !!(check || watch);
    if (r.timeout) {
      Object.assign(result, { status: "timeout", message: "Your code ran forever without pausing, so it was stopped.", hint: "A loop with no task.wait() inside would freeze a real Roblox game. Add task.wait() or make sure the loop can end." });
    } else if (r.err && !final) {
      // didn't compile (or crashed outside the harness)
      const se = await syntaxError(code);
      const c = se || cleanError(r.err, map);
      Object.assign(result, { status: "error", message: c.msg, line: c.line, hint: hintFor(se ? se.raw : r.err) });
    } else if (!final) {
      if (retryMissingResult) {
        // Recreate an idle worker without interrupting other queued requests.
        if (worker && pending.size === 0) { worker.terminate(); worker = null; }
        return runCode(code, check, watch, setup, false);
      }
      Object.assign(result, { status: "ungraded", message: "The checker returned no result. Your answer is still in the editor. Press CHECK to retry." });
    } else {
      const [kind, text] = final;
      if (kind === "P") result.status = hasCheck ? "passed" : "ok";
      else if (kind === "C" || kind === "E") { const c = cleanError(text, map); Object.assign(result, { status: "error", message: c.msg, line: c.line, hint: hintFor(text) }); }
      else if (kind === "F") Object.assign(result, { status: "failed", message: text });
      else if (kind === "T") Object.assign(result, { status: hasCheck ? "failed" : "ok", message: "Your code was still running after 60 seconds of game time, so the test stopped it." });
      else if (kind === "X") Object.assign(result, { status: "error", message: text, hint: "This is a bug in the lesson, not your code." });
    }
    if (result.status === "error" && result.message) result.output.push({ kind: "error", text: result.message });
    return result;
  }

  // ---------------------------------------------------------------- world mode (3D playground)
  const luauValue = (v) => {
    if (v === null || v === undefined) return "nil";
    if (typeof v === "boolean") return v ? "true" : "false";
    if (typeof v === "number") return isFinite(v) ? String(v) : "0";
    if (typeof v === "string") return JSON.stringify(v);
    if (Array.isArray(v)) return "{" + v.map(luauValue).join(",") + "}";
    if (typeof v === "object") return "{" + Object.entries(v).map(([k, x]) => `[${JSON.stringify(k)}]=${luauValue(x)}`).join(",") + "}";
    return "nil";
  };
  const WORLD_HARNESS = `
local __inputs = %INPUTS%
__Sched.limit = %HORIZON%
if __setupFn then __resume(coroutine.create(__setupFn)) end
__resume(coroutine.create(__userFn))
local __player = nil
task.delay(0.05, function()
	__player = game:GetService("Players"):GetPlayers()[1] or __addPlayer("You")
end)
local function __apply(inp)
	local p = __player
	if not p or p.Parent == nil then return end
	if inp.type == "respawn" then p:LoadCharacter() return end
	local char = p.Character
	local root = char and char:FindFirstChild("HumanoidRootPart")
	if root and inp.pos then root.Position = Vector3.new(inp.pos[1], inp.pos[2], inp.pos[3]) end
	local part, gone = __byId(inp.part or -1)
	if not part or gone then return end
	if inp.type == "touch" and root then
		__fire(part, "Touched", root)
	elseif inp.type == "untouch" and root then
		__fire(part, "TouchEnded", root)
	elseif inp.type == "click" then
		local cd = part:FindFirstChildWhichIsA("ClickDetector") or (part.Parent and part.Parent:FindFirstChildWhichIsA("ClickDetector"))
		if cd then __fire(cd, "MouseClick", p) end
	elseif inp.type == "prompt" then
		local pr = part:FindFirstChildWhichIsA("ProximityPrompt") or (part.Parent and part.Parent:FindFirstChildWhichIsA("ProximityPrompt"))
		if pr then __fire(pr, "Triggered", p) end
	end
end
for _, inp in __inputs do
	task.delay(inp.t, __apply, inp)
end
__runScheduler()
__emit("K", string.format("%g", __Sched.clock))
__emit("P", "")
`;

  async function runWorld(code, setup = "", inputs = [], horizon = 30) {
    code = (code || "").replace(/\r\n/g, "\n");
    const userLines = code.split("\n").length;
    const clean = (inputs || []).filter((i) => i && typeof i.t === "number").map((i) => {
      const o = { t: i.t, type: String(i.type || "") };
      if (Number.isInteger(i.part)) o.part = i.part;
      if (Array.isArray(i.pos) && i.pos.length === 3) o.pos = i.pos.map(Number);
      return o;
    });
    const pre = await prelude();
    const harness = WORLD_HARNESS.replace("%INPUTS%", () => luauValue(clean)).replace("%HORIZON%", String(Math.max(1, Math.min(+horizon || 30, 600))));
    const { script, map } = assemble(pre, { setup, user: code, userLines, harness, extraHead: "__RECORD = true\n" });
    map.userLines = userLines;
    const r = await exec(script);
    const result = { status: "ok", message: "", hint: "", line: null, events: [], gameTime: 0 };
    if (r.timeout) Object.assign(result, { status: "timeout", message: "Your code ran forever without pausing, so it was stopped.", hint: "A loop with no task.wait() inside would freeze a real Roblox game." });
    const events = [];
    for (const raw of r.out.split("\n")) {
      if (!raw.startsWith("\x02") || raw[2] !== ":") continue;
      const kind = raw[1], text = raw.slice(3).replace(/\x03/g, "\n");
      if (kind === "R") { try { events.push(JSON.parse(text)); } catch (e) { /* skip */ } }
      else if (kind === "K") result.gameTime = parseFloat(text) || 0;
      else if (kind === "X") Object.assign(result, { status: "error", message: text });
    }
    if (r.err && !r.timeout && !events.length) {
      const se = await syntaxError(code);
      const c = se || cleanError(r.err, map);
      Object.assign(result, { status: "error", message: c.msg, line: c.line, hint: hintFor(se ? se.raw : r.err) });
    }
    for (const ev of events) {
      if (ev.length >= 4 && ev[1] === "O" && ev[2] === "error") {
        const c = cleanError(ev[3], map);
        ev[3] = c.msg;
        const h = hintFor(c.msg);
        if (h) ev.push(h);
      }
    }
    result.events = events;
    return result;
  }

  return { runCode, runWorld };
})();

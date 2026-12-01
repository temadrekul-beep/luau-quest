// Runs Luau scripts off the main thread (so an infinite loop can't freeze the page;
// the page just terminates this worker). Uses the official Luau web build, with its
// WebAssembly split into vendor/luau.wasm.
let lines = [];
console.log = (...a) => { lines.push(a.join(" ")); };
self.Module = { onRuntimeInitialized() { ready(); } };
let readyResolve;
const isReady = new Promise((r) => (readyResolve = r));
function ready() { readyResolve(); }

(async () => {
  const buf = await (await fetch("vendor/luau.wasm")).arrayBuffer();
  self.__LUAU_WASM = new Uint8Array(buf);
  importScripts("vendor/luau-loader.js");
})();

self.onmessage = async (e) => {
  await isReady;
  const { id, script } = e.data;
  lines = [];
  let err = "";
  try {
    err = self.Module.ccall("executeScript", "string", ["string"], [script]) || "";
  } catch (ex) {
    err = "Internal error: " + ex.message;
  }
  self.postMessage({ id, out: lines.join("\n"), err });
};

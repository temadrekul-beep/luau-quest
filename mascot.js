"use strict";
/* Lu, the Luau Quest mascot: layered SVG art, shop catalog, personalities and item actions.
   Art is hand-built vector shapes in the app's flat, rounded style (no outlines, soft shading).
   Coordinates: the mascot lives in a 240 x 260 viewBox. Held items are drawn with their grip
   at (0,0), pointing up, so a hand can carry them. */

const MASCOT = (() => {
  // ------------------------------------------------------------------ palette
  const C = {
    body: "#58cc02", bodyDark: "#46a302", belly: "#89e219", feet: "#3f8f00", ink: "#3c3c3c",
    mouth: "#4a1f1f", tongue: "#ff7a8a", cheek: "#ff9eb5", gold: "#ffc800", goldDark: "#e0a100",
  };

  // Shared gradients/patterns (identical in every SVG, so duplicate ids are harmless).
  const DEFS = `
    <linearGradient id="lqGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1b8"/><stop offset=".45" stop-color="#f2c84b"/><stop offset="1" stop-color="#b8860b"/></linearGradient>
    <linearGradient id="lqGoldV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a6"/><stop offset=".5" stop-color="#e9b93a"/><stop offset="1" stop-color="#b8860b"/></linearGradient>
    <linearGradient id="lqGeek" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff4fa3"/><stop offset=".5" stop-color="#8a4dff"/><stop offset="1" stop-color="#29c6ff"/></linearGradient>
    <linearGradient id="lqSilver" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8c949e"/><stop offset=".35" stop-color="#eef1f4"/><stop offset="1" stop-color="#8c949e"/></linearGradient>
    <linearGradient id="lqWood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5e2a12"/><stop offset=".5" stop-color="#8b4a24"/><stop offset="1" stop-color="#5e2a12"/></linearGradient>
    <linearGradient id="lqAmber" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6b3608"/><stop offset=".4" stop-color="#a65d12"/><stop offset="1" stop-color="#6b3608"/></linearGradient>
    <linearGradient id="lqCan" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#056b2f"/><stop offset=".4" stop-color="#14a84f"/><stop offset="1" stop-color="#056b2f"/></linearGradient>
    <radialGradient id="lqEmber"><stop offset="0" stop-color="#fff3a0"/><stop offset=".45" stop-color="#ff8a1f"/><stop offset="1" stop-color="#ff3d00" stop-opacity="0"/></radialGradient>
    <pattern id="lqKnit" width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="#17171a"/><rect width="3" height="7" fill="#222226"/></pattern>
    <clipPath id="lqBody"><rect x="50" y="60" width="140" height="170" rx="46"/></clipPath>
    <clipPath id="lqEyeL"><ellipse cx="96" cy="116" rx="21" ry="23"/></clipPath>
    <clipPath id="lqEyeR"><ellipse cx="144" cy="116" rx="21" ry="23"/></clipPath>`;

  // ------------------------------------------------------------------ held items (grip at 0,0)
  const HELD = {
    glock: () => `<g transform="rotate(-6)">
      <path d="M-7 -6 L7 -6 L9 12 Q9 15 6 15 L-5 15 Q-8 15 -8 12 Z" fill="#24272c"/>
      <path d="M-5 -1h11M-5 3h11.5M-5 7h12" stroke="#30343a" stroke-width="1.3"/>
      <rect x="-8" y="-7.5" width="42" height="5.5" rx="1.5" fill="#24272c"/>
      <path d="M6 -3 Q6 6 13 6 L18 6 L18 -2.5" fill="none" stroke="#24272c" stroke-width="2.6"/>
      <path d="M12 -2 Q11 2 13 4" stroke="#0e0f11" stroke-width="1.7" fill="none" stroke-linecap="round"/>
      <rect x="-9" y="-17" width="51" height="10.5" rx="2" fill="#30343a"/>
      <rect x="-8" y="-16" width="49" height="2.2" rx="1" fill="#4b515a"/>
      <path d="M-6 -14.5v6.5M-3.8 -14.5v6.5M-1.6 -14.5v6.5" stroke="#1c1f23" stroke-width="1"/>
      <rect x="38.5" y="-19" width="2.2" height="2.2" fill="#30343a"/><rect x="-6.5" y="-19" width="3.4" height="2.2" fill="#30343a"/>
      <text x="17" y="-9.6" font-size="3.8" fill="#a4aab2" font-family="Arial Black,Arial" font-weight="900" letter-spacing=".2">GLOCK</text>
    </g>`,
    geekbar: (o = {}) => `<g>
      <rect x="-6" y="-55" width="12" height="10" rx="3.5" fill="#1b1b1b"/>
      <rect x="-11.5" y="-47" width="23" height="47" rx="7" fill="url(#lqGeek)"/>
      <rect x="-9.5" y="-45" width="4" height="40" rx="2" fill="#fff" opacity=".22"/>
      <rect x="-7.5" y="-38" width="15" height="14" rx="4" fill="#0c0c18"/>
      <text x="0" y="-28.2" font-size="6.5" text-anchor="middle" fill="${o.lit ? "#7dffb0" : "#39d98a"}" font-family="Consolas,monospace" font-weight="700">88</text>
      <text x="0" y="-12" font-size="4" text-anchor="middle" fill="#fff" font-family="Arial Black,Arial" font-weight="900">GEEK</text>
      <text x="0" y="-7.5" font-size="4" text-anchor="middle" fill="#fff" font-family="Arial Black,Arial" font-weight="900">BAR</text>
      <text x="0" y="-3" font-size="2.6" text-anchor="middle" fill="#fff" opacity=".85" font-family="Arial" font-weight="700" letter-spacing=".6">PULSE</text>
      ${o.lit ? `<rect x="-11.5" y="-47" width="23" height="47" rx="7" fill="#fff" opacity=".18"/>` : ""}
    </g>`,
    muha: (o = {}) => `<g>
      <rect x="-9.5" y="-60" width="19" height="60" rx="9.5" fill="#151517"/>
      <path d="M-9.5 -50.5 A9.5 9.5 0 0 1 9.5 -50.5 V-44 H-9.5 Z" fill="url(#lqGoldV)"/>
      <rect x="-9.5" y="-45" width="19" height="1.6" fill="#7a5a0a"/>
      <rect x="-7.5" y="-57" width="3" height="10" rx="1.5" fill="#fff" opacity=".4"/>
      <circle cx="0" cy="-37" r="5" fill="#2a1d08" stroke="url(#lqGold)" stroke-width="1.1"/>
      <text x="0" y="-34.6" font-size="6.4" text-anchor="middle" fill="#f2c84b" font-family="Georgia,serif" font-weight="700">M</text>
      <path d="M-3 -32.4 v2.6 a.9 .9 0 0 0 1.8 0 v-2.2 M1.2 -32.4 v4 a.9 .9 0 0 0 1.8 0 v-3.6" fill="#e9b93a"/>
      <g transform="rotate(-90 0 -18)"><rect x="-7" y="-23" width="14" height="10" rx="2" fill="#1e88ff"/><rect x="-7" y="-18" width="14" height="5" rx="1.5" fill="#ff4fa3"/>
        <text x="0" y="-19.2" font-size="3" text-anchor="middle" fill="#fff" font-family="Arial Black,Arial" font-weight="900">BLUE</text>
        <text x="0" y="-14.4" font-size="2.6" text-anchor="middle" fill="#fff" font-family="Arial Black,Arial" font-weight="900">SLUSHIE</text></g>
      <circle cx="0" cy="-7.5" r="5.2" fill="#000" stroke="url(#lqGold)" stroke-width="1.2"/>
      ${o.lit ? `<circle cx="0" cy="-7.5" r="3.4" fill="#7fd6ff" opacity=".9"/>` : ""}
    </g>`,
    bigchief: (o = {}) => `<g>
      <path d="M-10.5 -40 Q-11 -53 -4 -54 L4 -54 Q11 -53 10.5 -40 Z" fill="url(#lqWood)"/>
      <path d="M-7 -51 Q-5 -45 -7 -41 M-2 -53 Q0 -47 -2 -41 M4 -52 Q6 -46 4 -41" stroke="#4a1f0b" stroke-width=".8" fill="none" opacity=".7"/>
      <rect x="-12.5" y="-42" width="25" height="5" rx="1" fill="#f2a900"/><rect x="-.5" y="-42" width="1" height="5" fill="#d9e3ea"/>
      <rect x="-13.5" y="-38" width="27" height="38" rx="5" fill="url(#lqGold)"/>
      <rect x="-10.5" y="-34.5" width="21" height="29" rx="3" fill="#0b0b0b"/>
      <text x="0" y="-30.2" font-size="2.9" text-anchor="middle" fill="#e9b93a" font-family="Georgia,serif" font-weight="700" letter-spacing=".2">BIG CHIEF</text>
      <text x="0" y="-24.4" font-size="4.6" text-anchor="middle" fill="#ff9d1c" font-family="Arial Black,Arial" font-weight="900">DUO</text>
      <text x="-8.6" y="-24.6" font-size="1.7" fill="#ff5a4f" font-family="Arial" font-weight="700">BERRY</text>
      <text x="4.4" y="-24.6" font-size="1.7" fill="#ff5a4f" font-family="Arial" font-weight="700">PINE</text>
      <text x="-8" y="-15" font-size="5.2" fill="${o.lit ? "#fff" : "#e8e8e8"}" font-family="Consolas,monospace" font-weight="700">100</text>
      <rect x="3" y="-19" width="5.5" height="3.2" rx=".6" fill="none" stroke="#fff" stroke-width=".7"/><rect x="3.8" y="-18.3" width="3.6" height="1.8" fill="#fff"/>
      <rect x="-4.5" y="-11.4" width="9" height="3.4" rx="1.7" fill="none" stroke="#bbb" stroke-width=".5"/>
      <text x="0" y="-8.9" font-size="2.2" text-anchor="middle" fill="#fff" font-family="Arial" font-weight="700">DUO V3</text>
      ${o.lit ? `<rect x="-10.5" y="-34.5" width="21" height="29" rx="3" fill="#ff9d1c" opacity=".14"/>` : ""}
    </g>`,
    joint: (o = {}) => `<g>
      <path d="M-2.4 0 L2.4 0 L2.6 -7 L-2.6 -7 Z" fill="#c99a5b"/>
      <path d="M-2.6 -7 L2.6 -7 L4.4 -38 L-4.4 -38 Z" fill="#f8f4ea"/>
      <path d="M-1 -9 L-1.6 -36 M1.4 -10 L2.2 -35" stroke="#e6dcc6" stroke-width=".7"/>
      ${o.lit ? `<path d="M-4.4 -38 L4.4 -38 L3.8 -42 L-3.8 -42 Z" fill="#8f8f8f"/><circle cx="0" cy="-42" r="7" fill="url(#lqEmber)"/><circle cx="0" cy="-41.5" r="2.6" fill="#ff6a1a"/>`
               : `<path d="M-4.4 -38 Q0 -46 4.4 -38 Z" fill="#f8f4ea"/><path d="M0 -44 L0.8 -47" stroke="#f8f4ea" stroke-width="1.6" stroke-linecap="round"/>`}
    </g>`,
    blunt: (o = {}) => `<g>
      <rect x="-3.8" y="-42" width="7.6" height="42" rx="3.4" fill="#6b4423"/>
      <path d="M-2 -40 Q0 -30 -2 -18 Q0 -8 -2 -2 M1.6 -38 Q3 -26 1.4 -12" stroke="#4e3018" stroke-width=".9" fill="none"/>
      <rect x="-3" y="-40" width="1.6" height="36" rx=".8" fill="#fff" opacity=".12"/>
      ${o.lit ? `<rect x="-3.8" y="-46" width="7.6" height="5" rx="1.5" fill="#8a8a8a"/><circle cx="0" cy="-46" r="7.5" fill="url(#lqEmber)"/><circle cx="0" cy="-45.5" r="2.8" fill="#ff6a1a"/>` : ""}
    </g>`,
    buds: () => `<g transform="translate(0 -4)">
      <ellipse cx="0" cy="-14" rx="12" ry="15" fill="#4e8a32"/>
      <circle cx="-7" cy="-21" r="7" fill="#64a843"/><circle cx="6" cy="-25" r="7.5" fill="#5c9e3c"/><circle cx="0" cy="-31" r="6.5" fill="#6fb34b"/>
      <circle cx="8" cy="-13" r="6.5" fill="#5c9e3c"/><circle cx="-8" cy="-9" r="6" fill="#64a843"/><circle cx="1" cy="-6" r="6" fill="#4e8a32"/>
      <circle cx="-3" cy="-16" r="7" fill="#7d4fa0" opacity=".45"/><circle cx="7" cy="-20" r="4" fill="#7d4fa0" opacity=".35"/>
      <path d="M-9 -24 q2 -3 0 -5 M4 -29 q3 -2 2 -5 M9 -15 q3 1 4 -2 M-6 -11 q-3 0 -4 -3 M2 -18 q2 2 5 1 M-2 -33 q1 -3 -1 -5" stroke="#ff8a1f" stroke-width="1.3" fill="none" stroke-linecap="round"/>
      ${[[-5, -26], [3, -22], [-1, -12], [7, -9], [-8, -16], [4, -31], [0, -20], [-4, -6]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".9" fill="#fff" opacity=".85"/>`).join("")}
      <path d="M-2 -1 L0 4 L2 -1" fill="#6b4f2a"/>
    </g>`,
    cup: (o = {}) => `<g>
      <path d="M-13.5 -36 L13.5 -36 L9.5 0 L-9.5 0 Z" fill="#fbfbf6"/>
      <path d="M-13.1 -32.5 L13.1 -32.5" stroke="#e3e3da" stroke-width="1.4"/>
      <path d="M-10.6 -10 L10.6 -10" stroke="#ececE4" stroke-width="1"/>
      <path d="M-9 -30 L-6.6 -3" stroke="#fff" stroke-width="2.2" opacity=".9"/>
      <ellipse cx="0" cy="-36" rx="13.5" ry="3.4" fill="#e6e6dd"/>
      ${o.filled ? `<ellipse cx="0" cy="-35.6" rx="11.8" ry="2.6" fill="#7b2cbf"/><ellipse cx="-3" cy="-36" rx="4" ry="1" fill="#b388eb" opacity=".8"/>` : `<ellipse cx="0" cy="-35.6" rx="11.8" ry="2.6" fill="#f3f3ec"/>`}
      ${[[-6, -20], [4, -24], [1, -14], [-3, -27], [6, -12]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".7" fill="#e4e4da"/>`).join("")}
    </g>`,
    cash: () => `<g transform="rotate(-12)">
      ${[0, 1, 2, 3].map((i) => `<rect x="${-15 + i * 0.6}" y="${-10 - i * 2.4}" width="30" height="14" rx="1.6" fill="${i % 2 ? "#6db35d" : "#7cc36b"}" stroke="#4f8f43" stroke-width=".6"/>`).join("")}
      <rect x="-14" y="-17.4" width="30" height="14" rx="1.6" fill="#86cf74" stroke="#4f8f43" stroke-width=".6"/>
      <circle cx="1" cy="-10.4" r="4" fill="none" stroke="#4f8f43" stroke-width=".8"/><text x="1" y="-8.6" font-size="5" text-anchor="middle" fill="#3f7a35" font-family="Georgia,serif" font-weight="700">$</text>
      <rect x="-4" y="-19" width="7" height="22" fill="#f2d13c"/><text x="-.5" y="-6" font-size="2.6" text-anchor="middle" fill="#7a5a0a" font-family="Arial" font-weight="900" transform="rotate(-90 -.5 -8)">$10K</text>
    </g>`,
    energy: () => `<g>
      <rect x="-7" y="-30" width="14" height="30" rx="2.4" fill="#141414"/>
      <rect x="-6" y="-33" width="12" height="4" rx="1.6" fill="url(#lqSilver)"/>
      <path d="M-4 -24 l3 9 l-1 -7 l3 8 l-1 -7 l4 9" stroke="#a6ff00" stroke-width="1.7" fill="none" stroke-linejoin="round"/>
      <text x="0" y="-4" font-size="3.6" text-anchor="middle" fill="#a6ff00" font-family="Arial Black,Arial" font-weight="900">VOLT</text>
      <rect x="-5.5" y="-28" width="2" height="24" rx="1" fill="#fff" opacity=".18"/>
    </g>`,
    coffee: () => `<g>
      <path d="M8 -20 q8 0 8 7 q0 7 -8 7" stroke="#fff" stroke-width="3" fill="none"/>
      <rect x="-10" y="-26" width="20" height="26" rx="3" fill="#fff"/>
      <ellipse cx="0" cy="-26" rx="10" ry="2.6" fill="#6f4e37"/>
      <rect x="-10" y="-17" width="20" height="5" fill="#58cc02"/>
    </g>`,
    book: () => `<g transform="rotate(-8)">
      <rect x="-13" y="-34" width="26" height="34" rx="2" fill="#1cb0f6"/><rect x="-13" y="-34" width="4" height="34" fill="#1899d6"/>
      <rect x="11" y="-32" width="2" height="30" fill="#fff"/>
      <text x="2" y="-20" font-size="5.6" text-anchor="middle" fill="#fff" font-family="Arial Black,Arial" font-weight="900">LUAU</text>
      <text x="2" y="-14" font-size="3" text-anchor="middle" fill="#ddf4ff" font-family="Arial" font-weight="700">for nerds</text>
    </g>`,
    boombox: () => `<g transform="translate(0 4)">
      <path d="M-14 -30 Q-14 -38 0 -38 Q14 -38 14 -30" stroke="#555" stroke-width="2.4" fill="none"/>
      <rect x="-22" y="-30" width="44" height="26" rx="4" fill="#3a3f47"/>
      <circle cx="-12" cy="-16" r="8" fill="#22262c"/><circle cx="-12" cy="-16" r="4" fill="#5b616b"/>
      <circle cx="12" cy="-16" r="8" fill="#22262c"/><circle cx="12" cy="-16" r="4" fill="#5b616b"/>
      <rect x="-5" y="-27" width="10" height="6" rx="1" fill="#1cb0f6"/><rect x="-4" y="-18" width="8" height="2" fill="#ff4b4b"/>
    </g>`,
    finger: () => `<g transform="rotate(-6)">
      <path d="M-12 0 L-12 -24 Q-12 -30 -6 -30 L-2 -30 L-2 -50 Q-2 -55 3 -55 Q8 -55 8 -50 L8 -30 L10 -30 Q14 -30 14 -24 L14 0 Z" fill="#ff4b4b"/>
      <path d="M-10 -26 h22" stroke="#ea2b2b" stroke-width="1.2"/>
      <text x="1" y="-7" font-size="14" text-anchor="middle" fill="#fff" font-family="Arial Black,Arial" font-weight="900">W</text>
    </g>`,
  };

  // Props that appear during actions (also used as shop icons).
  const PROPS = {
    grinder: (o = {}) => `<g>
      <rect x="-11" y="-15" width="22" height="15" rx="3" fill="url(#lqSilver)"/>
      <path d="M-8 -13v11M-4 -13v11M0 -13v11M4 -13v11M8 -13v11" stroke="#7d858f" stroke-width=".8"/>
      <g transform="rotate(${o.twist || 0} 0 -19)"><rect x="-11.5" y="-23" width="23" height="8" rx="3" fill="#43b02a"/><rect x="-11.5" y="-23" width="23" height="2.4" rx="1.2" fill="#7fe05a"/>
      <path d="M-7 -21v4M-2 -21v4M3 -21v4M8 -21v4" stroke="#2f8a1c" stroke-width="1"/></g>
    </g>`,
    papers: () => `<g>
      <path d="M-14 -16 h28 l-2 -3 h-24 Z" fill="#e9dcc0"/>
      <rect x="-14" y="-16" width="28" height="16" rx="1.4" fill="#c4975a"/>
      <rect x="-14" y="-16" width="28" height="2.6" fill="#a87b42"/>
      <text x="0" y="-6.4" font-size="8" text-anchor="middle" fill="#3b2412" font-family="Georgia,serif" font-weight="900" letter-spacing=".5">RAW</text>
      <text x="0" y="-2" font-size="2.3" text-anchor="middle" fill="#3b2412" font-family="Arial" font-weight="700">KING SIZE SLIM</text>
    </g>`,
    leaf: () => `<g>
      <path d="M-4 -30 Q-6 -40 -1 -44 Q2 -36 1 -30 Z M2 -30 Q4 -41 9 -42 Q8 -34 5 -30 Z" fill="#5a3a1e"/>
      <path d="M-12 -30 H12 L11 0 H-11 Z" fill="#6b4423"/>
      <path d="M-12 -30 H12 L11 -24 H-11 Z" fill="#4e3018"/>
      <path d="M-9 -20 H9 V-8 H-9 Z" fill="#c9a24a"/>
      <text x="0" y="-15.6" font-size="3.4" text-anchor="middle" fill="#3b2412" font-family="Georgia,serif" font-weight="700">BACKWOODS</text>
      <text x="0" y="-10.6" font-size="2.4" text-anchor="middle" fill="#3b2412" font-family="Arial" font-weight="700">5 CIGARS</text>
      <path d="M-11 -3 H11" stroke="#4e3018" stroke-width="1"/>
    </g>`,
    sheet: (o = {}) => `<g>
      <rect x="-16" y="-6" width="32" height="8" rx="1" fill="${o.leaf ? "#5a3a1e" : "#f3ead6"}"/>
      ${o.full ? `<path d="M-12 -5 q4 -3 8 0 q4 -3 8 0 q4 -3 8 0" fill="#5c9e3c"/>${[-10, -5, 0, 5, 10].map((x) => `<circle cx="${x}" cy="-4.5" r="1.6" fill="#4e8a32"/>`).join("")}` : ""}
    </g>`,
    rolled: (o = {}) => `<g transform="rotate(90)"><g transform="translate(0 20)">${o.leaf ? HELD.blunt() : HELD.joint()}</g></g>`,
    lighter: (o = {}) => `<g>
      <rect x="-4.5" y="-17" width="9" height="17" rx="2" fill="#e63946"/><rect x="-4.5" y="-21" width="9" height="5" rx="1" fill="url(#lqSilver)"/>
      ${o.on ? `<path d="M0 -34 Q-5 -26 -2.5 -22 Q0 -20 2.5 -22 Q5 -26 0 -34 Z" fill="#ffb703"/><path d="M0 -29 Q-2.4 -25 -1 -23 Q0 -22 1 -23 Q2.4 -25 0 -29 Z" fill="#fff3a0"/>` : ""}
    </g>`,
    bottle: () => `<g>
      <rect x="-5.5" y="-40" width="11" height="6" rx="1.4" fill="#fff"/>
      <rect x="-9" y="-35" width="18" height="35" rx="3.4" fill="url(#lqAmber)"/>
      <rect x="-9" y="-29" width="18" height="18" fill="#fff"/>
      <text x="0" y="-23.5" font-size="3.3" text-anchor="middle" fill="#d6213a" font-family="Arial Black,Arial" font-style="italic" font-weight="900">WOCKHARDT</text>
      <path d="M-5 -14 A6 6 0 1 1 5 -14" stroke="#f39200" stroke-width="1.6" fill="none"/>
      <text x="0" y="-18.6" font-size="2" text-anchor="middle" fill="#222" font-family="Arial" font-weight="700">PROMETHAZINE</text>
      <rect x="-7.5" y="-33" width="2" height="30" rx="1" fill="#fff" opacity=".25"/>
    </g>`,
    sprite: () => `<g>
      <rect x="-7" y="-28" width="14" height="28" rx="2.4" fill="url(#lqCan)"/>
      <rect x="-6" y="-31" width="12" height="4" rx="1.6" fill="url(#lqSilver)"/>
      <path d="M-7 -8 Q0 -18 7 -22 L7 -17 Q0 -12 -7 -3 Z" fill="#ffe14d"/>
      <text x="0" y="-12" font-size="4" text-anchor="middle" fill="#fff" font-family="Arial Black,Arial" font-weight="900" font-style="italic" transform="rotate(-18 0 -12)">Sprite</text>
    </g>`,
  };

  // ------------------------------------------------------------------ worn items
  // Each returns {back, body (clipped to the body), front (over face), sleeve, lid, hideSprout, hideCheeks}
  const WEAR = {
    // --- outfits
    tee: () => ({ body: `<path d="M50 156 Q88 146 98 149 Q120 168 142 149 Q152 146 190 156 V240 H50 Z" fill="#fff"/><path d="M98 149 Q120 168 142 149" stroke="#e5e5e5" stroke-width="4" fill="none"/>`, sleeve: "#ffffff" }),
    hoodie: () => ({ body: `<path d="M50 152 H190 V240 H50 Z" fill="#9aa3ad"/><rect x="86" y="196" width="68" height="28" rx="11" fill="#8a939d"/>
      <path d="M84 150 Q120 182 156 150" stroke="#7f8892" stroke-width="11" fill="none" stroke-linecap="round"/>
      <path d="M110 162 L108 190 M130 162 L132 190" stroke="#eef1f4" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="108" cy="191" r="2.2" fill="#eef1f4"/><circle cx="132" cy="191" r="2.2" fill="#eef1f4"/>`, sleeve: "#9aa3ad" }),
    puffer: () => ({ body: `<path d="M50 150 H190 V240 H50 Z" fill="#1f1f22"/>
      <path d="M50 172 Q120 178 190 172 M50 194 Q120 200 190 194 M50 216 Q120 222 190 216" stroke="#36363c" stroke-width="3.5" fill="none"/>
      <path d="M62 160 q6 -4 14 -2 M60 182 q6 -4 14 -2 M60 204 q6 -4 14 -2" stroke="#fff" stroke-width="2.4" opacity=".16" fill="none" stroke-linecap="round"/>
      <rect x="88" y="142" width="64" height="16" rx="8" fill="#2a2a2e"/><path d="M120 158 V240" stroke="#55555c" stroke-width="2.2"/>`, sleeve: "#1f1f22" }),
    tracksuit: () => ({ body: `<path d="M50 150 H190 V240 H50 Z" fill="#d62839"/>
      <rect x="64" y="150" width="4" height="90" fill="#fff"/><rect x="71" y="150" width="4" height="90" fill="#fff"/>
      <rect x="165" y="150" width="4" height="90" fill="#fff"/><rect x="172" y="150" width="4" height="90" fill="#fff"/>
      <rect x="96" y="143" width="48" height="13" rx="6" fill="#b51f2e"/><path d="M120 150 V240" stroke="#fff" stroke-width="2"/><circle cx="120" cy="160" r="2.2" fill="#fff"/>`, sleeve: "#d62839" }),
    suit: () => ({ body: `<path d="M50 150 H190 V240 H50 Z" fill="#1e2a44"/><path d="M102 150 L120 196 L138 150 Z" fill="#fff"/>
      <path d="M116 156 L124 156 L127 186 L120 195 L113 186 Z" fill="#c1121f"/><path d="M116 156 L124 156 L122 161 L118 161 Z" fill="#9b0e19"/>
      <path d="M102 150 L120 196 L104 204 L90 160 Z" fill="#17213a"/><path d="M138 150 L120 196 L136 204 L150 160 Z" fill="#17213a"/>
      <circle cx="120" cy="208" r="2.6" fill="#0f1628"/><circle cx="120" cy="222" r="2.6" fill="#0f1628"/>
      <path d="M148 172 l10 -2 l1 5 l-10 2 Z" fill="#fff"/>`, sleeve: "#1e2a44" }),
    labcoat: () => ({ body: `<path d="M50 150 H190 V240 H50 Z" fill="#f7f9fc"/><path d="M104 150 L120 204 L136 150 Z" fill="#6fa8dc"/>
      <path d="M104 150 L120 204 M136 150 L120 204" stroke="#dde3ea" stroke-width="2.4"/><path d="M120 204 V240" stroke="#dde3ea" stroke-width="2"/>
      <rect x="142" y="178" width="22" height="18" rx="3" fill="#eef1f6" stroke="#d9dee6" stroke-width="1.4"/>
      <rect x="146" y="170" width="3" height="12" rx="1" fill="#1cb0f6"/><rect x="151" y="172" width="3" height="10" rx="1" fill="#ff4b4b"/><rect x="156" y="171" width="3" height="11" rx="1" fill="#58cc02"/>`, sleeve: "#f7f9fc" }),
    jersey: () => ({ body: `<path d="M50 150 H190 V240 H50 Z" fill="#fdb927"/><path d="M50 150 H70 V240 H50 Z M170 150 H190 V240 H170 Z" fill="#552583"/>
      <path d="M96 150 Q120 176 144 150" stroke="#552583" stroke-width="6" fill="none"/>
      <text x="120" y="216" font-size="30" text-anchor="middle" fill="#552583" font-family="Arial Black,Arial" font-weight="900">23</text>`, sleeve: null }),
    // --- head
    durag: () => ({
      back: `<path d="M74 78 Q38 118 46 176 Q52 182 58 174 Q54 130 84 92 Z" fill="#141416"/><path d="M70 90 Q48 124 52 166" stroke="#2c2c31" stroke-width="2" fill="none"/>`,
      body: `<path d="M40 40 H200 V93 Q160 101 120 99 Q80 101 40 93 Z" fill="#141416"/><path d="M120 58 V98" stroke="#2c2c31" stroke-width="2.4"/>
        <path d="M70 70 Q90 62 108 64" stroke="#fff" stroke-width="5" opacity=".18" fill="none" stroke-linecap="round"/><path d="M134 66 Q150 64 166 72" stroke="#fff" stroke-width="3" opacity=".12" fill="none" stroke-linecap="round"/>`,
      hideSprout: true,
    }),
    skimask: () => ({
      body: `<path fill="url(#lqKnit)" fill-rule="evenodd" d="M40 50 H200 V174 H40 Z
        M75 116 a21 23 0 1 0 42 0 a21 23 0 1 0 -42 0 Z M123 116 a21 23 0 1 0 42 0 a21 23 0 1 0 -42 0 Z M100 151 a20 12 0 1 0 40 0 a20 12 0 1 0 -40 0 Z"/>
        <ellipse cx="96" cy="116" rx="22.5" ry="24.5" fill="none" stroke="#2c2c31" stroke-width="3.5"/><ellipse cx="144" cy="116" rx="22.5" ry="24.5" fill="none" stroke="#2c2c31" stroke-width="3.5"/>
        <ellipse cx="120" cy="151" rx="21.5" ry="13.5" fill="none" stroke="#2c2c31" stroke-width="3.5"/>
        <rect x="40" y="166" width="160" height="9" fill="#26262b"/>`,
      hideSprout: true, hideCheeks: true, lid: "#17171a",
    }),
    beanie: () => ({ front: `<circle cx="120" cy="50" r="12" fill="#fff"/><circle cx="116" cy="46" r="4" fill="#fff" opacity=".6"/>`,
      body: `<path d="M40 40 H200 V92 H40 Z" fill="#ff7b00"/><rect x="40" y="78" width="160" height="17" fill="#e56a00"/>
        <path d="M58 80v13M70 80v13M82 80v13M94 80v13M106 80v13M118 80v13M130 80v13M142 80v13M154 80v13M166 80v13M178 80v13" stroke="#cc5e00" stroke-width="2"/>`, hideSprout: true }),
    capback: () => ({ back: `<ellipse cx="120" cy="61" rx="48" ry="7" fill="#1590c9"/>`,
      body: `<path d="M40 40 H200 V90 Q120 97 40 90 Z" fill="#1cb0f6"/><path d="M120 60 V92" stroke="#1590c9" stroke-width="2"/>
        <rect x="104" y="80" width="32" height="10" rx="5" fill="#58cc02"/><circle cx="112" cy="85" r="1.6" fill="#1cb0f6"/><circle cx="120" cy="85" r="1.6" fill="#1cb0f6"/><circle cx="128" cy="85" r="1.6" fill="#1cb0f6"/>`,
      front: `<circle cx="120" cy="61" r="4" fill="#1590c9"/>`, hideSprout: true }),
    tophat: () => ({ front: `<ellipse cx="120" cy="64" rx="58" ry="9" fill="#111"/><rect x="84" y="8" width="72" height="56" rx="6" fill="#1a1a1a"/>
      <rect x="84" y="46" width="72" height="11" fill="#c1121f"/><rect x="92" y="14" width="8" height="30" rx="4" fill="#fff" opacity=".12"/>`, hideSprout: true }),
    headband: () => ({ body: `<rect x="40" y="76" width="160" height="15" fill="#ff4b4b"/><rect x="40" y="81.5" width="160" height="4" fill="#fff"/>` }),
    crown: () => ({ front: `<path d="M80 70 L80 36 L99 54 L120 26 L141 54 L160 36 L160 70 Z" fill="#ffc800"/><path d="M80 70 L80 36 L99 54 L120 26 L141 54 L160 36 L160 70 Z" fill="none" stroke="#e5a000" stroke-width="3" stroke-linejoin="round"/>
      <rect x="80" y="60" width="80" height="10" fill="#e5a000"/><circle cx="100" cy="65" r="3.4" fill="#ff4b4b"/><circle cx="120" cy="65" r="3.8" fill="#1cb0f6"/><circle cx="140" cy="65" r="3.4" fill="#58cc02"/>
      <circle cx="120" cy="26" r="3.4" fill="#fff"/><circle cx="80" cy="36" r="3" fill="#fff"/><circle cx="160" cy="36" r="3" fill="#fff"/>`, hideSprout: true }),
    // --- face
    glasses: () => ({ front: `<circle cx="96" cy="116" r="24" fill="#fff" fill-opacity=".1" stroke="#1b1b1b" stroke-width="5"/><circle cx="144" cy="116" r="24" fill="#fff" fill-opacity=".1" stroke="#1b1b1b" stroke-width="5"/>
      <rect x="114" y="108" width="12" height="9" rx="1.5" fill="#fff" stroke="#ddd"/><path d="M72 112 L54 106 M168 112 L186 106" stroke="#1b1b1b" stroke-width="4" stroke-linecap="round"/>
      <path d="M82 100 l8 -4 M130 100 l8 -4" stroke="#fff" stroke-width="3" opacity=".6" stroke-linecap="round"/>` }),
    shades: () => ({ front: `<path d="M64 102 Q120 94 176 102 L172 128 Q152 142 128 128 L112 128 Q88 142 68 128 Z" fill="#111"/>
      <path d="M78 108 l14 -3 M140 106 l14 -3" stroke="#fff" stroke-width="3" opacity=".35" stroke-linecap="round"/><path d="M64 104 L50 100 M176 104 L190 100" stroke="#111" stroke-width="4" stroke-linecap="round"/>`, coversEyes: true }),
    monocle: () => ({ front: `<circle cx="144" cy="116" r="25" fill="#cfe9ff" fill-opacity=".22" stroke="url(#lqGold)" stroke-width="3.5"/>
      <path d="M168 124 Q182 150 172 176" stroke="#e0a100" stroke-width="1.6" fill="none" stroke-dasharray="2.5 2"/>` }),
    grills: () => ({ grills: true }),
    // --- neck
    cuban: () => ({ front: `<path d="M78 174 Q120 214 162 174" stroke="#c48f00" stroke-width="9" fill="none" stroke-linecap="round"/>
      <path d="M78 174 Q120 214 162 174" stroke="#ffd84a" stroke-width="6" fill="none" stroke-dasharray="5 3.4" stroke-linecap="round"/>` }),
    iced: () => ({ front: `<path d="M84 172 Q120 202 156 172" stroke="#dfe6ee" stroke-width="3" fill="none" stroke-dasharray="2.4 1.6"/>
      <g transform="translate(120 206) rotate(45)"><rect x="-11" y="-11" width="22" height="22" rx="4" fill="#e8f4ff" stroke="#9fd3ff" stroke-width="2.4"/></g>
      <text x="120" y="212" font-size="15" text-anchor="middle" fill="#1899d6" font-family="Arial Black,Arial" font-weight="900">L</text>
      <path d="M136 196 l2 -5 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 Z" fill="#fff"/>` }),
    bowtie: () => ({ front: `<path d="M120 160 L104 151 L104 169 Z M120 160 L136 151 L136 169 Z" fill="#c1121f"/><circle cx="120" cy="160" r="4.4" fill="#9b0e19"/>` }),
  };

  // ------------------------------------------------------------------ shop catalog
  const ITEMS = [
    // outfits
    { id: "tee", name: "Plain white tee", slot: "body", price: 40, art: "wear" },
    { id: "hoodie", name: "Grey hoodie", slot: "body", price: 120, art: "wear" },
    { id: "puffer", name: "Black puffer", slot: "body", price: 250, art: "wear" },
    { id: "tracksuit", name: "Red tracksuit", slot: "body", price: 180, art: "wear" },
    { id: "suit", name: "Sharp suit", slot: "body", price: 220, art: "wear" },
    { id: "labcoat", name: "Lab coat", slot: "body", price: 150, art: "wear" },
    { id: "jersey", name: "Hoop jersey #23", slot: "body", price: 160, art: "wear" },
    // head
    { id: "skimask", name: "Ski mask", slot: "head", price: 150, art: "wear" },
    { id: "durag", name: "Silky durag", slot: "head", price: 90, art: "wear" },
    { id: "beanie", name: "Beanie", slot: "head", price: 60, art: "wear" },
    { id: "capback", name: "Backwards cap", slot: "head", price: 70, art: "wear" },
    { id: "headband", name: "Sweatband", slot: "head", price: 50, art: "wear" },
    { id: "tophat", name: "Top hat", slot: "head", price: 160, art: "wear" },
    { id: "crown", name: "Crown", slot: "head", price: 500, art: "wear" },
    // face
    { id: "grills", name: "Gold grills", slot: "face", price: 300, art: "wear" },
    { id: "shades", name: "Shades", slot: "face", price: 80, art: "wear" },
    { id: "glasses", name: "Nerd glasses", slot: "face", price: 60, art: "wear" },
    { id: "monocle", name: "Monocle", slot: "face", price: 120, art: "wear" },
    // neck
    { id: "cuban", name: "Cuban link", slot: "neck", price: 260, art: "wear" },
    { id: "iced", name: "Iced L pendant", slot: "neck", price: 400, art: "wear" },
    { id: "bowtie", name: "Bow tie", slot: "neck", price: 70, art: "wear" },
    // held
    { id: "buds", name: "Gas buds", slot: "hand", price: 100, desc: "Grind and roll your own (needs a grinder + papers or a leaf)", action: "roll" },
    { id: "joint", name: "Preroll", slot: "hand", price: 80, desc: "Ready to spark", action: "smoke" },
    { id: "bigchief", name: "Big Chief Duo V3", slot: "hand", price: 220, desc: "Two flavours, one cloud", action: "vape" },
    { id: "muha", name: "Muha Meds", slot: "hand", price: 180, desc: "Blue Slushie", action: "vape" },
    { id: "geekbar", name: "Geek Bar Pulse", slot: "hand", price: 120, desc: "Nic buzz", action: "vape" },
    { id: "cup", name: "Lean (Wock + double cup + Sprite)", slot: "hand", price: 300, desc: "Comes with the Wockhardt, a double styrofoam cup and a Sprite", action: "lean" },
    { id: "glock", name: "Glock", slot: "hand", price: 350, desc: "Stay strapped (for bugs)", action: "flex" },
    { id: "cash", name: "Cash stack", slot: "hand", price: 100, action: "rain" },
    { id: "energy", name: "Energy drink", slot: "hand", price: 40, action: "chug" },
    { id: "coffee", name: "Coffee", slot: "hand", price: 30, action: "coffee" },
    { id: "book", name: "Luau book", slot: "hand", price: 40, action: "read" },
    { id: "boombox", name: "Boombox", slot: "hand", price: 140, action: "music" },
    { id: "finger", name: "Big W foam finger", slot: "hand", price: 60, action: "wave" },
    // stash (tools used by actions)
    { id: "grinder", name: "Grinder", slot: "stash", price: 60, desc: "Needed to roll up buds" },
    { id: "papers", name: "RAW King Size Slim", slot: "stash", price: 25, desc: "Rolling papers for joints" },
    { id: "leaf", name: "Backwoods pack", slot: "stash", price: 45, desc: "Leaves for rolling blunts" },
    { id: "lighter", name: "Lighter", slot: "stash", price: 0, desc: "On the house", free: true },
  ];
  const ITEM = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
  const SLOTS = [
    { id: "personality", name: "Personalities" },
    { id: "hand", name: "Items" },
    { id: "body", name: "Outfits" },
    { id: "head", name: "Head" },
    { id: "face", name: "Face" },
    { id: "neck", name: "Neck" },
    { id: "stash", name: "Stash" },
  ];

  // ------------------------------------------------------------------ personalities
  const P = {};
  P.chill = {
    name: "Chill", price: 0, desc: "Laid back, says less.",
    greet: ["yo. ready to code?", "hey hey. one lesson?", "sup. let's learn something"],
    correct: ["nice, smooth", "yep, that's it", "clean", "you got this"],
    wrong: ["all good, try again", "close one", "eh, happens. again?", "no stress, look again"],
    complete: ["lesson done. nice work", "that's another one", "smooth run"],
    poke: ["hm?", "i'm chillin", "careful, i bruise easy", "you rang?"],
    buy: ["oh nice, thanks", "fresh", "looking good"],
    broke: ["not enough coins yet. do a lesson?", "short on coins, my guy"],
    smoke: ["*cough* ...oh that's nice", "mm. mellow", "yeah... yeah"],
    vape: ["*puff*", "clouds", "smooth hit"],
    roll: ["gimme a sec", "rolling up..."],
    sip: ["mm... sippin slow", "purple drank, chill vibes"],
    pour: ["pourin up"],
    flex: ["just holding it, relax"], rain: ["make it rain i guess"], chug: ["WHOA okay that's strong"], generic: ["nice"],
  };
  P.yn = {
    name: "YN", price: 150, desc: "2026 Chicago drill lingo. Moves like a lil steppa.",
    greet: ["Wsg gang 🔥 we finna code or what", "Lil bro back on the block, ong let's get it", "On foenem we learnin Luau today, no cap", "Sit down brodie, it's time to cook sum", "Ayo gang, lock in, we outside in Studio"],
    correct: ["BRO COOKED 🔥🔥", "On foenem that was clean", "Ong you different fr", "Type shit, keep spinnin that code", "That's a whole W, no cap", "Big steppa move right there", "You bodied that, gang", "On foenem you locked in", "Foe fonem that was clean"],
    wrong: ["Nah bro you tweakin 💀", "Gang what was THAT ☠️", "Lil bro fumbled, run it back", "That code an opp fr, try again", "You goofy for that one, lock in", "Bro got caught lackin 😭", "That code BOGUS fr", "Bro this answer buns 😭", "Ion wanna crash out but bro…"],
    complete: ["Lesson BODIED. We outside 🏆", "That's how we drill the code, gang", "Another one in the bag, no cap", "Big steppa energy, lesson done ✅", "You movin like a OG coder now fr", "On foenem grave that lesson done"],
    poke: ["Stop pokin me bro I'm finna crash out", "Why you on my line fr", "Bro think he slick 😂", "I'm chillin, you should be codin tho", "Keep it pushin lil bro", "Bro tweakin fr, chill", "That's bogus bro 😒"],
    buy: ["Drip check ✅ ong", "Bro got me lookin like a whole problem", "Now THAT'S hard, preciate you gang", "Ain't no way I'm this fly 😤"],
    broke: ["Bro is BROKE broke 💀 go run some lessons", "You ain't got the bread for that lil bro", "Pockets lookin real light gang", "Nah, grind them lessons first", "Pockets buns rn, lessons first"],
    smoke: ["*cough cough* ...that's GAS bro 💨", "On foenem this pack loud", "Ion feel nun... wait nvm 😵‍💫", "This that exotic, no cap", "Bro I can taste the colors"],
    vape: ["Rip that dispo gang 💨", "Clouds on clouds fr", "Hittin different, ong", "Bro I'm in the sky rn"],
    roll: ["Watch me roll tighter than ya code 😤", "Breakin it down, hold on gang", "Finna twist one up"],
    sip: ["Pour up, drank 🍇", "Lean got me movin slow, code still fast tho", "Two cups, double the vision 💜", "I'm leanin bro, don't rush me"],
    pour: ["Pourin a four, hold on gang 🍇", "Wock and Sprite, the classic"],
    flex: ["Stay strapped, stay codin 😤", "Bugs better duck fr", "Glizzy on me, errors on smoke", "Pole on me, bugs better run", "Stick got a button on it, no cap 😤", "Foenem keep a stick for the opps (the bugs)"],
    rain: ["Make it rain on these bugs 💸", "Money long like my scripts"], chug: ["AYO I can hear the matrix"], generic: ["Gang gang"],
  };
  P.nerdy = {
    name: "Nerdy", price: 100, desc: "Facts, glasses-pushing, mild superiority.",
    greet: ["Greetings! Did you know Luau is a gradually typed language derived from Lua 5.1? 🤓", "Ah, a fellow scholar. Shall we compute?", "I've prepared some delightful syntax for us."],
    correct: ["Syntactically flawless! *pushes glasses up*", "Correct, with O(1) effort, it seems.", "Exquisite logic.", "My calculations predicted this."],
    wrong: ["Hmm, a runtime anomaly. Let's debug methodically.", "Fascinating error. Shall we read the stack trace?", "Not quite. Remember: case sensitivity matters!", "Statistically, the next attempt will succeed."],
    complete: ["Lesson complete. Knowledge += 1", "Another module loaded into your brain.", "Peer-review approved. 📚"],
    poke: ["Please don't touch the lab equipment.", "Personal space is a well-defined boundary.", "I'm busy optimizing."],
    buy: ["An excellent acquisition.", "Peak aesthetics, objectively.", "Logging this to my inventory table."],
    broke: ["Insufficient funds. Error code 402.", "Your balance returns nil."],
    smoke: ["Fascinating... the terpenes are... quite potent... 😶‍🌫️", "I am... recalculating... everything", "Hypothesis: I am a cube. Conclusion: confirmed."],
    vape: ["Aerosolized particulates. For science. 💨", "Vapor density: impressive."],
    roll: ["Applying precise cylindrical geometry.", "A perfect cone, mathematically."],
    sip: ["The viscosity is... remarkable.", "My reaction time appears to be... buffering"], pour: ["Measuring the ratio carefully."],
    flex: ["Purely for defensive debugging purposes."], rain: ["Currency distribution, randomized."], chug: ["CAFFEINE + TAURINE = MAXIMUM THROUGHPUT"], generic: ["Indeed."],
  };
  P.energetic = {
    name: "Energetic", price: 100, desc: "LOUD. HYPED. ALL CAPS.",
    greet: ["LET'S GOOOO!!! 🎉 TIME TO CODE!!", "WOOO you're BACK!! Let's crush it!!", "Ready?? I'm SO ready!!"],
    correct: ["YESSSS!!! 🎉", "AMAZING!!! YOU'RE ON FIRE!! 🔥", "WOOHOO!! PERFECT!!", "UNSTOPPABLE!!"],
    wrong: ["Oops! Shake it off and GO AGAIN! 💪", "Almost!! You got this!!", "No worries!! TRY AGAIN!!"],
    complete: ["LESSON SMASHED!!! 🏆🏆", "WE DID IT!!! HIGH FIVE!!", "CHAMPION!!!"],
    poke: ["HEHE that tickles!!", "BOOP!!", "Again! Again!"],
    buy: ["OMG I LOVE IT!!!", "SO FRESH!!! THANK YOU!!"],
    broke: ["Aww not enough coins!! LESSON TIME!!", "Let's EARN it!! GO GO GO!!"],
    smoke: ["WOAH... everything is... SO SLOW... 😵‍💫", "HAHA why is the floor breathing"], vape: ["BIG CLOUD!!! 💨💨"], roll: ["ROLLING ROLLING ROLLING!!"],
    sip: ["whoa... I'm... slow... mode..."], pour: ["POUR IT UP!!"], flex: ["PEW PEW (just kidding!!)"], rain: ["MONEY!!! 💸💸"], chug: ["I CAN SEE THROUGH TIME!!!"], generic: ["YEAH!!"],
  };
  P.formal = {
    name: "Formal", price: 100, desc: "A distinguished gentleman cube.",
    greet: ["Good day. Shall we commence today's lesson?", "Welcome back. Tea is served; the code awaits.", "Delighted to see you. Shall we proceed?"],
    correct: ["Splendid work, if I may say so.", "Most excellent.", "Impeccable, as expected.", "Quite right."],
    wrong: ["A minor misstep. Do try again.", "Not quite, I'm afraid.", "Perhaps another look, old sport."],
    complete: ["A lesson well concluded.", "Bravo. Truly commendable.", "Another chapter, gracefully completed."],
    poke: ["I beg your pardon?", "Must you?", "Rather forward of you."],
    buy: ["A refined choice.", "Exquisite taste.", "This shall do nicely."],
    broke: ["I'm afraid our coffers are bare.", "Insufficient funds, regrettably."],
    smoke: ["One does enjoy a refined smoke after study.", "Most... relaxing. Most relaxing indeed."], vape: ["A modern pipe, I suppose."], roll: ["One rolls with dignity."],
    sip: ["A most... peculiar beverage. Purple, I note.", "Sipping, ever so slowly."], pour: ["Decanting, carefully."], flex: ["For the protection of the estate."], rain: ["Philanthropy."], chug: ["GOOD HEAVENS."], generic: ["Indeed."],
  };
  const PERSONALITIES = P;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  function line(personality, kind) {
    const p = P[personality] || P.chill;
    return pick(p[kind] || P.chill[kind] || P.chill.generic);
  }


  // What Lu thinks to himself while deciding (used by the brain in app.js). {f} = flavour name.
  const THINK = {
    chill: { flavor: ["hmm... {f} sounds good rn", "kinda feelin {f}", "{f}. yeah."], power: ["lemme turn this on"], film: ["ooh, new one. peel time"], pulse: ["pulse mode? sure"], boost: ["eh, boost it"], preheat: ["warm it up first"], empty: ["it's empty... new cart"], hit: ["one hit"], roll: ["might roll one"], pour: ["could use a drink"], idle: ["...", "*hums*", "nice day for code"] },
    yn: { flavor: ["Lowkey feelin the {f} rn 🤔", "Nah fr I want that {f}", "{f} hittin different today ong", "Bro which one... {f}. type shit"], power: ["Lemme cut this joint on rq", "Five clicks, we up"], film: ["New dispo just dropped, peel that"], pulse: ["Put it on pulse, we steppin", "Pulse mode, no cap"], boost: ["BOOST that thang 😤", "Gotta boost it gang"], preheat: ["Preheat first, don't rush the gas"], empty: ["Cart cooked 💀 swappin it", "Bro it's dry, new one"], hit: ["Finna hit this rq", "Big rip incoming"], roll: ["Finna roll up fr"], pour: ["Need a lil pour rq 🍇"], idle: ["Bro where my lighter at", "Ion even know what I'm doin", "Gang, lock in on them lessons"] },
    nerdy: { flavor: ["Comparing terpene profiles... {f} wins.", "Statistically, {f} is optimal.", "Hypothesis: {f} today."], power: ["Initiating power sequence: 5 clicks."], film: ["Removing protective film. Fascinating."], pulse: ["Enabling alternating coil mode."], boost: ["Increasing wattage. For science."], preheat: ["Preheating to optimal viscosity."], empty: ["Reservoir depleted. Replacing cartridge."], hit: ["Commencing inhalation experiment."], roll: ["Time for some applied geometry."], pour: ["Mixing ratios..."], idle: ["*adjusts glasses*", "I wonder about tail calls..."] },
    energetic: { flavor: ["{f}!!! NO WAIT- {f}!!", "OOOH {f}!!", "{f} TIME!!"], power: ["POWER ON!!"], film: ["UNBOXING!!"], pulse: ["PULSE MODE GO!!"], boost: ["BOOOOST!!"], preheat: ["WARMING UP!!"], empty: ["EMPTY?! NEW ONE!!"], hit: ["BIG HIT INCOMING!!"], roll: ["ROLL TIME!!"], pour: ["DRINK!!"], idle: ["*bouncing*", "SO MUCH ENERGY"] },
    formal: { flavor: ["I believe I shall partake in the {f}.", "The {f}, I think.", "Perhaps the {f} this afternoon."], power: ["Powering on the apparatus."], film: ["Removing the protective film."], pulse: ["Pulse, if you please."], boost: ["Boost, I should think."], preheat: ["One must preheat."], empty: ["Quite empty. A fresh cartridge."], hit: ["A modest draw."], roll: ["I shall roll one."], pour: ["A small pour."], idle: ["*sips tea*", "Splendid weather."] },
  };
  function thought(personality, kind, f) {
    const t = THINK[personality] || THINK.chill;
    return pick(t[kind] || THINK.chill[kind] || ["..."]).replaceAll("{f}", f || "");
  }

  // ------------------------------------------------------------------ rendering
  // state: { equip: {body, head, face, neck, hand, personality}, mood, rolled, cupFilled }
  function wornParts(equip) {
    const parts = [];
    for (const slot of ["body", "head", "face", "neck"]) {
      const id = equip && equip[slot];
      if (id && WEAR[id]) parts.push(WEAR[id]());
    }
    return parts;
  }

  function heldSvg(state, opts = {}) {
    const id = state.rolled || (state.equip && state.equip.hand);
    if (!id) return "";
    if (id === "cup") return HELD.cup({ filled: state.cupFilled, ...opts });
    if ((id === "bigchief" || id === "muha") && typeof DEVICES !== "undefined") {
      const live = DEVICES.miniScreen(id);
      if (live) return HELD[id](opts) + `<g>${live}</g>`;
    }
    if (id === "rolledJoint") return HELD.joint(opts);
    if (id === "rolledBlunt") return HELD.blunt(opts);
    return HELD[id] ? HELD[id](opts) : "";
  }

  function mascotSvg(state, pose) {
    const parts = wornParts(state.equip || {});
    const join = (k) => parts.map((p) => p[k] || "").join("");
    const sleeve = parts.reduce((s, p) => (p.sleeve !== undefined ? p.sleeve || null : s), null);
    const lidColor = parts.reduce((s, p) => p.lid || s, C.bodyDark);
    const hideSprout = parts.some((p) => p.hideSprout);
    const hideCheeks = parts.some((p) => p.hideCheeks);
    const coversEyes = parts.some((p) => p.coversEyes);
    const grills = parts.some((p) => p.grills);
    const mood = state.mood;
    const sclera = mood === "high" ? "#ffd9d4" : mood === "lean" ? "#efe1ff" : "#fff";
    const pupilR = mood === "lean" ? 11 : mood === "hyper" ? 6 : 9.5;
    const baseLid = mood === "high" ? 0.48 : mood === "lean" ? 0.6 : 0;
    const veins = mood === "high" ? `<path d="M77 122 l8 -2 l5 3 M115 124 l-7 -3 l-4 2 M125 122 l8 -2 l5 3 M163 124 l-7 -3 l-4 2" stroke="#ff5a5a" stroke-width="1.1" fill="none" opacity=".7"/>` : "";
    const eye = (cx, clip) => `<g clip-path="url(#${clip})">
        <ellipse cx="${cx}" cy="116" rx="21" ry="23" fill="${sclera}"/>
        <g class="m-pupil"><circle cx="${cx + 3}" cy="119" r="${pupilR}" fill="${C.ink}"/><circle cx="${cx + 6.5}" cy="114" r="3.4" fill="#fff"/></g>
        <rect class="m-lid" x="${cx - 22}" y="92" width="44" height="${48 * baseLid}" fill="${lidColor}" data-base="${baseLid}"/>
      </g>`;
    const sprout = hideSprout ? "" : `<g class="m-sprout"><path d="M120 62 Q118 50 120 42" stroke="${C.bodyDark}" stroke-width="4" fill="none" stroke-linecap="round"/>
        <path d="M120 46 Q104 36 98 46 Q108 54 120 46 Z" fill="${C.belly}"/><path d="M120 44 Q136 30 144 40 Q134 50 120 44 Z" fill="${C.body}"/></g>`;
    const armColor = sleeve || C.body;
    return `<svg viewBox="0 0 240 260" class="m-svg" xmlns="http://www.w3.org/2000/svg"><defs>${DEFS}</defs>
      <g class="m-root">
        <ellipse cx="120" cy="248" rx="62" ry="8" fill="#000" opacity=".08"/>
        ${join("back")}
        <rect x="84" y="222" width="30" height="20" rx="10" fill="${C.feet}"/><rect x="126" y="222" width="30" height="20" rx="10" fill="${C.feet}"/>
        <g class="m-bodygroup">
          ${sprout}
          <rect x="50" y="60" width="140" height="170" rx="46" fill="${C.body}"/>
          <g clip-path="url(#lqBody)">
            <rect x="40" y="196" width="160" height="40" fill="${C.bodyDark}" opacity=".55"/>
            <ellipse cx="120" cy="186" rx="46" ry="38" fill="${C.belly}"/>
            <rect x="66" y="72" width="34" height="11" rx="5.5" fill="#fff" opacity=".28"/>
            ${join("body")}
          </g>
          ${hideCheeks ? "" : `<ellipse cx="74" cy="146" rx="10" ry="6" fill="${C.cheek}" opacity=".55"/><ellipse cx="166" cy="146" rx="10" ry="6" fill="${C.cheek}" opacity=".55"/>`}
          ${coversEyes ? "" : eye(96, "lqEyeL") + eye(144, "lqEyeR")}
          ${veins && !coversEyes ? veins : ""}
          <g class="m-mouth" data-grills="${grills ? 1 : 0}">${mouthSvg(pose.mouth || "smile", grills)}</g>
          ${join("front")}
        </g>
        <path class="m-arm-l" d="" stroke="${armColor}" stroke-width="15" stroke-linecap="round" fill="none"/>
        <g class="m-lprop"></g>
        <circle class="m-hand-l" r="10" fill="${C.body}"/>
        <path class="m-arm-r" d="" stroke="${armColor}" stroke-width="15" stroke-linecap="round" fill="none"/>
        <g class="m-held">${heldSvg(state)}</g>
        <circle class="m-hand-r" r="10" fill="${C.body}"/>
      </g></svg>`;
  }

  function mouthSvg(kind, grills) {
    switch (kind) {
      case "talk": return `<ellipse cx="120" cy="151" rx="10" ry="7.5" fill="${C.mouth}"/><ellipse cx="120" cy="155" rx="6" ry="3" fill="${C.tongue}"/>${grills ? `<rect x="111" y="144.5" width="18" height="4" rx="1.5" fill="#ffcc33"/>` : ""}`;
      case "o": return `<circle cx="120" cy="152" r="5.5" fill="${C.mouth}"/>`;
      case "tongue": return `<path d="M107 147 Q120 160 133 147 Z" fill="${C.mouth}"/><ellipse cx="121" cy="157" rx="6" ry="6" fill="${C.tongue}"/>`;
      case "flat": return `<path d="M108 151 Q120 155 132 151" stroke="${C.ink}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
      case "grin": return grillsGrin(grills);
      default:
        if (grills) return grillsGrin(true);
        return `<path d="M106 146 Q120 160 134 146" stroke="${C.ink}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    }
  }
  function grillsGrin(grills) {
    return `<path d="M103 144 Q120 168 137 144 Z" fill="${C.mouth}"/>` +
      (grills ? `<path d="M105 144.5 H135 L133 151 H107 Z" fill="#ffcc33"/><path d="M110 145v6M115 145v6.4M120 145v6.4M125 145v6.4M130 145v6" stroke="#d99a00" stroke-width="1"/><path d="M108 146 h4" stroke="#fff" stroke-width="1.4" opacity=".8"/>`
              : `<rect x="107" y="144.5" width="26" height="4" rx="1.5" fill="#fff"/>`);
  }

  // Shop icon for any item.
  function iconSvg(item) {
    const wrap = (inner, vb = "0 0 240 260") => `<svg viewBox="${vb}" class="m-icon"><defs>${DEFS}</defs>${inner}</svg>`;
    if (item.slot === "hand") return wrap(`<g transform="translate(30 58) scale(1)">${HELD[item.id] ? HELD[item.id]({}) : ""}</g>`, "0 0 60 66");
    if (item.slot === "stash") {
      const f = { grinder: PROPS.grinder, papers: PROPS.papers, leaf: PROPS.leaf, lighter: PROPS.lighter }[item.id];
      return wrap(`<g transform="translate(30 52) scale(1.2)">${f ? f({ on: true }) : ""}</g>`, "0 0 60 66");
    }
    // worn items: show on a mini mascot
    const eq = { [item.slot]: item.id };
    return mascotSvg({ equip: eq }, { mouth: "smile" }).replace('class="m-svg"', 'class="m-icon"');
  }

  // ------------------------------------------------------------------ live mascot view
  const REST = { rh: [205, 186], rr: 0, lh: [35, 186], lr: 0 };
  const SHOULDER_R = [182, 156], SHOULDER_L = [58, 156];

  class View {
    constructor(host, opts = {}) {
      this.host = host;
      this.opts = opts; // { getState(), onChange(state), size, bubble: true }
      this.pose = { ...REST, mouth: "smile", lidExtra: 0, look: [0, 0] };
      this.anim = null;
      this.busy = false;
      host.classList.add("mascot");
      if (opts.size) host.style.setProperty("--msize", opts.size + "px");
      host.innerHTML = `<div class="m-bubble" hidden></div><div class="m-stage"></div><div class="m-fx"></div>`;
      this.bubble = host.querySelector(".m-bubble");
      this.stage = host.querySelector(".m-stage");
      this.fx = host.querySelector(".m-fx");
      this.render();
      this._blinkT = 0;
      this._raf = requestAnimationFrame((t) => this._tick(t));
      if (opts.onClick !== false) this.stage.addEventListener("click", () => (opts.onClick ? opts.onClick() : this.poke()));
    }
    state() { return this.opts.getState(); }
    destroy() { cancelAnimationFrame(this._raf); clearTimeout(this._sayT); this.destroyed = true; }

    render() {
      const st = this.state();
      this.stage.innerHTML = mascotSvg(st, this.pose);
      const s = this.stage;
      this.el = {
        root: s.querySelector(".m-root"), armL: s.querySelector(".m-arm-l"), armR: s.querySelector(".m-arm-r"),
        handL: s.querySelector(".m-hand-l"), handR: s.querySelector(".m-hand-r"), held: s.querySelector(".m-held"),
        lprop: s.querySelector(".m-lprop"), mouth: s.querySelector(".m-mouth"), lids: [...s.querySelectorAll(".m-lid")], pupils: [...s.querySelectorAll(".m-pupil")],
      };
      this.host.classList.toggle("m-high", st.mood === "high");
      this.host.classList.toggle("m-lean", st.mood === "lean");
      this.host.classList.toggle("m-hyper", st.mood === "hyper");
      this._grills = this.el.mouth.dataset.grills === "1";
      this._mouth = null;
      this._applyPose();
      if (this.opts.onRender) this.opts.onRender();
    }

    _applyPose() {
      const p = this.pose, e = this.el;
      const arm = (sh, h, side) => {
        const mx = (sh[0] + h[0]) / 2 + side * 12, my = (sh[1] + h[1]) / 2 + 10;
        return `M${sh[0]} ${sh[1]} Q${mx} ${my} ${h[0]} ${h[1]}`;
      };
      e.armR.setAttribute("d", arm(SHOULDER_R, p.rh, 1));
      e.armL.setAttribute("d", arm(SHOULDER_L, p.lh, -1));
      e.handR.setAttribute("cx", p.rh[0]); e.handR.setAttribute("cy", p.rh[1]);
      e.handL.setAttribute("cx", p.lh[0]); e.handL.setAttribute("cy", p.lh[1]);
      e.held.setAttribute("transform", `translate(${p.rh[0]} ${p.rh[1] - 3}) rotate(${p.rr}) scale(1.3)`);
      e.lprop.setAttribute("transform", `translate(${p.lh[0]} ${p.lh[1] - 3}) rotate(${p.lr}) scale(1.3)`);
      if (this._mouth !== p.mouth) { this._mouth = p.mouth; e.mouth.innerHTML = mouthSvg(p.mouth, this._grills); }
      for (const lid of e.lids) lid.setAttribute("height", 48 * Math.min(1, +lid.dataset.base + p.lidExtra));
      for (const pu of e.pupils) pu.setAttribute("transform", `translate(${p.look[0]} ${p.look[1]})`);
    }

    _tick(t) {
      if (this.destroyed) return;
      this._raf = requestAnimationFrame((tt) => this._tick(tt));
      const dt = this._lastT ? Math.min(0.05, (t - this._lastT) / 1000) : 0.016;
      this._lastT = t;
      // keyframe animation
      if (this.anim) {
        const a = this.anim;
        a.time += dt;
        while (a.events.length && a.events[0].t <= a.time) a.events.shift().fn();
        const k = a.keys;
        let i = 0;
        while (i < k.length - 1 && k[i + 1].t <= a.time) i++;
        const k0 = k[i], k1 = k[Math.min(i + 1, k.length - 1)];
        const f = k1.t > k0.t ? Math.min(1, (a.time - k0.t) / (k1.t - k0.t)) : 1;
        const ease = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
        const lerp = (x, y) => x + (y - x) * ease;
        for (const key of ["rh", "lh"]) {
          const a0 = k0[key] || this._from[key], a1 = k1[key] || a0;
          this.pose[key] = [lerp(a0[0], a1[0]), lerp(a0[1], a1[1])];
        }
        for (const key of ["rr", "lr", "lidExtra"]) {
          const a0 = k0[key] ?? this._from[key], a1 = k1[key] ?? a0;
          this.pose[key] = lerp(a0, a1);
        }
        if (k0.mouth) this.pose.mouth = k0.mouth;
        if (a.time >= k[k.length - 1].t && !a.events.length) {
          this.anim = null;
          this.busy = false;
          const done = a.done;
          this.pose = { ...this.pose, ...REST, mouth: this.pose.mouth === "talk" ? "talk" : "smile", lidExtra: 0 };
          done && done();
        }
      } else {
        // idle: blink + glance around
        this._blinkT -= dt;
        if (this._blinkT <= 0) {
          this.pose.lidExtra = this.pose.lidExtra > 0.5 ? 0 : 1;
          this._blinkT = this.pose.lidExtra ? 0.11 : 2.5 + Math.random() * 3.5;
          if (!this.pose.lidExtra && Math.random() < 0.4) this.pose.look = [Math.random() * 6 - 3, Math.random() * 3 - 1];
        }
      }
      this._applyPose();
    }

    // Play a keyframe animation. keys: [{t, rh, rr, lh, lr, mouth, lidExtra}], events: [{t, fn}]
    play(keys, events = [], done) {
      this._from = { ...this.pose };
      this.anim = { keys: [{ t: 0 }, ...keys], events: events.sort((a, b) => a.t - b.t), time: 0, done };
      this.busy = true;
    }

    // A thought bubble (Lu thinking to himself).
    think(text, ms) { this.say(text, ms, true); }
    playAsync(keys, events) { return new Promise((res) => this.play(keys, events, res)); }
    // Lu presses the device's button with his other hand.
    async pressButton(times, onPress) {
      for (let i = 0; i < times; i++) {
        await this.playAsync([{ t: 0.12, lh: [190, 162], lr: 0 }, { t: 0.2, lh: [196, 168] }], [{ t: 0.18, fn: () => onPress && onPress() }]);
      }
      await this.playAsync([{ t: 0.25, lh: REST.lh }]);
    }
    say(text, ms, thinking) {
      clearTimeout(this._sayT);
      clearInterval(this._typeT);
      if (this.opts.bubble === false) return;
      this.bubble.hidden = false;
      this.bubble.classList.toggle("thinking", !!thinking);
      this.bubble.textContent = "";
      let i = 0;
      const chars = [...text];
      this._typeT = setInterval(() => {
        this.bubble.textContent = chars.slice(0, ++i).join("");
        if (!this.anim && !thinking) this.pose.mouth = i % 4 < 2 ? "talk" : "smile";
        if (thinking && !this.anim) this.pose.look = [4, -4];
        if (i >= chars.length) { clearInterval(this._typeT); if (!this.anim) this.pose.mouth = "smile"; }
      }, 24);
      this._sayT = setTimeout(() => { this.bubble.hidden = true; }, ms || Math.max(2800, text.length * 70));
    }

    poke() {
      if (this.busy) return;
      const st = this.state();
      this.say(line(st.equip.personality, "poke"));
      this.host.classList.remove("m-squish"); void this.host.offsetWidth; this.host.classList.add("m-squish");
    }

    // ---------- particles
    _scale() { const r = this.stage.getBoundingClientRect(); return r.width / 240; }
    puff(x, y, n = 6, opts = {}) {
      const s = this._scale();
      for (let i = 0; i < n; i++) {
        const d = document.createElement("div");
        d.className = "m-puff" + (opts.purple ? " purple" : "");
        const size = (opts.size || 18) * s * (0.6 + Math.random() * 0.8);
        Object.assign(d.style, { left: x * s - size / 2 + "px", top: y * s - size / 2 + "px", width: size + "px", height: size + "px", animationDelay: i * (opts.spread || 0.12) + "s",
          "--dx": (Math.random() * 60 - 20) * s + "px", "--dy": -(60 + Math.random() * 60) * s + "px" });
        this.fx.appendChild(d);
        setTimeout(() => d.remove(), 3200 + i * 150);
      }
    }
    emit(x, y, html, n, cls) {
      const s = this._scale();
      for (let i = 0; i < n; i++) {
        const d = document.createElement("div");
        d.className = "m-bit " + (cls || "");
        d.innerHTML = html;
        Object.assign(d.style, { left: x * s + "px", top: y * s + "px", animationDelay: i * 0.09 + "s",
          "--dx": (Math.random() * 160 - 80) * s + "px", "--dy": (Math.random() * -120 - 30) * s + "px", "--rot": Math.random() * 720 - 360 + "deg" });
        this.fx.appendChild(d);
        setTimeout(() => d.remove(), 2600 + i * 100);
      }
    }
    setLProp(svg) { this.el.lprop.innerHTML = svg || ""; }
    setHeld(svg) { this.el.held.innerHTML = svg; }

    // ---------- actions
    // ctx: { owned(id), setState(patch), personality }
    act(name, ctx) {
      if (this.busy) return;
      const st = this.state();
      const pers = st.equip.personality;
      const MOUTH = [120, 152];
      const talk = (kind) => this.say(line(pers, kind));
      const heldNow = st.rolled || st.equip.hand;
      const mood = (m, secs) => ctx.setState({ mood: m, moodUntil: Date.now() + secs * 1000 });

      if (name === "smoke") {
        const lit = (on) => this.setHeld(heldSvg(this.state(), { lit: on }));
        this.setLProp(PROPS.lighter({}));
        this.play(
          [{ t: 0.5, rh: [150, 176], rr: 40, lh: [128, 160], lr: 10 }, { t: 1.3, rh: [150, 176], rr: 40, lh: [128, 160] }, { t: 1.7, lh: REST.lh, lr: 0, rh: [136, 158], rr: 72 },
            { t: 2.3, rh: [128, 156], rr: 80, mouth: "o" }, { t: 3.2, rh: [128, 156], rr: 80, mouth: "o", lidExtra: 0.2 }, { t: 3.8, rh: REST.rh, rr: 0, mouth: "o" }, { t: 5.2, rh: REST.rh, mouth: "o" }, { t: 5.4, mouth: "flat" }],
          [{ t: 0.6, fn: () => this.setLProp(PROPS.lighter({ on: true })) }, { t: 1.2, fn: () => lit(true) }, { t: 1.5, fn: () => this.setLProp("") },
            { t: 3.9, fn: () => this.puff(...MOUTH, 9, { size: 26 }) }, { t: 4.0, fn: () => talk("smoke") },
            { t: 5.3, fn: () => { mood("high", 90); if (st.rolled) ctx.setState({ rolled: null }); } }],
          () => this.render(),
        );
        return;
      }
      if (name === "vape") {
        const glow = (on) => this.setHeld(heldSvg(this.state(), { lit: on }));
        this.play(
          [{ t: 0.6, rh: [134, 206], rr: -22 }, { t: 0.9, rh: [134, 206], rr: -22, mouth: "o" }, { t: 2.4, rh: [134, 206], rr: -22, mouth: "o", lidExtra: 0.25 }, { t: 3.0, rh: REST.rh, rr: 0, mouth: "o" }, { t: 4.4, mouth: "o" }, { t: 4.6, mouth: "smile" }],
          [{ t: 0.9, fn: () => glow(true) }, { t: 2.4, fn: () => glow(false) }, { t: 3.0, fn: () => this.puff(...MOUTH, 12, { size: 30, spread: 0.08 }) }, { t: 3.1, fn: () => talk("vape") },
            { t: 4.5, fn: () => { if (heldNow !== "geekbar") mood("high", 60); else mood("hyper", 12); } }],
          () => this.render(),
        );
        return;
      }
      if (name === "roll") {
        const kind = ctx.rollKind; // "joint" | "blunt"
        talk("roll");
        this.setLProp(PROPS.grinder({}));
        const twistEvents = [];
        for (let i = 0; i < 12; i++) twistEvents.push({ t: 0.6 + i * 0.12, fn: () => this.setLProp(PROPS.grinder({ twist: i % 2 ? 25 : -25 })) });
        this.play(
          [{ t: 0.5, lh: [116, 206], lr: 0, rh: [124, 182], rr: 0 }, { t: 0.62, rh: [128, 182] }, { t: 0.74, rh: [120, 182] }, { t: 0.86, rh: [128, 182] }, { t: 0.98, rh: [120, 182] },
            { t: 1.1, rh: [128, 182] }, { t: 1.22, rh: [120, 182] }, { t: 1.34, rh: [128, 182] }, { t: 1.46, rh: [120, 182] }, { t: 1.6, rh: [134, 200] },
            { t: 2.0, lh: [104, 204], rh: [136, 204] }, { t: 2.6, lh: [110, 204], rh: [130, 204] }, { t: 3.0, lh: [114, 202], rh: [126, 202] },
            { t: 3.5, lh: [114, 160], rh: [126, 160], mouth: "tongue" }, { t: 4.0, lh: [114, 160], rh: [126, 160], mouth: "tongue" }, { t: 4.5, lh: REST.lh, rh: REST.rh, mouth: "grin" }, { t: 5.0, mouth: "grin" }],
          [...twistEvents,
            { t: 0.8, fn: () => this.emit(120, 200, `<i class="crumb"></i>`, 10, "fall") },
            { t: 1.7, fn: () => { this.setHeld(""); this.setLProp(`<g transform="translate(10 0)">${PROPS.sheet({ leaf: kind === "blunt", full: true })}</g>`); } },
            { t: 2.6, fn: () => this.setLProp(`<g transform="translate(10 -2) scale(.9)">${PROPS.rolled({ leaf: kind === "blunt" })}</g>`) },
            { t: 4.4, fn: () => { this.setLProp(""); ctx.setState({ rolled: kind === "blunt" ? "rolledBlunt" : "rolledJoint" }); } }],
          () => this.render(),
        );
        return;
      }
      if (name === "pour") {
        talk("pour");
        this.setLProp(PROPS.bottle());
        this.play(
          [{ t: 0.6, rh: [150, 214], rr: 0, lh: [118, 168], lr: 120 }, { t: 1.9, lh: [118, 168], lr: 120 }, { t: 2.3, lh: [118, 170], lr: 0 }, { t: 2.6, lh: [118, 168], lr: 120 }, { t: 3.6, lh: [118, 168], lr: 120 }, { t: 4.1, lh: REST.lh, lr: 0, rh: REST.rh }],
          [{ t: 0.7, fn: () => this.emit(150, 178, `<i class="drop purple"></i>`, 10, "drip") }, { t: 1.6, fn: () => ctx.setState({ cupFilled: true }) || this.setHeld(heldSvg(this.state())) },
            { t: 2.2, fn: () => this.setLProp(PROPS.sprite()) }, { t: 2.7, fn: () => this.emit(150, 178, `<i class="drop clear"></i>`, 10, "drip") }, { t: 4.0, fn: () => this.setLProp("") }],
          () => this.render(),
        );
        return;
      }
      if (name === "sip") {
        this.play(
          [{ t: 0.7, rh: [132, 196], rr: -12 }, { t: 1.0, rh: [128, 190], rr: -24, mouth: "o" }, { t: 2.4, rh: [128, 190], rr: -24, mouth: "o", lidExtra: 0.3 }, { t: 3.0, rh: REST.rh, rr: 0, mouth: "flat" }, { t: 3.5, mouth: "flat" }],
          [{ t: 3.0, fn: () => talk("sip") }, { t: 3.4, fn: () => mood("lean", 90) }],
          () => this.render(),
        );
        return;
      }
      if (name === "flex") {
        this.play([{ t: 0.5, rh: [212, 150], rr: -90, mouth: "grin" }, { t: 2.0, rh: [212, 150], rr: -90, mouth: "grin" }, { t: 2.5, rh: REST.rh, rr: 0 }], [{ t: 0.5, fn: () => talk("flex") }], () => this.render());
        return;
      }
      if (name === "rain") {
        this.play([{ t: 0.4, rh: [214, 130], rr: -30, mouth: "grin" }, { t: 0.6, rh: [206, 140] }, { t: 0.8, rh: [214, 130] }, { t: 1.0, rh: [206, 140] }, { t: 1.2, rh: [214, 130] }, { t: 1.4, rh: [206, 140] }, { t: 1.9, rh: REST.rh, rr: 0 }],
          [{ t: 0.4, fn: () => { this.emit(210, 120, `<i class="bill"></i>`, 16, "fly"); talk("rain"); } }], () => this.render());
        return;
      }
      if (name === "chug") {
        this.play([{ t: 0.6, rh: [132, 190], rr: -20, mouth: "o" }, { t: 2.0, rh: [132, 190], rr: -20, mouth: "o" }, { t: 2.5, rh: REST.rh, rr: 0, mouth: "grin" }],
          [{ t: 2.5, fn: () => { talk("chug"); mood("hyper", 20); } }], () => this.render());
        return;
      }
      if (name === "coffee") {
        this.play([{ t: 0.6, rh: [132, 192], rr: -10, mouth: "o" }, { t: 1.8, rh: [132, 192], rr: -10, mouth: "o" }, { t: 2.3, rh: REST.rh, rr: 0, mouth: "smile" }],
          [{ t: 0.4, fn: () => this.puff(205, 150, 3, { size: 12 }) }, { t: 2.3, fn: () => this.say("ahh ☕") }], () => this.render());
        return;
      }
      if (name === "read") {
        this.play([{ t: 0.6, rh: [140, 196], rr: 0 }, { t: 2.6, rh: [140, 196], rr: 0 }, { t: 3.0, rh: REST.rh }], [{ t: 0.7, fn: () => this.say(line(pers, "correct")) }], () => this.render());
        return;
      }
      if (name === "music") {
        this.host.classList.add("m-dance");
        this.play([{ t: 0.4, rh: [212, 150], rr: -6, mouth: "grin" }, { t: 4, rh: [212, 150], mouth: "grin" }, { t: 4.4, rh: REST.rh }],
          [{ t: 0.4, fn: () => this.emit(212, 120, "♪", 12, "note") }, { t: 4.3, fn: () => this.host.classList.remove("m-dance") }], () => this.render());
        return;
      }
      if (name === "wave") {
        this.play([{ t: 0.3, rh: [214, 120], rr: -10, mouth: "grin" }, { t: 0.6, rh: [200, 112], rr: 10 }, { t: 0.9, rh: [214, 120], rr: -10 }, { t: 1.2, rh: [200, 112], rr: 10 }, { t: 1.6, rh: REST.rh, rr: 0 }],
          [{ t: 0.3, fn: () => this.say(line(pers, "correct")) }], () => this.render());
        return;
      }
    }

    // Hold-to-hit for the working devices: bring it to the mouth and keep it there.
    startHit() {
      if (this.busy) return false;
      this._from = { ...this.pose };
      this.busy = true;
      this.anim = { keys: [{ t: 0 }, { t: 0.4, rh: [134, 206], rr: -22, mouth: "o" }, { t: 1e9, rh: [134, 206], rr: -22, mouth: "o", lidExtra: 0.25 }], events: [], time: 0 };
      return true;
    }
    endHit(secs, kind) {
      const st = this.state();
      this.anim = null;
      this.busy = false;
      if (secs < 0.25) { this.pose = { ...this.pose, ...REST, mouth: "smile", lidExtra: 0 }; return; }
      const n = Math.round(3 + Math.min(secs, 10) * 1.6), size = 18 + Math.min(secs, 10) * 2.6;
      this.play([{ t: 0.45, rh: REST.rh, rr: 0, mouth: "o" }, { t: 0.45 + Math.min(2.5, secs * 0.3), mouth: "o" }, { t: 0.65 + Math.min(2.5, secs * 0.3), mouth: secs > 6 ? "flat" : "smile" }],
        [{ t: 0.4, fn: () => this.puff(120, 152, n, { size, spread: 0.07 }) }, { t: 0.5, fn: () => this.say(line(st.equip.personality, "vape")) }],
        () => this.render());
    }
    refreshHeld() { if (this.el && this.el.held && (!this.anim || this.anim.keys.length === 3)) this.el.held.innerHTML = heldSvg(this.state()); }

    // Short reactions used in lessons.
    react(kind) {
      const st = this.state();
      this.say(line(st.equip.personality, kind));
      if (kind === "correct" || kind === "complete") this.play([{ t: 0.25, rh: [214, 128], lh: [26, 128], mouth: "grin" }, { t: 0.7, rh: [214, 128], lh: [26, 128], mouth: "grin" }, { t: 1.0, rh: REST.rh, lh: REST.lh }]);
      else if (kind === "wrong") this.play([{ t: 0.3, rh: [166, 132], lh: [74, 132], mouth: "o", lidExtra: 0.2 }, { t: 1.0, rh: [166, 132], lh: [74, 132], mouth: "o" }, { t: 1.3, rh: REST.rh, lh: REST.lh, mouth: "smile" }]);
    }
  }

  // What can the held item do right now? Returns [{label, action, extra}].
  function actionsFor(state, owned) {
    const id = state.rolled || state.equip.hand;
    if (!id) return [];
    const has = (x) => owned.includes(x);
    switch (id) {
      case "rolledJoint": case "rolledBlunt": case "joint": return [{ label: "🔥 Spark it", action: "smoke" }];
      case "buds": {
        const out = [];
        if (!has("grinder")) return [{ label: "🔒 Need a grinder", action: null }];
        if (has("papers")) out.push({ label: "🌿 Roll a J", action: "roll", rollKind: "joint" });
        if (has("leaf")) out.push({ label: "🍂 Roll a blunt", action: "roll", rollKind: "blunt" });
        return out.length ? out : [{ label: "🔒 Need papers or a leaf", action: null }];
      }
      case "bigchief": case "muha": return []; // these have working screens + controls (devices.js)
      case "geekbar": return [{ label: "💨 Hit it", action: "vape" }];
      case "cup": return state.cupFilled ? [{ label: "💜 Sip", action: "sip" }, { label: "🍇 Pour another", action: "pour" }] : [{ label: "🍇 Pour up", action: "pour" }];
      case "glock": return [{ label: "😤 Flex", action: "flex" }];
      case "cash": return [{ label: "💸 Make it rain", action: "rain" }];
      case "energy": return [{ label: "⚡ Chug", action: "chug" }];
      case "coffee": return [{ label: "☕ Sip", action: "coffee" }];
      case "book": return [{ label: "📖 Read", action: "read" }];
      case "boombox": return [{ label: "🎵 Play", action: "music" }];
      case "finger": return [{ label: "👋 Wave", action: "wave" }];
    }
    return [];
  }

  return { ITEMS, ITEM, SLOTS, PERSONALITIES, line, thought, View, iconSvg, mascotSvg, actionsFor };
})();

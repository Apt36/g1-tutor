/* G1 Tutor v28: simple top-down scene pictures, drawn from short specs.
   Spec: "bg[+mod...];obj@a,b,c;obj@..."  A label "#" shows "?" before the answer and the answer after. */
(function () {
  var W = 320, H = 160;
  var C = { grass: "#7fb86a", grassN: "#2f4a3a", road: "#5b6168", roadN: "#30353b", line: "#ffffff", yel: "#f4c430", you: "#1f6feb", car: "#9aa3ad", walk: "#e9edf1" };
  function g(x, y, r, body) { return '<g transform="translate(' + x + " " + y + ")" + (r ? " rotate(" + r + ")" : "") + '">' + body + "</g>"; }
  function rect(x, y, w, h, f, extra) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + f + '"' + (extra || "") + "/>"; }
  function line(x1, y1, x2, y2, s, w, dash) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + s + '" stroke-width="' + (w || 2) + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : "") + "/>"; }
  function txt(x, y, s, size, fill, anchor, weight) { return '<text x="' + x + '" y="' + y + '" font-size="' + (size || 12) + '" font-family="system-ui,sans-serif" font-weight="' + (weight || 700) + '" fill="' + (fill || "#111") + '" text-anchor="' + (anchor || "middle") + '" paint-order="stroke" stroke="' + (fill === "#fff" ? "#111" : "#fff") + '" stroke-width="3">' + s + "</text>"; }
  /* ---------- vehicles (drawn facing right) ---------- */
  function carBody(col, L, Wd) { L = L || 34; Wd = Wd || 18; return rect(-L / 2, -Wd / 2, L, Wd, col, ' rx="5"') + rect(L / 2 - 14, -Wd / 2 + 2, 6, Wd - 4, "#cfe3f7", ' rx="2"') + rect(-L / 2 + 4, -Wd / 2 + 3, 5, Wd - 6, "#cfe3f7", ' rx="2"'); }
  var V = {
    you: function () { return carBody(C.you); },
    car: function () { return carBody(C.car); },
    red: function () { return carBody("#d64545"); },
    truck: function () { return rect(-40, -11, 62, 22, "#e6e9ec", ' rx="2" stroke="#7a828a"') + rect(24, -10, 16, 20, "#c0392b", ' rx="3"') + rect(34, -8, 4, 16, "#cfe3f7"); },
    sbus: function (a) { var f = a === "r" ? "#e11d2e" : a === "y" ? "#ffb000" : "#7a5a00"; return rect(-34, -11, 68, 22, "#f7b500", ' rx="3" stroke="#7a5a00"') + rect(-34, -12, 4, 6, f) + rect(-34, 6, 4, 6, f) + rect(30, -12, 4, 6, f) + rect(30, 6, 4, 6, f) + (a === "r" ? rect(-6, 11, 12, 6, "#e11d2e") : ""); },
    bus: function () { return rect(-34, -11, 68, 22, "#f2f2f2", ' rx="3" stroke="#a40000"') + rect(-34, -2, 68, 4, "#c8102e"); },
    street: function () { return rect(-48, -11, 96, 22, "#e5e7ea", ' rx="5" stroke="#b00"') + rect(-48, -3, 96, 6, "#c8102e"); },
    pol: function () { return carBody("#1d2a3a") + rect(-3, -7, 6, 6, "#e11d2e") + rect(-3, 1, 6, 6, "#2563eb"); },
    amb: function () { return rect(-22, -11, 44, 22, "#fff", ' rx="3" stroke="#c00"') + rect(-3, -9, 6, 18, "#e11d2e") + rect(-12, -3, 24, 6, "#e11d2e") + rect(16, -10, 4, 6, "#2563eb") + rect(16, 4, 4, 6, "#e11d2e"); },
    fire: function () { return rect(-30, -11, 60, 22, "#c8102e", ' rx="3"') + rect(-26, -3, 44, 6, "#e5e7ea") + rect(24, -10, 4, 6, "#ffd400") + rect(24, 4, 4, 6, "#2563eb"); },
    tow: function () { return rect(-22, -10, 44, 20, "#555", ' rx="3"') + rect(-2, -9, 6, 6, "#ffb000") + rect(-2, 3, 6, 6, "#ffb000") + line(-22, 0, -32, 0, "#222", 3); },
    plow: function () { return rect(-26, -11, 46, 22, "#f08c00", ' rx="3"') + rect(20, -16, 6, 32, "#444") + rect(-6, -9, 6, 6, "#2563eb") + rect(-6, 3, 6, 6, "#2563eb"); },
    moto: function () { return '<ellipse cx="0" cy="0" rx="13" ry="5" fill="#333"/><circle cx="2" cy="0" r="4" fill="#d64545"/>'; },
    bike: function () { return line(-11, 0, 11, 0, "#222", 3) + '<circle cx="1" cy="0" r="4.5" fill="#2e7d32"/>'; },
    ped: function () { return '<circle cx="0" cy="0" r="6" fill="#7b3fa0" stroke="#fff" stroke-width="1.5"/>'; },
    chair: function () { return '<circle cx="0" cy="0" r="7" fill="#2563eb" stroke="#fff" stroke-width="1.5"/><text x="0" y="4" font-size="10" text-anchor="middle" fill="#fff">♿</text>'; },
    deer: function () { return '<ellipse cx="0" cy="0" rx="13" ry="6" fill="#8b5a2b"/><circle cx="13" cy="0" r="4" fill="#8b5a2b"/>' + line(15, -3, 20, -8, "#5a3a1a", 2) + line(15, 3, 20, 8, "#5a3a1a", 2); },
    buggy: function () { return '<ellipse cx="18" cy="0" rx="10" ry="4" fill="#6b4423"/>' + rect(-16, -10, 24, 20, "#222", ' rx="2"'); },
    train: function () { return rect(-60, -12, 120, 24, "#3b4a5a", ' rx="4"') + rect(50, -10, 8, 20, "#ffd400"); },
    farm: function () { return rect(-18, -11, 36, 22, "#2e7d32", ' rx="3"') + '<path d="M-24 -9 L-24 9 L-36 0 Z" fill="#ff6a00" stroke="#c8102e" stroke-width="2"/>'; },
    trailer: function () { return carBody(C.you) + line(-17, 0, -27, 0, "#222", 3) + rect(-63, -12, 36, 24, "#ddd", ' rx="3" stroke="#888"'); },
    eyes: function () { return '<circle cx="-4" cy="0" r="2.5" fill="#fff6a0"/><circle cx="4" cy="0" r="2.5" fill="#fff6a0"/>'; }
  };
  var LAB = { you: "You" };
  /* ---------- small marks ---------- */
  function light(x, y, st) { var c = function (k, col) { return '<circle cx="0" cy="' + k + '" r="4.5" fill="' + (st === col[0] || (st === "fy" && col[0] === "y") || (st === "fr" && col[0] === "r") ? col[1] : "#333") + '"/>'; }; return g(x, y, 0, rect(-7, -18, 14, 36, "#111", ' rx="3"') + c(-10, ["r", "#ff3b30"]) + c(0, ["y", "#ffcc00"]) + c(10, ["g", "#34c759"])); }
  function stop(x, y) { return g(x, y, 0, '<polygon points="-5,-12 5,-12 12,-5 12,5 5,12 -5,12 -12,5 -12,-5" fill="#d0021b" stroke="#fff" stroke-width="1.5"/><text x="0" y="3.5" font-size="6.5" text-anchor="middle" fill="#fff" font-weight="800" font-family="system-ui">STOP</text>'); }
  function hyd(x, y) { return g(x, y, 0, '<circle r="6" fill="#d0021b" stroke="#fff" stroke-width="1.5"/><circle r="2" fill="#fff"/>'); }
  function arrow(x1, y1, x2, y2, col, cx, cy) { col = col || "#ffd400"; var d = cx != null ? "M" + x1 + " " + y1 + " Q" + cx + " " + cy + " " + x2 + " " + y2 : "M" + x1 + " " + y1 + " L" + x2 + " " + y2; var a = Math.atan2(y2 - (cy != null ? cy : y1), x2 - (cx != null ? cx : x1)); var hx = x2 - 9 * Math.cos(a - 0.5), hy = y2 - 9 * Math.sin(a - 0.5), kx = x2 - 9 * Math.cos(a + 0.5), ky = y2 - 9 * Math.sin(a + 0.5); return '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 0"/><polygon points="' + x2 + "," + y2 + " " + hx.toFixed(1) + "," + hy.toFixed(1) + " " + kx.toFixed(1) + "," + ky.toFixed(1) + '" fill="' + col + '"/>'; }
  function dist(x1, y1, x2, y2, label) { var mx = (x1 + x2) / 2, my = (y1 + y2) / 2; return line(x1, y1, x2, y2, "#fff", 2.5, "5 3") + '<circle cx="' + x1 + '" cy="' + y1 + '" r="3" fill="#fff"/><circle cx="' + x2 + '" cy="' + y2 + '" r="3" fill="#fff"/>' + rect(mx - 26, my - 11, 52, 20, "#111", ' rx="10" opacity=".85"') + '<text x="' + mx + '" y="' + (my + 4) + '" font-size="12" font-family="system-ui,sans-serif" font-weight="800" fill="#ffd400" text-anchor="middle">' + label + "</text>"; }
  function xmark(x, y) { return g(x, y, 0, '<circle r="11" fill="#d0021b"/>' + line(-5, -5, 5, 5, "#fff", 3) + line(5, -5, -5, 5, "#fff", 3)); }
  function check(x, y) { return g(x, y, 0, '<circle r="11" fill="#16a34a"/><path d="M-5 0 L-1 4 L6 -4" fill="none" stroke="#fff" stroke-width="3"/>'); }
  /* ---------- backgrounds ---------- */
  function bg(name, night) {
    var gr = night ? C.grassN : C.grass, rd = night ? C.roadN : C.road, o = rect(0, 0, W, H, gr);
    var dl = function (y, col, dash) { return line(0, y, W, y, col, 2, dash); };
    switch (name) {
      case "road2": return o + rect(0, 46, W, 68, rd) + dl(80, C.yel, "14 10") + dl(48, "#ddd") + dl(112, "#ddd");
      case "road2s": return o + rect(0, 46, W, 68, rd) + dl(78, C.yel) + dl(82, C.yel) + dl(48, "#ddd") + dl(112, "#ddd");
      case "road4": return o + rect(0, 22, W, 116, rd) + dl(78, C.yel) + dl(82, C.yel) + dl(51, "#fff", "14 10") + dl(109, "#fff", "14 10");
      case "oneway": return o + rect(0, 30, W, 100, rd) + dl(63, "#fff", "14 10") + dl(97, "#fff", "14 10");
      case "median": return o + rect(0, 14, W, 56, rd) + rect(0, 70, W, 20, "#6aa35a") + rect(0, 90, W, 56, rd) + dl(42, "#fff", "14 10") + dl(118, "#fff", "14 10");
      case "freeway": return o + rect(0, 20, W, 100, rd) + dl(53, "#fff", "14 10") + dl(87, "#fff", "14 10") + rect(0, 120, W, 16, "#8a8f95") + dl(120, "#fff");
      case "ramp": return o + rect(0, 20, W, 80, rd) + dl(60, "#fff", "14 10") + '<path d="M0 150 L120 112 L320 104 L320 100 L120 100 L0 128 Z" fill="' + rd + '"/>' + line(120, 100, 260, 100, "#fff", 3, "4 4");
      case "inter": return o + rect(125, 0, 70, H, rd) + rect(0, 45, W, 70, rd) + line(160, 0, 160, 45, C.yel, 2) + line(160, 115, 160, H, C.yel, 2) + line(0, 80, 125, 80, C.yel, 2) + line(195, 80, W, 80, C.yel, 2) + line(160, 118, 195, 118, "#fff", 4);
      case "interx": return bg("inter", night) + zebra(125, 117, 70, 10, true) + zebra(125, 33, 70, 10, true) + zebra(113, 45, 10, 70, false) + zebra(197, 45, 10, 70, false);
      case "round": return o + rect(130, 0, 60, H, rd) + rect(0, 50, W, 60, rd) + '<circle cx="160" cy="80" r="62" fill="' + rd + '"/><circle cx="160" cy="80" r="26" fill="#6aa35a" stroke="#ddd" stroke-width="3"/>';
      case "rail": return o + rect(0, 46, W, 68, rd) + dl(80, C.yel, "14 10") + rect(200, 30, 26, 100, "#7a6a55") + line(206, 30, 206, 130, "#ccc", 3) + line(220, 30, 220, 130, "#ccc", 3);
      case "curb": return o + rect(0, 20, W, 110, rd) + rect(0, 130, W, 30, "#c9ced3") + line(0, 130, W, 130, "#fff", 3) + dl(60, C.yel, "14 10");
      case "bridge": return o + rect(0, 0, W, H, "#4aa3df") + rect(0, 0, 70, H, gr) + rect(0, 46, W, 68, rd) + dl(78, C.yel) + dl(82, C.yel) + rect(150, 40, W, 6, "#888") + rect(150, 114, W, 6, "#888");
      case "tunnel": return rect(0, 0, W, H, "#cde7f5") + rect(0, 50, W, 70, C.road) + '<path d="M190 120 L190 40 Q250 0 320 40 L320 120 Z" fill="#555"/><path d="M200 120 L200 50 Q250 18 320 50 L320 120 Z" fill="#111"/>';
      case "lot": return o + rect(0, 30, W, 100, rd) + line(0, 80, W, 80, "#fff", 2, "14 10");
      case "work": return bg("road2", night) + cones();
      case "blank": return rect(0, 0, W, H, night ? "#1d2633" : "#eef2f6");
    }
    return o;
  }
  function zebra(x, y, w, h, horiz) { var o = ""; if (horiz) for (var i = x + 3; i < x + w; i += 10) o += rect(i, y, 6, h, C.walk); else for (var j = y + 3; j < y + h; j += 10) o += rect(x, j, w, 6, C.walk); return o; }
  function cones() { var o = ""; for (var i = 150; i < 300; i += 22) o += '<polygon points="' + i + ',74 ' + (i - 5) + ',86 ' + (i + 5) + ',86" fill="#ff7a00" stroke="#fff"/>'; return o; }
  /* ---------- weather ---------- */
  function mod(m) {
    var o = "", i;
    if (m === "night") o += rect(0, 0, W, H, "#0a1530", ' opacity=".45"');
    if (m === "fog") for (i = 0; i < 5; i++) o += rect(0, i * 34, W, 34, "#eef2f6", ' opacity="' + (0.35 + i * 0.05) + '"');
    if (m === "snow") { o += rect(0, 0, W, H, "#ffffff", ' opacity=".25"'); for (i = 0; i < 70; i++) o += '<circle cx="' + ((i * 53) % W) + '" cy="' + ((i * 37) % H) + '" r="' + (1.5 + (i % 3) * 0.6) + '" fill="#fff"/>'; }
    if (m === "rain") for (i = 0; i < 60; i++) { var x = (i * 47) % W, y = (i * 29) % H; o += line(x, y, x - 4, y + 10, "#cfe6ff", 1.5); }
    if (m === "ice") for (i = 0; i < 6; i++) o += '<ellipse cx="' + (60 + i * 45) + '" cy="' + (96 - (i % 2) * 6) + '" rx="18" ry="4" fill="#dff3ff" opacity=".7"/>';
    if (m === "beam") o += '<path d="M120 97 L250 70 L250 124 Z" fill="#fff6b0" opacity=".45"/>';
    if (m === "glare") o += '<circle cx="250" cy="64" r="26" fill="#fff8c0" opacity=".55"/><circle cx="250" cy="64" r="9" fill="#fff"/>';
    return o;
  }
  /* ---------- icons for number facts and rules without a road scene ---------- */
  var IC = {
    lic: '<rect x="-46" y="-30" width="92" height="60" rx="8" fill="#e8f0fe" stroke="#1f6feb" stroke-width="3"/><circle cx="-24" cy="-4" r="12" fill="#9aa3ad"/><rect x="-6" y="-14" width="40" height="6" rx="3" fill="#1f6feb"/><rect x="-6" y="-2" width="32" height="5" rx="2.5" fill="#9aa3ad"/><rect x="-6" y="8" width="36" height="5" rx="2.5" fill="#9aa3ad"/>',
    cal: '<rect x="-34" y="-30" width="68" height="62" rx="8" fill="#fff" stroke="#555" stroke-width="3"/><rect x="-34" y="-30" width="68" height="18" rx="8" fill="#d64545"/><rect x="-20" y="-38" width="6" height="14" rx="3" fill="#555"/><rect x="14" y="-38" width="6" height="14" rx="3" fill="#555"/>',
    clock: '<circle r="32" fill="#fff" stroke="#555" stroke-width="4"/><line x1="0" y1="0" x2="0" y2="-20" stroke="#222" stroke-width="4" stroke-linecap="round"/><line x1="0" y1="0" x2="14" y2="6" stroke="#222" stroke-width="4" stroke-linecap="round"/>',
    pts: '<circle r="32" fill="#fff4e5" stroke="#d97706" stroke-width="4"/><text x="0" y="-8" font-size="11" text-anchor="middle" font-family="system-ui" font-weight="800" fill="#92400e">DEMERIT</text>',
    bac: '<path d="M-22 -30 L22 -30 L14 30 L-14 30 Z" fill="#fff" stroke="#555" stroke-width="3"/><path d="M-19 -10 L19 -10 L14 30 L-14 30 Z" fill="#f2b632"/>',
    phone: '<rect x="-20" y="-34" width="40" height="68" rx="7" fill="#222"/><rect x="-16" y="-27" width="32" height="50" rx="3" fill="#7dd3fc"/>',
    belt: '<rect x="-30" y="-34" width="60" height="68" rx="14" fill="#c9ced3"/><line x1="-26" y1="-30" x2="26" y2="30" stroke="#222" stroke-width="9"/><line x1="-28" y1="18" x2="28" y2="18" stroke="#222" stroke-width="9"/>',
    seat: '<rect x="-24" y="-36" width="48" height="26" rx="8" fill="#5b6f88"/><rect x="-28" y="-6" width="56" height="34" rx="8" fill="#6f84a0"/><circle cx="0" cy="-48" r="9" fill="#9aa3ad"/>',
    tire: '<circle r="34" fill="#222"/><circle r="17" fill="#9aa3ad"/><circle r="5" fill="#444"/><path d="M-34 0 A34 34 0 0 1 34 0" fill="none" stroke="#555" stroke-width="3" stroke-dasharray="4 4"/>',
    police: '<path d="M0 -36 L28 -24 L24 14 Q12 32 0 38 Q-12 32 -24 14 L-28 -24 Z" fill="#1d2a3a"/><circle r="10" fill="#f2c94c"/>',
    doc: '<rect x="-28" y="-36" width="56" height="72" rx="5" fill="#fff" stroke="#555" stroke-width="3"/><rect x="-18" y="-22" width="36" height="5" fill="#9aa3ad"/><rect x="-18" y="-10" width="36" height="5" fill="#9aa3ad"/><rect x="-18" y="2" width="24" height="5" fill="#9aa3ad"/>',
    plate: '<rect x="-48" y="-24" width="96" height="48" rx="6" fill="#fff" stroke="#1f3b8a" stroke-width="3"/><text x="0" y="8" font-size="20" text-anchor="middle" font-family="system-ui" font-weight="800" fill="#1f3b8a">ONTARIO</text>',
    gplate: '<rect x="-48" y="-24" width="96" height="48" rx="6" fill="#e8f7ec" stroke="#16a34a" stroke-width="4"/><text x="0" y="8" font-size="20" text-anchor="middle" font-family="system-ui" font-weight="800" fill="#16a34a">EV</text>',
    money: '<rect x="-46" y="-26" width="92" height="52" rx="6" fill="#d9f2d9" stroke="#2e7d32" stroke-width="3"/><circle r="14" fill="none" stroke="#2e7d32" stroke-width="3"/><text x="0" y="6" font-size="16" text-anchor="middle" font-family="system-ui" font-weight="800" fill="#2e7d32">$</text>',
    wheel: '<circle r="34" fill="none" stroke="#333" stroke-width="9"/><circle r="9" fill="#333"/><line x1="-34" y1="0" x2="34" y2="0" stroke="#333" stroke-width="6"/><line x1="0" y1="0" x2="0" y2="30" stroke="#333" stroke-width="6"/>',
    pedal: '<rect x="-34" y="-24" width="22" height="48" rx="5" fill="#444"/><rect x="6" y="-30" width="18" height="60" rx="5" fill="#666"/><ellipse cx="10" cy="40" rx="16" ry="8" fill="#1f6feb"/>',
    zzz: '<text x="0" y="12" font-size="40" text-anchor="middle" font-family="system-ui" font-weight="800" fill="#6366f1">Zzz</text>',
    angry: '<circle r="32" fill="#f87171"/><circle cx="-11" cy="-6" r="4" fill="#111"/><circle cx="11" cy="-6" r="4" fill="#111"/><path d="M-14 16 Q0 4 14 16" fill="none" stroke="#111" stroke-width="4"/><line x1="-20" y1="-18" x2="-6" y2="-12" stroke="#111" stroke-width="4"/><line x1="20" y1="-18" x2="6" y2="-12" stroke="#111" stroke-width="4"/>',
    gas: '<rect x="-26" y="-34" width="40" height="68" rx="5" fill="#d64545"/><rect x="-20" y="-26" width="28" height="18" fill="#fff"/><path d="M14 -20 L26 -10 L26 24" fill="none" stroke="#333" stroke-width="5"/>',
    engine: '<rect x="-34" y="-22" width="68" height="44" rx="6" fill="#6b7280"/><rect x="-24" y="-34" width="48" height="12" rx="3" fill="#4b5563"/><circle cx="0" cy="0" r="10" fill="#d1d5db"/>',
    radar: '<rect x="-30" y="-18" width="60" height="36" rx="8" fill="#222"/><circle cx="-12" cy="0" r="7" fill="#ef4444"/><path d="M12 -14 A14 14 0 0 1 12 14" fill="none" stroke="#9ca3af" stroke-width="3"/>',
    cruise: '<circle r="34" fill="#111"/><path d="M-22 10 A24 24 0 1 1 22 10" fill="none" stroke="#9ca3af" stroke-width="5"/><line x1="0" y1="0" x2="14" y2="-14" stroke="#ef4444" stroke-width="4"/>',
    abs: '<circle r="34" fill="#fff" stroke="#f59e0b" stroke-width="5"/><text x="0" y="9" font-size="24" text-anchor="middle" font-family="system-ui" font-weight="800" fill="#b45309">ABS</text>',
    first: '<rect x="-34" y="-26" width="68" height="52" rx="8" fill="#fff" stroke="#d64545" stroke-width="3"/><rect x="-6" y="-16" width="12" height="32" fill="#d64545"/><rect x="-16" y="-6" width="32" height="12" fill="#d64545"/>',
    crash: '<path d="M0 -36 L9 -12 L34 -14 L14 4 L24 30 L0 14 L-24 30 L-14 4 L-34 -14 L-9 -12 Z" fill="#fbbf24" stroke="#b45309" stroke-width="3"/>',
    hov: '<rect x="-40" y="-30" width="80" height="60" rx="6" fill="#fff" stroke="#111" stroke-width="3"/><path d="M0 -20 L18 0 L0 20 L-18 0 Z" fill="none" stroke="#111" stroke-width="4"/>',
    test: '<rect x="-30" y="-38" width="60" height="76" rx="6" fill="#fff" stroke="#555" stroke-width="3"/><rect x="-12" y="-44" width="24" height="12" rx="3" fill="#555"/><path d="M-18 -14 L-12 -8 L-2 -20" fill="none" stroke="#16a34a" stroke-width="4"/><path d="M-18 10 L-12 16 L-2 4" fill="none" stroke="#16a34a" stroke-width="4"/>',
    people: '<circle cx="-18" cy="-14" r="10" fill="#7b3fa0"/><rect x="-30" y="0" width="24" height="28" rx="8" fill="#7b3fa0"/><circle cx="18" cy="-14" r="10" fill="#2563eb"/><rect x="6" y="0" width="24" height="28" rx="8" fill="#2563eb"/>',
    child: '<rect x="-24" y="-30" width="48" height="60" rx="14" fill="#374151"/><circle cx="0" cy="-12" r="11" fill="#fcd34d"/><rect x="-12" y="2" width="24" height="22" rx="6" fill="#60a5fa"/>',
    horn: '<path d="M-30 -10 L-10 -10 L20 -28 L20 28 L-10 10 L-30 10 Z" fill="#555"/><path d="M28 -14 Q36 0 28 14" fill="none" stroke="#555" stroke-width="4"/>',
    eye: '<path d="M-38 0 Q0 -34 38 0 Q0 34 -38 0 Z" fill="#fff" stroke="#333" stroke-width="3"/><circle r="12" fill="#1f6feb"/><circle r="5" fill="#111"/>',
    mirror: '<rect x="-44" y="-18" width="88" height="36" rx="16" fill="#cfe3f7" stroke="#333" stroke-width="5"/>',
    key: '<circle cx="-18" cy="0" r="14" fill="none" stroke="#b08d1a" stroke-width="7"/><path d="M-4 0 L36 0 M24 0 L24 12 M32 0 L32 10" stroke="#b08d1a" stroke-width="7"/>',
    hazard: '<polygon points="0,-34 32,24 -32,24" fill="#d0021b"/><polygon points="0,-18 18,14 -18,14" fill="#fff"/><polygon points="0,-8 9,8 -9,8" fill="#d0021b"/>',
    speed: '<rect x="-30" y="-38" width="60" height="76" rx="6" fill="#fff" stroke="#111" stroke-width="3"/><text x="0" y="-18" font-size="11" text-anchor="middle" font-family="system-ui" font-weight="800">MAXIMUM</text>',
    hill: '<path d="M-60 34 L0 -26 L60 34 Z" fill="#7fb86a"/><path d="M-60 34 L0 -26" stroke="#5b6168" stroke-width="10"/>',
    gear: '<circle r="22" fill="none" stroke="#555" stroke-width="10" stroke-dasharray="9 5"/><circle r="9" fill="#555"/>',
    ev: '<rect x="-40" y="-18" width="80" height="36" rx="12" fill="#1f6feb"/><path d="M-4 -12 L-12 2 L-2 2 L-6 14 L8 -4 L-2 -4 L4 -12 Z" fill="#ffd400"/>',
    lock: '<rect x="-24" y="-6" width="48" height="40" rx="6" fill="#555"/><path d="M-14 -6 L-14 -18 A14 14 0 0 1 14 -18 L14 -6" fill="none" stroke="#555" stroke-width="7"/>',
    blanket: '<rect x="-40" y="-24" width="80" height="48" rx="10" fill="#60a5fa"/><path d="M-40 -8 L40 -8 M-40 8 L40 8" stroke="#3b82f6" stroke-width="4"/>',
    sun: '<circle r="18" fill="#fbbf24"/><g stroke="#fbbf24" stroke-width="4"><line x1="0" y1="-34" x2="0" y2="-24"/><line x1="0" y1="24" x2="0" y2="34"/><line x1="-34" y1="0" x2="-24" y2="0"/><line x1="24" y1="0" x2="34" y2="0"/></g><rect x="-50" y="14" width="100" height="24" fill="#334155"/>',
    exhaust: '<rect x="-40" y="-8" width="56" height="16" rx="8" fill="#6b7280"/><circle cx="28" cy="-6" r="8" fill="#9ca3af" opacity=".7"/><circle cx="40" cy="-14" r="10" fill="#9ca3af" opacity=".5"/>',
    weight: '<path d="M-30 30 L-20 -14 L20 -14 L30 30 Z" fill="#374151"/><circle cx="0" cy="-22" r="9" fill="none" stroke="#374151" stroke-width="5"/>',
    snowcar: carBody(C.you, 70, 36) + '<path d="M-40 -12 Q0 -40 40 -12" fill="#fff"/>'
  };
  function icon(name, label, label2) {
    var o = rect(0, 0, W, H, "#eef2f6") + g(label ? 100 : 160, 80, 0, IC[name] || "");
    if (label) o += rect(160, 52, 140, 56, "#111", ' rx="14" opacity=".88"') + '<text x="230" y="' + (label2 ? 77 : 89) + '" font-size="' + Math.max(12, Math.min(24, Math.floor(210 / label.length))) + '" font-family="system-ui,sans-serif" font-weight="800" fill="#ffd400" text-anchor="middle">' + label + "</text>" + (label2 ? '<text x="230" y="98" font-size="13" font-family="system-ui,sans-serif" font-weight="700" fill="#fff" text-anchor="middle">' + label2 + "</text>" : "");
    return o;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  /* render(spec, answerLabel, revealed) -> svg string */
  function render(spec, ans, rev) {
    var lab = function (s) { return esc(String(s).replace(/#/g, rev ? (ans || "?") : "?")); };
    var parts = spec.split(";"), head = parts[0].split("+"), body = "", top = "";
    if (head[0] === "ic") { body = icon(parts[1], parts[2] ? lab(parts[2]) : "", parts[3] ? lab(parts[3]) : ""); }
    else {
      var night = head.indexOf("night") > 0;
      body = bg(head[0], night);
      for (var i = 1; i < parts.length; i++) {
        var m = parts[i].split("@"), k = m[0], a = (m[1] || "").split(",");
        var n = function (j) { return +a[j] || 0; };
        if (V[k]) { body += g(n(0), n(1), n(2), V[k](a[3])); if (k === "you") top += txt(n(0), n(1) - 15, "You", 11, "#1f6feb"); }
        else if (k === "light") body += light(n(0), n(1), a[2]);
        else if (k === "stop") body += stop(n(0), n(1));
        else if (k === "hyd") body += hyd(n(0), n(1));
        else if (k === "arrow") body += arrow(n(0), n(1), n(2), n(3), a[4] || null, a[5] ? n(5) : null, a[6] ? n(6) : null);
        else if (k === "go") { if (rev) top = arrow(n(0), n(1), n(2), n(3), "#22c55e", a[5] ? n(5) : null, a[6] ? n(6) : null) + top; }
        else if (k === "dist") top += dist(n(0), n(1), n(2), n(3), lab(a[4] || "#"));
        else if (k === "x") top += xmark(n(0), n(1));
        else if (k === "ok") top += check(n(0), n(1));
        else if (k === "t") top += txt(n(0), n(1), lab(a[2]), +a[3] || 12, a[4] || "#111");
        else if (k === "zebra") body += zebra(n(0), n(1), n(2), n(3), a[4] !== "v");
        else if (k === "cones") body += cones();
        else if (k === "rect") body += rect(n(0), n(1), n(2), n(3), a[4]);
        else if (k === "ln") body += line(n(0), n(1), n(2), n(3), a[4] || "#fff", +a[5] || 2, a[6] || "");
        else if (k === "ic") body += g(n(0), n(1), 0, '<g transform="scale(' + (+a[3] || 0.6) + ')">' + (IC[a[2]] || "") + "</g>");
      }
      for (var j = 1; j < head.length; j++) top = mod(head[j]) + top;
    }
    return '<svg viewBox="0 0 ' + W + " " + H + '" xmlns="http://www.w3.org/2000/svg" role="img">' + body + top + "</svg>";
  }
  /* plain sign-shape swatches for picture answers when there is no matching real sign */
  function shape(kind, fill, stroke, mark) {
    var s = { circle: '<circle cx="50" cy="50" r="40"', diamond: '<polygon points="50,6 94,50 50,94 6,50"', rect: '<rect x="8" y="22" width="84" height="56" rx="5"', tri: '<polygon points="50,10 92,88 8,88"', oct: '<polygon points="33,8 67,8 92,33 92,67 67,92 33,92 8,67 8,33"' }[kind];
    return '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" role="img">' + s + ' fill="' + fill + '" stroke="' + (stroke || "#333") + '" stroke-width="5"/>' + (mark ? '<rect x="30" y="42" width="40" height="6" rx="3" fill="' + mark + '"/><rect x="34" y="54" width="32" height="6" rx="3" fill="' + mark + '"/>' : "") + "</svg>";
  }
  function obj(k, x, y, r, a) { return k === "stop" ? stop(x, y) : V[k] ? g(x, y, r || 0, V[k](a)) : ""; }
  window.G1_SCENE = { render: render, shape: shape, obj: obj };
})();

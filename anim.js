/* G1 Tutor v29: short looping animations, inline SVG + SMIL. Learn and Practice only (never Check or the mock).
   No text inside any animation. Each one shows a rule from the Official MTO Driver's Handbook. */
(function () {
  var S = window.G1_SCENE, ON = true, DUR = 4;
  var MAP = {
    R061: "sb_amber", R062: "sb_behind", R063: "sb_both", R064: "sb_median", R065: "sb_go", R085: "sb_behind", R087: "sb_front", S301: "sb_behind", S302: "sb_both",
    R077: "rail_train", R079: "rail_gate",
    S397: "fl_red", S398: "fl_yel", S391: "fl_grn", S400: "bc_red", S401: "bc_yel",
    R067: "aw_first", R068: "aw_tie",
    R169: "ep_two", R170: "ep_one", R171: "ep_turn", R174: "ep_move",
    R141: "merge", R099: "rb_yield", R098: "rb_ccw", R101: "rb_miss"
  };
  var TYPE = { sb: "School bus lights", rail: "Railway crossing", fl: "Flashing signal", bc: "Flashing signal", aw: "All-way stop", ep: "Emergency vehicle", merge: "Freeway merge", rb: "Roundabout" };
  /* motion is the answer for these, so they stay on the first frame until you answer; the rest play at once */
  var CALM = { sb_behind: 1, rail_train: 1, fl_red: 1, fl_yel: 1, fl_grn: 1, bc_red: 1, bc_yel: 1 };
  function kind(id) { var k = MAP[id]; return k ? k.split("_")[0] : ""; }
  function reduced() { try { return !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; } }
  /* ---- tiny svg helpers ---- */
  function n1(v) { return Math.round(v * 10) / 10; }
  function rect(x, y, w, h, f, ex) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + f + '"' + (ex || "") + "/>"; }
  function line(x1, y1, x2, y2, s, w, d) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + s + '" stroke-width="' + (w || 2) + '"' + (d ? ' stroke-dasharray="' + d + '"' : "") + "/>"; }
  function grp(x, y, r, inner) { return '<g transform="translate(' + x + " " + y + ")" + (r ? " rotate(" + r + ")" : "") + '">' + inner + "</g>"; }
  function obj(k, a) { return S.obj(k, 0, 0, 0, a); }
  function base(spec) { var bg = (spec || "road2").split(";")[0].split("+")[0]; return S.animBg ? S.animBg(bg) : ""; }
  var DIM = { r: "#4a1512", y: "#4a3a0a", g: "#0f3a1c", b: "#10224a" }, BRI = { r: "#ff3b30", y: "#ffcc00", g: "#34c759", b: "#3b82f6", a: "#ffb000" };
  /* a lamp that blinks: ph = 0 starts lit, 1 starts dark. per = seconds for one on/off cycle */
  function lamp(x, y, r, c, ph, per, glow) {
    var lit = BRI[c] || c, dim = DIM[c] || "#3a3a3a", v = ph ? "0;1" : "1;0";
    var an = ON ? '<animate attributeName="opacity" values="' + v + '" keyTimes="0;.5" calcMode="discrete" dur="' + (per || 1) + 's" repeatCount="indefinite"/>' : "";
    var o = '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + dim + '" stroke="#fff" stroke-width="1"/>';
    if (glow) o += '<circle cx="' + x + '" cy="' + y + '" r="' + (r * 1.7) + '" fill="' + lit + '" opacity="' + (ph ? 0 : 0.3) + '">' + (ON ? '<animate attributeName="opacity" values="' + (ph ? "0;.3" : ".3;0") + '" keyTimes="0;.5" calcMode="discrete" dur="' + (per || 1) + 's" repeatCount="indefinite"/>' : "") + "</circle>";
    return o + '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + lit + '" opacity="' + (ph ? 0 : 1) + '">' + an + "</circle>";
  }
  /* loop helper: keyframes up to .88, hold, hide, jump back, show */
  function loopT(kt) { return kt.concat([0.93, 0.94, 1]); }
  function fade() { return '<animate attributeName="opacity" values="1;1;0;0;1" keyTimes="0;.9;.93;.995;1" dur="' + DUR + 's" repeatCount="indefinite"/>'; }
  /* a vehicle that drives a path. kf = [[x,y,t],...] with t in 0..0.88. stat = static frame [x,y,rot] */
  /* v35: PRE = before the answer. In PRE the player's car (opt.you) stays at its first keyframe, so the
     correct move is not shown; everything else (lights, other vehicles, pedestrians) still moves. */
  var PRE = false;
  function still(inner, x, y, r) { return grp(x, y, r || 0, inner); }
  function heading(kf) {
    for (var i = 1; i < kf.length; i++) { var dx = kf[i][0] - kf[0][0], dy = kf[i][1] - kf[0][1]; if (Math.hypot(dx, dy) > 0.5) return Math.atan2(dy, dx) * 180 / Math.PI; }
    return 0;
  }
  function mv(inner, kf, stat, opt) {
    opt = opt || {};
    if (PRE && opt.you) return still(inner, kf[0][0], kf[0][1], opt.norot ? 0 : (opt.rot == null ? heading(kf) : opt.rot));
    if (!ON) return grp(stat[0], stat[1], stat[2] || 0, inner);
    var V = [], cum = [], tot = 0, kp = [], kt = [], i, p, l;
    for (i = 0; i < kf.length; i++) {
      p = kf[i]; l = V[V.length - 1];
      if (!l || l[0] !== p[0] || l[1] !== p[1]) { if (l) tot += Math.hypot(p[0] - l[0], p[1] - l[1]); V.push(p); cum.push(tot); }
      kp.push(V.length - 1); kt.push(p[2]);
    }
    var ks = kp.map(function (j) { return n1(cum[j] / tot * 1000) / 1000; }); ks = ks.concat([ks[ks.length - 1], 0, 0]); kt = loopT(kt);
    var d = "M" + V.map(function (q) { return q[0] + " " + q[1]; }).join(" L");
    return "<g>" + inner + '<animateMotion dur="' + DUR + 's" repeatCount="indefinite" path="' + d + '" keyPoints="' + ks.join(";") + '" keyTimes="' + kt.join(";") + '" calcMode="linear"' + (opt.norot ? "" : ' rotate="auto"') + "/>" + fade() + "</g>";
  }
  /* a group that turns about a point. kf = [[deg,t],...]; stat = deg for the static frame */
  function spin(inner, cx, cy, kf, stat, pre) {
    if (PRE && pre) return still(inner, pre[0], pre[1], pre[2]);
    if (!ON) return '<g transform="rotate(' + stat + " " + cx + " " + cy + ')">' + inner + "</g>";
    var v = kf.map(function (k) { return k[0] + " " + cx + " " + cy; }), kt = kf.map(function (k) { return k[1]; });
    v = v.concat([v[v.length - 1], v[0], v[0]]); kt = loopT(kt);
    return '<g transform="rotate(' + stat + " " + cx + " " + cy + ')">' + inner + '<animateTransform attributeName="transform" type="rotate" values="' + v.join(";") + '" keyTimes="' + kt.join(";") + '" dur="' + DUR + 's" repeatCount="indefinite"/>' + fade() + "</g>";
  }
  /* scale animation (gate arm, stop arm): kf = [[sx,sy,t],...] */
  function scl(inner, x, y, kf) {
    var a = ON ? '<animateTransform attributeName="transform" type="scale" additive="sum" values="' + kf.map(function (k) { return k[0] + " " + k[1]; }).concat([kf[kf.length - 1][0] + " " + kf[kf.length - 1][1], kf[0][0] + " " + kf[0][1], kf[0][0] + " " + kf[0][1]]).join(";") + '" keyTimes="' + loopT(kf.map(function (k) { return k[2]; })).join(";") + '" dur="' + DUR + 's" repeatCount="indefinite"/>' : "";
    return '<g transform="translate(' + x + " " + y + ')">' + inner + a + "</g>";
  }
  /* a group that is visible for part of the loop. kt/vals share a loop */
  function vis(inner, kf) {
    if (!ON) return inner;
    var v = kf.map(function (k) { return k[0]; }), t = kf.map(function (k) { return k[1]; });
    v = v.concat([v[v.length - 1], v[0], v[0]]);
    return "<g>" + inner + '<animate attributeName="opacity" values="' + v.join(";") + '" keyTimes="' + loopT(t).join(";") + '" dur="' + DUR + 's" repeatCount="indefinite"/></g>';
  }
  /* ---- pieces ---- */
  var OCT = "-3,-7 3,-7 7,-3 7,3 3,7 -3,7 -7,3 -7,-3";
  function bus(o) {
    o = o || {}; var c = o.amber ? "a" : "r";
    var lamps = lamp(30, -8, 3.4, c, 0, 1, 1) + lamp(-30, -8, 3.4, c, 0, 1, 1) + lamp(30, 8, 3.4, c, 1, 1, 1) + lamp(-30, 8, 3.4, c, 1, 1, 1);
    var arm = o.arm ? '<line x1="0" y1="0" x2="0" y2="-7" stroke="#444" stroke-width="2"/><g transform="translate(0 -14)"><polygon points="' + OCT + '" fill="#d0021b" stroke="#fff" stroke-width="1.2"/></g>' : "";
    var armG = o.arm ? (o.fold ? scl(arm, 22, -11, [[1, 1, 0], [1, 1, 0.5], [1, 0.02, 0.58], [1, 0.02, 0.88]]) : grp(22, -11, 0, arm)) : "";
    var L = o.fold ? vis(lamps, [[1, 0], [1, 0.5], [0, 0.54], [0, 0.88]]) : lamps;
    return rect(-34, -11, 68, 22, "#f7b500", ' rx="3" stroke="#6b4a00" stroke-width="1.5"') + rect(-28, -5, 54, 10, "#e1a000", ' rx="2"') + armG + L;
  }
  function you(blink) { return obj("you") + (blink ? lamp(15, -8, 2.6, "a", 0, 0.8, 0) + lamp(-15, -8, 2.6, "a", 0, 0.8, 0) : ""); }
  function amb() { return obj("amb") + lamp(17, -7, 3, "r", 0, 0.6, 1) + lamp(17, 7, 3, "b", 1, 0.6, 1); }
  function pol() { return obj("pol") + lamp(0, -7, 3, "r", 0, 0.6, 1) + lamp(0, 7, 3, "b", 1, 0.6, 1); }
  function ped() { return '<circle r="5" fill="#7b3fa0" stroke="#fff" stroke-width="1.5"/>'; }
  function wrap(body, cls) { return body + "</svg>"; }
  /* railway crossing: bg, gates (arm scales), lights */
  function railBase() { return base("rail"); }
  function railGear(gate, lampsVis) {
    var arm = function (x, y, dir) { return scl('<line x1="0" y1="0" x2="0" y2="' + (dir * 40) + '" stroke="#fff" stroke-width="4"/><line x1="0" y1="0" x2="0" y2="' + (dir * 40) + '" stroke="#d0021b" stroke-width="4" stroke-dasharray="6 6"/>', x, y, gate); };
    var post = function (x, y) { var l = lamp(x, y + 4, 3.4, "r", 0, 1, 1) + lamp(x, y + 13, 3.4, "r", 1, 1, 1); return rect(x - 2, y - 6, 4, 26, "#444") + (lampsVis ? vis(l, lampsVis) : l); };
    return arm(186, 118, -1) + post(186, 120) + arm(240, 42, 1) + post(240, 12);
  }
  function lightHead(i, col) {
    var ys = [26, 50, 74], cs = ["r", "y", "g"], o = rect(-125, -70, 350, 240, "#15181D") + rect(32, 6, 36, 88, "#0B0D10", ' rx="8" stroke="#2A2F38" stroke-width="2"');
    for (var k = 0; k < 3; k++) o += k === i ? lamp(50, ys[k], 10, col, 0, 1, 1) : '<circle cx="50" cy="' + ys[k] + '" r="10" fill="' + DIM[cs[k]] + '" stroke="#fff" stroke-width="1"/>';
    return o;
  }
  function beacon(col) { return rect(-125, -70, 350, 240, "#15181D") + line(50, -70, 50, 24, "#5A6069", 3) + rect(28, 24, 44, 44, "#0B0D10", ' rx="7" stroke="#2A2F38" stroke-width="2"') + lamp(50, 46, 14, col, 0, 1, 1); }
  function stops() { return S.obj("stop", 208, 126) + S.obj("stop", 112, 124) + S.obj("stop", 118, 36) + S.obj("stop", 208, 36); }
  function lines4() { return line(125, 43, 160, 43, "#fff", 4) + line(199, 45, 199, 80, "#fff", 4) + line(121, 80, 121, 115, "#fff", 4); }
  function ringPt(a) { var r = a * Math.PI / 180; return [160 + 33 * Math.cos(r), 66 - 33 * Math.sin(r)]; }
  function rbBase(ghost) {
    var o = rect(0, 0, 320, 160, "#24382B") + rect(136, 100, 48, 60, "#33383F") + rect(136, 0, 48, 32, "#33383F") + rect(0, 42, 114, 48, "#33383F") + rect(206, 42, 114, 48, "#33383F") + '<circle cx="160" cy="66" r="46" fill="#33383F"/><circle cx="160" cy="66" r="20" fill="#24382B" stroke="#ddd" stroke-width="3"/>';
    o += line(160, 116, 160, 160, "#F5C518", 2) + line(160, 0, 160, 20, "#F5C518", 0) + line(0, 66, 100, 66, "#F5C518", 2) + line(220, 66, 320, 66, "#F5C518", 2) + line(160, 0, 160, 22, "#F5C518", 2) + line(160, 116, 184, 116, "#fff", 3, "4 3");
    if (ghost) o += '<path d="M200 78 L252 78" stroke="#ffd400" stroke-width="3" stroke-dasharray="5 4" opacity=".8" fill="none"/><polygon points="258,78 248,72 248,84" fill="#ffd400" opacity=".8"/>';
    return o;
  }
  /* ---- the scenes ---- */
  function awRed(first) {
    /* red car from the right. first = it stops before you */
    return first ? mv(obj("red"), [[330, 63, 0], [216, 63, 0.2], [216, 63, 0.45], [-60, 63, 0.78]], [216, 63, 180]) : mv(obj("red"), [[330, 63, 0], [216, 63, 0.28], [216, 63, 0.62], [-60, 63, 0.85]], [216, 63, 180]);
  }
  var SC = {
    sb_behind: function () { return base("road2") + grp(200, 97, 0, bus({ arm: 1 })) + (PRE ? grp(20, 97, 0, you()) : mv(you(), [[20, 97, 0], [90, 97, 0.4]], [90, 97, 0])); },
    sb_both: function () { return base("road2") + grp(170, 97, 0, bus({ arm: 1 })) + (PRE ? grp(20, 97, 0, you()) + grp(310, 63, 180, obj("car")) : mv(you(), [[20, 97, 0], [60, 97, 0.4]], [60, 97, 0]) + mv(obj("car"), [[310, 63, 0], [262, 63, 0.4]], [262, 63, 180])); },
    sb_median: function () { return base("median") + grp(170, 132, 0, bus({ arm: 1 })) + (PRE ? grp(20, 132, 0, you()) : mv(you(), [[20, 132, 0], [60, 132, 0.4]], [60, 132, 0])) + mv(obj("car"), [[330, 28, 0], [-40, 28, 0.8]], [190, 28, 180]); },
    sb_front: function () { return base("road2") + grp(190, 63, 180, bus({ arm: 1 })) + (PRE ? grp(10, 97, 0, you()) : mv(you(), [[10, 97, 0], [100, 97, 0.4]], [100, 97, 0])) + mv(ped(), [[138, 50, 0], [138, 50, 0.25], [138, 107, 0.7], [138, 107, 0.88]], [138, 82, 0], { norot: 1 }); },
    sb_amber: function () { return base("road2") + grp(230, 97, 0, bus({ amber: 1 })) + (PRE ? mv(you(), [[10, 97, 0], [60, 97, 0.5], [70, 97, 0.88]], [60, 97, 0]) : mv(you(), [[10, 97, 0], [60, 97, 0.3], [95, 97, 0.6], [112, 97, 0.88]], [112, 97, 0])); },
    sb_go: function () { return base("road2") + (PRE ? grp(170, 97, 0, bus({ arm: 1 })) + grp(60, 97, 0, you()) : mv(bus({ arm: 1, fold: 1 }), [[170, 97, 0], [170, 97, 0.62], [330, 97, 0.88]], [170, 97, 0]) + mv(you(), [[60, 97, 0], [60, 97, 0.66], [165, 97, 0.88]], [60, 97, 0])); },
    rail_train: function () { return railBase() + railGear([[1, 1, 0], [1, 1, 0.88]]) + grp(145, 97, 0, you()) + mv(obj("train"), [[213, -90, 0], [213, -90, 0.12], [213, 250, 0.62]], [213, 80, 90]); },
    rail_gate: function () {
      var half = [[1, 0.04, 0], [1, 0.04, 0.08], [1, 0.45, 0.28], [1, 0.45, 0.88]];
      var gate = [[1, 0.45, 0], [1, 0.45, 0.3], [1, 0.04, 0.48], [1, 0.04, 0.88]];
      return railBase() + railGear(PRE ? half : gate, PRE ? [[1, 0], [1, 0.88]] : [[1, 0], [1, 0.5], [0, 0.53], [0, 0.88]]) + (PRE ? grp(145, 97, 0, you()) : mv(you(), [[145, 97, 0], [145, 97, 0.56], [330, 97, 0.88]], [110, 97, 0]));
    },
    aw_first: function () {
      var red = PRE ? mv(obj("red"), [[330, 63, 0], [216, 63, 0.2], [216, 63, 0.88]], [216, 63, 180]) : mv(obj("red"), [[216, 63, 0], [216, 63, 0.3], [-60, 63, 0.62]], [216, 63, 180]);
      var me = PRE ? mv(you(), [[177, 190, 0], [177, 190, 0.25], [177, 135, 0.5], [177, 135, 0.88]], [177, 135, -90]) : mv(you(), [[177, 135, 0], [177, 135, 0.5], [177, -40, 0.85]], [177, 135, -90]);
      return base("inter") + stops() + lines4() + red + me;
    },
    aw_tie: function () {
      var red = PRE ? mv(obj("red"), [[330, 63, 0], [216, 63, 0.3], [216, 63, 0.88]], [216, 63, 180]) : mv(obj("red"), [[216, 63, 0], [216, 63, 0.22], [-60, 63, 0.55]], [216, 63, 180]);
      var me = PRE ? mv(you(), [[177, 190, 0], [177, 135, 0.3], [177, 135, 0.88]], [177, 135, -90]) : mv(you(), [[177, 135, 0], [177, 135, 0.42], [177, -40, 0.8]], [177, 135, -90]);
      return base("inter") + stops() + lines4() + red + me;
    },
    ep_two: function () { return base("curb") + (PRE ? grp(170, 100, 0, you()) : mv(you(), [[170, 100, 0], [170, 100, 0.08], [215, 119, 0.3], [222, 119, 0.88]], [215, 119, 0])) + mv(amb(), [[-25, 76, 0], [400, 76, 0.8]], [200, 76, 0]); },
    ep_one: function () { return base("oneway") + (PRE ? grp(170, 97, 0, you()) : mv(you(), [[170, 97, 0], [170, 97, 0.08], [215, 117, 0.3], [222, 117, 0.88]], [215, 117, 0])) + mv(amb(), [[-25, 63, 0], [400, 63, 0.8]], [200, 63, 0]); },
    ep_turn: function () { return base("inter") + (PRE ? grp(177, 100, -90, you(true)) : mv(you(), [[177, 100, 0], [177, 100, 0.06], [177, 50, 0.3], [177, 30, 0.42], [177, 24, 0.47], [180, 19, 0.52], [184, 15, 0.57], [184, 9, 0.62], [184, 9, 0.88]], [195, 14, -90])) + mv(amb(), [[160, 185, 0], [160, 120, 0.4], [160, -60, 0.85]], [160, 60, -90]); },
    ep_move: function () { return base("road4") + grp(215, 126, 0, pol()) + (PRE ? mv(you(), [[10, 123, 0], [70, 123, 0.5], [80, 123, 0.88]], [70, 123, 0]) : mv(you(), [[80, 123, 0], [90, 123, 0.04], [150, 100, 0.3], [235, 96, 0.68], [250, 96, 0.88]], [215, 96, 0])); },
    merge: function () {
      var rd = "#33383F", o = base("freeway") + '<path d="M0 138 L110 126 L130 120 L300 120 L240 148 L110 152 L0 160 Z" fill="' + rd + '"/>' + line(130, 120, 300, 120, "#fff", 2, "10 8");
      return o + mv(obj("red"), [[100, 103, 0], [520, 103, 0.8]], [330, 103, 0]) + (PRE ? mv(you(true), [[10, 150, 0], [70, 143, 0.3], [110, 139, 0.6], [120, 138, 0.88]], [70, 143, 0]) : mv(you(true), [[120, 138, 0], [150, 136, 0.1], [225, 133, 0.35], [278, 118, 0.5], [312, 103, 0.62], [380, 103, 0.8]], [225, 133, 0]));
    },
    rb_yield: function () {
      var c = obj("red");
      var red = spin(grp(160, 99, 0, c), 160, 66, PRE ? [[90, 0], [-90, 0.5], [-200, 0.88]] : [[-200, 0], [-290, 0.4], [-380, 0.88]], 0);
      var me = PRE ? mv(you(), [[172, 172, 0], [172, 138, 0.25], [172, 138, 0.88]], [172, 138, -90]) : mv(you(), [[172, 138, 0], [172, 138, 0.12], [172, 97, 0.28], [183, 89, 0.36], [191, 78, 0.44], [260, 78, 0.62], [330, 78, 0.8]], [172, 138, -90]);
      return rbBase() + red + me;
    },
    rb_ccw: function () { return rbBase() + (PRE ? grp(172, 138, -90, you()) : spin(grp(160, 99, 0, you()), 160, 66, [[0, 0], [-360, 0.88]], -60)); },
    rb_miss: function () { return rbBase(1) + (PRE ? grp(193, 66, -90, you()) : spin(grp(160, 99, 0, you()), 160, 66, [[0, 0], [-360, 0.88]], -60)); },
    fl_red: function () { return lightHead(0, "r"); }, fl_yel: function () { return lightHead(1, "y"); }, fl_grn: function () { return lightHead(2, "g"); },
    bc_red: function () { return beacon("r"); }, bc_yel: function () { return beacon("y"); }
  };
  /* fix: waiting car in the train scene stays put */
  function svg(id, o) {
    o = o || {}; var k = MAP[id]; if (!k) return "";
    PRE = o.phase === "pre";
    ON = !reduced(); var head, light = /^(fl|bc)_/.test(k);
    var s = SC[k]();
    head = '<svg class="sc-svg" viewBox="0 0 350 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + (light ? "Flashing signal" : "Animated scene") + '"' + (o.phase ? ' data-phase="' + o.phase + '"' : "") + ">";
    var body = light ? '<g transform="translate(125 70)">' + s + '</g>' : '<g transform="translate(15 40)">' + s.replace(/^<svg[^>]*>/, "") + '</g>';
    return head + body + "</svg>";
  }
  /* after each render: hold the first frame for the ones that would give the answer away */
  function mount(root) {
    (root || document).querySelectorAll("svg[data-hold]").forEach(function (v) { try { v.pauseAnimations(); v.setCurrentTime(0); } catch (e) {} });
  }
  /* test helper: freeze every animation on screen at t seconds */
  function at(t) { document.querySelectorAll(".anim svg").forEach(function (v) { try { v.pauseAnimations(); v.setCurrentTime(t); } catch (e) {} }); }
  window.G1_ANIM = { has: function (id) { return !!MAP[id]; }, spoil: function (id) { return !CALM[MAP[id]]; }, svg: svg, mount: mount, at: at, reduced: reduced, kind: kind, kindName: function (id) { return TYPE[kind(id)] || ""; }, ids: function () { return Object.keys(MAP); }, name: function (id) { return MAP[id]; } };
})();

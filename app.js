/* G1 Tutor: vanilla JS, no build step. Progress is saved in localStorage on this device. */
(function () {
  "use strict";
  var KEY = "g1tutor.v1";
  var GOAL = "2026-12-31";
  var PER_SECTION = 20, PASS_EACH = 16, READY_SCORE = 18, READY_RUN = 5;
  var LEVELS = {
    1: { short: "L1", name: "Learn", what: "A short teaching card first, then the question. You see the answer and why right away." },
    2: { short: "L2", name: "Practice", what: "Question first. Then the right answer, why it is right, why each wrong answer is wrong, and the trick." },
    3: { short: "L3", name: "Check", what: "Right or wrong only, with a short reason. Full explanations at the end." },
    4: { short: "Mock", name: "Mock", what: "The real format: 20 signs and 20 rules, no help, results only at the end." }
  };
  var BANK = [], BY = {}, SETS = [], SETBY = {};
  var app = document.getElementById("app");
  var level = 1;
  var VER = window.G1_VERSION || "v25";
  var PRAISE = ["Nice!", "Boom!", "Yes!", "Sharp!", "Locked in!", "Great!"];
  var sit = null, mock = null, view = "home";

  /* ---------- helpers ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function dstr(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function today() { return dstr(new Date()); }
  function addDays(s, n) { var p = s.split("-"); var d = new Date(+p[0], +p[1] - 1, +p[2]); d.setDate(d.getDate() + n); return dstr(d); }
  function daysBetween(a, b) { var pa = a.split("-"), pb = b.split("-"); return Math.round((new Date(+pb[0], +pb[1] - 1, +pb[2]) - new Date(+pa[0], +pa[1] - 1, +pa[2])) / 86400000); }
  function niceDate(s) { var p = s.split("-"); var d = new Date(+p[0], +p[1] - 1, +p[2]); return d.toLocaleDateString("en-CA", { weekday: "short", month: "short", day: "numeric" }); }
  function shuffle(a) { var b = a.slice(); for (var i = b.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = b[i]; b[i] = b[j]; b[j] = t; } return b; }
  function code(q) { return q.img || q.id; }
  function toast(msg) { var t = document.getElementById("toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove("show"); }, 1800); }
  function copyText(txt) {
    function fallback() {
      var ta = document.createElement("textarea"); ta.value = txt; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); toast("Copied"); } catch (e) { toast("Copy failed. Select the text and copy it."); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(function () { toast("Copied"); }, fallback); else fallback();
  }

  /* ---------- storage ---------- */
  function fresh() { return { v: 1, started: today(), q: {}, mastered: { 1: {}, 2: {}, 3: {} }, topics: {}, mocks: [], sittings: [] }; }
  var S;
  function migrate(s) {
    var okN = 0;
    if (!s.g) {
      var days = {};
      Object.keys(s.q || {}).forEach(function (id) { ((s.q[id] || {}).hist || []).forEach(function (h) { days[h[0]] = (days[h[0]] || 0) + 1; if (h[2]) okN++; }); });
      s.g = { xp: okN * 8, days: days };
    }
    var d = { xp: 0, days: {}, badges: {}, bestStreak: 0, bestCombo: 0, perfect: 0, goal: 10, goalDone: null, sfx: true, vib: true, quick: false };
    for (var k in d) if (s.g[k] === undefined || s.g[k] === null && k !== "goalDone") s.g[k] = d[k];
    s.mastered = s.mastered || { 1: {}, 2: {}, 3: {} }; [1, 2, 3].forEach(function (l) { s.mastered[l] = s.mastered[l] || {}; });
    s.topics = s.topics || {}; s.mocks = s.mocks || []; s.sittings = s.sittings || [];
    return s;
  }
  function load() { try { var s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s && s.v === 1 && s.q) return migrate(s); } catch (e) {} return migrate(fresh()); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast("Could not save progress on this device"); } }
  S = load();
  var BOX_DAYS = [1, 2, 4, 7, 14];
  function qrec(id) { return S.q[id] || (S.q[id] = { n: 0, ok: 0, bad: 0, last: null, box: 0, due: null, hist: [] }); }
  /* record one answer. firstTry = first answer to this item in this sitting or mock */
  function record(id, lvl, correct, firstTry) {
    var r = qrec(id), t = today();
    r.n++; if (correct) r.ok++; else r.bad++;
    r.last = t; r.hist.push([t, lvl, correct ? 1 : 0]); if (r.hist.length > 30) r.hist = r.hist.slice(-30);
    if (!correct) { r.box = 0; r.due = addDays(t, 1); }
    else if (firstTry && r.due && r.due <= t) {
      if (r.box >= BOX_DAYS.length - 1) { r.due = null; r.box = BOX_DAYS.length; }
      else { r.box++; r.due = addDays(t, BOX_DAYS[r.box]); }
    }
  }
  function dueIds() {
    var t = today();
    return Object.keys(S.q).filter(function (id) { return BY[id] && S.q[id].due && S.q[id].due <= t; })
      .sort(function (a, b) { return S.q[a].due < S.q[b].due ? -1 : S.q[a].due > S.q[b].due ? 1 : S.q[b].bad - S.q[a].bad; });
  }
  function weakIds() {
    var scored = BANK.map(function (q) { var r = S.q[q.id]; var s = (r ? r.bad * 2 - r.ok : 0) + (q.weak ? 1 : 0); return { id: q.id, s: s, missed: r ? r.bad : 0, weak: q.weak }; })
      .filter(function (x) { return x.missed > 0 || x.weak; });
    scored.sort(function (a, b) { return b.s - a.s; });
    return scored.slice(0, 15).map(function (x) { return x.id; });
  }
  function readyRun() { var n = 0; for (var i = S.mocks.length - 1; i >= 0; i--) { if (S.mocks[i].signs >= READY_SCORE && S.mocks[i].rules >= READY_SCORE) n++; else break; } return n; }
  function topicDone(setId, lvl) { return !!(S.topics[setId] && S.topics[setId][lvl]); }

  /* ---------- game: ranks, XP, streak, badges, sound ---------- */
  var RANKS = [
    { n: "Learner", xp: 0 }, { n: "Parking Lot Pro", xp: 400 }, { n: "Neighbourhood Cruiser", xp: 1500 }, { n: "Stop Sign Sharp", xp: 3500 },
    { n: "City Driver", xp: 7000 }, { n: "Highway Hero", xp: 12000 }, { n: "Signal Master", xp: 18500 }, { n: "Road Ready", xp: 26000 }
  ];
  var XP_BASE = { 1: 8, 2: 10, 3: 12 };
  var REDUCED = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var FX = [];
  function rankIdx(xp) { var i = 0; for (var k = 0; k < RANKS.length; k++) if (xp >= RANKS[k].xp) i = k; return i; }
  function rankInfo() {
    var xp = S.g.xp, i = rankIdx(xp), cur = RANKS[i], nx = RANKS[i + 1];
    return { i: i, name: cur.n, xp: xp, next: nx ? nx.n : null, to: nx ? nx.xp : cur.xp, pct: nx ? Math.round((xp - cur.xp) / (nx.xp - cur.xp) * 100) : 100 };
  }
  function studiedToday() { return S.g.days[today()] || 0; }
  function streakNow() { var t = today(), d = S.g.days[t] > 0 ? t : addDays(t, -1), n = 0; while (S.g.days[d] > 0) { n++; d = addDays(d, -1); } return n; }
  function starsFor(id) { var n = 0; [1, 2, 3].forEach(function (l) { if (topicDone(id, l)) n++; }); return n; }
  function totalStars() { var n = 0; SETS.forEach(function (s) { n += starsFor(s.id); }); return n; }
  function noteStudy(n) {
    var t = today(); S.g.days[t] = (S.g.days[t] || 0) + n;
    var keys = Object.keys(S.g.days); if (keys.length > 150) { keys.sort(); keys.slice(0, keys.length - 120).forEach(function (k) { delete S.g.days[k]; }); }
    var st = streakNow(); if (st > S.g.bestStreak) S.g.bestStreak = st;
    if (S.g.goalDone !== t && S.g.days[t] >= S.g.goal) {
      S.g.goalDone = t; addXP(20);
      if (view !== "mock") FX.push({ t: "Daily goal done! +20 XP", s: 2, snd: "badge", vib: [20, 40, 20, 40, 60] });
    }
  }
  function addXP(n, bucket) {
    var before = rankIdx(S.g.xp); S.g.xp += n; if (bucket) bucket.xp += n;
    var after = rankIdx(S.g.xp);
    if (after > before && view !== "mock") FX.push({ t: "Rank up! " + RANKS[after].n, s: 3, snd: "rank", vib: [30, 40, 30, 40, 90] });
  }
  function bestReadyRun() { var best = 0, n = 0; S.mocks.forEach(function (m) { if (m.signs >= READY_SCORE && m.rules >= READY_SCORE) { n++; if (n > best) best = n; } else n = 0; }); return best; }
  function allSets(sec, minStars) { var list = SETS.filter(function (s) { return !sec || s.sec === sec; }); return list.length > 0 && list.every(function (s) { return starsFor(s.id) >= minStars; }); }
  var BADGES = [
    { id: "first_set", icon: "🚦", name: "First set", how: "Finish any set or round at any level.", test: function () { return SETS.some(function (s) { return starsFor(s.id) > 0; }); } },
    { id: "perfect_set", icon: "🎯", name: "Perfect set", how: "Finish a full set with no first-try misses.", test: function () { return S.g.perfect > 0; } },
    { id: "combo10", icon: "🔥", name: "10 in a row", how: "Get 10 right in a row in one round.", test: function () { return S.g.bestCombo >= 10; } },
    { id: "streak3", icon: "📅", name: "3 day streak", how: "Study 3 days in a row.", test: function () { return S.g.bestStreak >= 3; } },
    { id: "streak7", icon: "🗓️", name: "7 day streak", how: "Study 7 days in a row.", test: function () { return S.g.bestStreak >= 7; } },
    { id: "signs_lit", icon: "🔶", name: "Sign Spotter", how: "Light up all 12 sign topics (1 star each).", test: function () { return allSets("signs", 1); } },
    { id: "signs_gold", icon: "🏅", name: "Sign Master", how: "3 stars on all sign topics.", test: function () { return allSets("signs", 3); } },
    { id: "rules_lit", icon: "📘", name: "Rule Reader", how: "Light up all rules topics (1 star each).", test: function () { return allSets("rules", 1); } },
    { id: "rules_gold", icon: "🥇", name: "Rule Master", how: "3 stars on all rules topics.", test: function () { return allSets("rules", 3); } },
    { id: "mock16", icon: "✅", name: "First mock 16+", how: "Score 16 or more in both sections of a mock.", test: function () { return S.mocks.some(function (m) { return m.pass; }); } },
    { id: "flawless", icon: "💎", name: "Flawless mock", how: "Score 40 out of 40 on a mock.", test: function () { return S.mocks.some(function (m) { return m.signs + m.rules >= 40; }); } },
    { id: "ready", icon: "🏁", name: "Road Ready", how: READY_RUN + " mocks in a row with 18+ in both sections.", test: function () { return bestReadyRun() >= READY_RUN; } }
  ];
  function checkBadges(quiet) {
    var got = [];
    BADGES.forEach(function (b) {
      if (!S.g.badges[b.id] && b.test()) { S.g.badges[b.id] = today(); got.push(b); if (!quiet && view !== "mock") FX.push({ t: "Badge: " + b.name, s: 2, snd: "badge", vib: [20, 40, 20, 40, 60] }); }
    });
    return got;
  }
  function badgeCount() { return Object.keys(S.g.badges).length; }

  var AC = null, tapped = false;
  ["pointerdown", "click", "keydown", "touchend"].forEach(function (ev) { document.addEventListener(ev, function () { tapped = true; }, true); });
  function tone(f, t, d, type, v) {
    var o = AC.createOscillator(), g = AC.createGain(), n = AC.currentTime + t;
    o.type = type || "sine"; o.frequency.setValueAtTime(f, n);
    g.gain.setValueAtTime(0.0001, n); g.gain.exponentialRampToValueAtTime(v || 0.1, n + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, n + d);
    o.connect(g); g.connect(AC.destination); o.start(n); o.stop(n + d + 0.05);
  }
  var SND = {
    ok: [[660, 0, .12], [880, .08, .16]],
    bad: [[330, 0, .2, "triangle", .07], [262, .14, .26, "triangle", .06]],
    c3: [[660, 0, .1], [784, .08, .1], [988, .16, .22]],
    c5: [[660, 0, .1], [784, .08, .1], [988, .16, .1], [1175, .24, .26]],
    c10: [[523, 0, .1], [659, .08, .1], [784, .16, .1], [1047, .24, .1], [1319, .34, .4]],
    rank: [[523, 0, .14], [659, .12, .14], [784, .24, .14], [1047, .36, .5, "triangle", .12]],
    badge: [[784, 0, .12], [988, .1, .12], [1319, .2, .32]],
    done: [[523, 0, .12], [784, .1, .12], [1047, .2, .4]],
    tap: [[520, 0, .05, "sine", .05]]
  };
  function sfx(k) {
    if (view === "mock" || !tapped || !S.g.sfx || !SND[k]) return;
    var C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    try { if (!AC) AC = new C(); if (AC.state === "suspended") AC.resume(); SND[k].forEach(function (n) { tone(n[0], n[1], n[2], n[3], n[4]); }); } catch (e) {}
  }
  function buzz(p) { if (view === "mock" || !S.g.vib || !navigator.vibrate) return; try { navigator.vibrate(p); } catch (e) {} }
  function celebrate(text, size) {
    var box = document.getElementById("fx"); if (!box || view === "mock") return;
    var m = document.createElement("div"); m.className = "fxmsg s" + size; m.textContent = text; box.appendChild(m);
    setTimeout(function () { if (m.parentNode) m.parentNode.removeChild(m); }, 2300);
    if (!REDUCED && size >= 2) {
      var cols = ["#ffcc00", "#1d7a3a", "#2b6cb0", "#e5543c", "#8e44ad"], n = size >= 3 ? 36 : 18;
      for (var i = 0; i < n; i++) {
        var p = document.createElement("i"); p.className = "conf"; p.style.left = Math.round(Math.random() * 100) + "%"; p.style.background = cols[i % cols.length];
        p.style.animationDelay = (Math.random() * 0.35).toFixed(2) + "s"; p.style.setProperty("--dx", Math.round(Math.random() * 120 - 60) + "px"); box.appendChild(p);
        (function (el) { setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 2600); })(p);
      }
    }
  }
  /* keep the right answer (and the picked one) visible above the feedback sheet */
  function showAnswer() {
    var sh = document.querySelector(".sheet"), rt = document.querySelector(".opt.right"); if (!sh || !rt) return;
    var wr = document.querySelector(".opt.wrong"), top = window.innerHeight - sh.offsetHeight, low = rt.getBoundingClientRect().bottom, high = rt.getBoundingClientRect().top;
    if (wr) { var b = wr.getBoundingClientRect(); low = Math.max(low, b.bottom); high = Math.min(high, b.top); }
    var over = low - top + 14, room = high - 80;
    var by = Math.min(over, room); if (by > 0) window.scrollBy({ top: by, behavior: REDUCED ? "auto" : "smooth" });
  }
  function sparks(el) {
    var box = document.getElementById("fx"); if (REDUCED || !el || !box || view === "mock") return;
    var r = el.getBoundingClientRect(), cx = r.left + r.width * 0.5, cy = r.top + r.height * 0.5, cols = ["#58cc02", "#89e219", "#ffc800", "#1cb0f6"];
    for (var i = 0; i < 16; i++) {
      var a = (i / 16) * 6.283 + Math.random() * 0.3, d = 70 + Math.random() * 80, p = document.createElement("i"); p.className = "spark";
      p.style.left = Math.round(cx) + "px"; p.style.top = Math.round(cy) + "px"; p.style.background = cols[i % cols.length];
      p.style.setProperty("--dx", Math.round(Math.cos(a) * d) + "px"); p.style.setProperty("--dy", Math.round(Math.sin(a) * d) + "px"); box.appendChild(p);
      (function (n) { setTimeout(function () { if (n.parentNode) n.parentNode.removeChild(n); }, 900); })(p);
    }
  }
  function flushFx() {
    var list = FX; FX = []; if (view === "mock") return;
    list.forEach(function (f, i) { setTimeout(function () { celebrate(f.t, f.s); if (f.snd) sfx(f.snd); if (f.vib) buzz(f.vib); }, i * 1100); });
  }
  var KW = /\b(?:not|never|no|only|always|must|should|may|illegal|except|at least|least|most|first|before|after|unless|all|both|any|none|maximum|minimum|cannot|can't|don't|who|why|which|how (?:many|long|far|much|often|fast))\b|\b\d+(?:[.,]\d+)?(?:\s?(?:km\/h|metres|meters|seconds?|minutes?|hours?|years?|days?|km|cm|m|%))?(?!\w)/gi;
  function emph(s) {
    var out = "", last = 0, m; KW.lastIndex = 0;
    while ((m = KW.exec(s))) { out += esc(s.slice(last, m.index)) + '<strong class="kw">' + esc(m[0]) + "</strong>"; last = m.index + m[0].length; }
    return out + esc(s.slice(last));
  }

  /* ---------- question pieces ---------- */
  function optionsFor(q) {
    var o = [{ t: q.a, w: q.why[0], ok: true }];
    q.d.forEach(function (t, i) { o.push({ t: t, w: q.why[i + 1], ok: false }); });
    return shuffle(o);
  }
  function signHtml(q) {
    if (!q.img) return "";
    return '<div class="sign"><img src="' + esc((window.G1_IMG || {})[q.img] || "") + '" alt="' + esc(q.desc || "Road sign") + '"></div><p class="muted small">' + esc(q.desc || "") + "</p>";
  }
  function srcLink(q) { return '<a href="' + esc(q.src) + '" target="_blank" rel="noopener">Handbook section</a>'; }

  /* ---------- sittings (Levels 1 to 3) ---------- */
  function startSitting(lvl, ids, name, setId, extra) {
    if (!ids.length) { toast("Nothing in this set right now"); return; }
    var order = lvl === 1 ? ids.slice() : shuffle(ids);
    extra = extra || {};
    sit = { level: lvl, name: name, setId: setId || null, ids: ids.slice(), queue: order, items: {}, cur: null, done: false, steps: 0, combo: 0, best: 0, xp: 0, quick: !!extra.quick, parent: extra.parent || null, newBadges: [], starNew: false };
    ids.forEach(function (id) { sit.items[id] = { status: "new", streak: 0, attempts: 0, missedFirst: false, taught: false }; });
    view = "sit"; location.hash = "#sit"; nextItem();
  }
  function masteredCount() { var n = 0; for (var k in sit.items) if (sit.items[k].status === "mastered") n++; return n; }
  function nextItem() {
    if (!sit.queue.length) { finishSitting(); return; }
    var id = sit.queue.shift(); var it = sit.items[id];
    sit.cur = { id: id, opts: optionsFor(BY[id]), pick: -1, phase: (sit.level === 1 && !it.taught) ? "teach" : "ask" };
    render();
  }
  function requeue(id, gap) { var pos = Math.min(gap, sit.queue.length); sit.queue.splice(pos, 0, id); }
  function answerSit(i) {
    var c = sit.cur; if (c.phase !== "ask") return;
    var id = c.id, it = sit.items[id], ok = c.opts[i].ok, first = it.attempts === 0;
    c.pick = i; c.phase = "feedback"; it.attempts++; sit.steps++;
    record(id, sit.level, ok, first);
    if (first) {
      if (ok) { it.status = "mastered"; S.mastered[sit.level][id] = today(); }
      else { it.missedFirst = true; it.status = "learning"; it.streak = 0; requeue(id, 3); }
    } else if (ok) {
      it.streak++;
      if (it.streak >= 2) { it.status = "mastered"; S.mastered[sit.level][id] = today(); }
      else requeue(id, 5);
    } else { it.streak = 0; requeue(id, 3); }
    /* game: XP, combo, effects */
    var gain = 0, notes = [], snd = ok ? "ok" : "bad", vib = ok ? 12 : [30, 40, 30];
    if (ok) {
      gain += XP_BASE[sit.level] || 8;
      if (first) { gain += 5; notes.push("First try +5"); }
      sit.combo++; if (sit.combo > sit.best) sit.best = sit.combo; if (sit.combo > S.g.bestCombo) S.g.bestCombo = sit.combo;
      var cb = Math.min(sit.combo - 1, 5); if (cb > 0) { gain += cb; notes.push("Combo +" + cb); }
      if (!first && it.status === "mastered") { gain += 8; notes.push("Comeback +8"); }
      var cm = sit.combo;
      if (cm === 3 || cm === 5 || cm === 10 || (cm > 10 && cm % 10 === 0)) {
        var mb = cm >= 10 ? 50 : cm >= 5 ? 25 : 10; gain += mb; notes.push(cm + " in a row +" + mb);
        FX.push({ t: "🔥 " + cm + " in a row!", s: cm >= 10 ? 3 : cm >= 5 ? 2 : 1, snd: cm >= 10 ? "c10" : cm >= 5 ? "c5" : "c3", vib: [20, 40, 20, 40, 60] });
        snd = null; vib = null;
      }
    } else { sit.combo = 0; }
    c.gain = gain; c.notes = notes;
    if (gain) addXP(gain, sit);
    noteStudy(1);
    checkBadges(false).forEach(function (b) { sit.newBadges.push(b); });
    save(); render();
    if (snd) sfx(snd); if (vib) buzz(vib);
    if (ok) sparks(document.querySelector(".opt.right"));
    showAnswer();
    flushFx();
  }
  function finishSitting() {
    sit.done = true;
    var missed = sit.ids.filter(function (id) { return sit.items[id].missedFirst; });
    var flawless = missed.length === 0, lvl = sit.level;
    var target = sit.setId || sit.parent;
    if (sit.setId) { S.topics[sit.setId] = S.topics[sit.setId] || {}; if (!S.topics[sit.setId][lvl]) sit.starNew = true; S.topics[sit.setId][lvl] = today(); }
    else if (sit.parent) {
      var st = SETBY[sit.parent];
      if (st.qids.every(function (id) { return S.mastered[lvl][id]; })) { S.topics[sit.parent] = S.topics[sit.parent] || {}; if (!S.topics[sit.parent][lvl]) sit.starNew = true; S.topics[sit.parent][lvl] = today(); }
    }
    var bonus = 10 + (flawless ? 15 : 0) + (sit.starNew ? 30 : 0);
    sit.bonus = bonus; sit.flawless = flawless;
    addXP(bonus, sit);
    if (flawless && sit.setId) S.g.perfect++;
    checkBadges(false).forEach(function (b) { sit.newBadges.push(b); });
    FX.push({ t: (sit.setId ? "Set done! +" : "Round done! +") + sit.xp + " XP", s: 3, snd: "done", vib: [30, 50, 30, 50, 100] });
    var rk = rankInfo();
    sit.summary = LEVELS[lvl].short + " " + sit.name + ": " + sit.ids.length + " mastered, missed first try: " + (missed.length ? missed.map(function (id) { return code(BY[id]); }).join(", ") : "none") +
      " | +" + sit.xp + " XP, total " + S.g.xp + " (" + rk.name + ")" +
      " | stars " + (target ? starsFor(target) + " of 3 here, " : "") + totalStars() + " of " + SETS.length * 3 + " overall" +
      " | streak " + streakNow() + (streakNow() === 1 ? " day" : " days") + " | best combo " + sit.best;
    S.sittings.push({ date: today(), level: lvl, set: sit.setId || sit.parent, name: sit.name, n: sit.ids.length, missed: missed, summary: sit.summary });
    if (S.sittings.length > 300) S.sittings = S.sittings.slice(-300);
    save(); render(); window.scrollTo(0, 0); flushFx();
  }
  /* ---------- mock (Level 4) ---------- */
  function drawSection(sec) {
    var pool = shuffle(BANK.filter(function (q) { return q.sec === sec; })), out = [], seen = {};
    for (var i = 0; i < pool.length && out.length < PER_SECTION; i++) {
      var q = pool[i];
      if (q.img) { if (seen[q.img]) continue; seen[q.img] = 1; }
      out.push(q.id);
    }
    return out;
  }
  function startMock() {
    var ids = drawSection("signs").concat(drawSection("rules"));
    mock = { items: ids.map(function (id) { return { id: id, opts: optionsFor(BY[id]), pick: -1 }; }), i: 0, done: false };
    view = "mock"; location.hash = "#mock"; render();
  }
  function finishMock() {
    var signs = 0, rules = 0;
    mock.items.forEach(function (it) {
      var ok = it.pick >= 0 && it.opts[it.pick].ok;
      if (ok) { if (BY[it.id].sec === "signs") signs++; else rules++; }
      record(it.id, 4, ok, true);
    });
    mock.done = true; mock.signs = signs; mock.rules = rules; mock.pass = signs >= PASS_EACH && rules >= PASS_EACH;
    S.mocks.push({ date: today(), signs: signs, rules: rules, pass: mock.pass });
    /* rewards on the results screen only: no effects, no sound */
    var rankBefore = rankIdx(S.g.xp);
    mock.xp = (signs + rules) * 2 + (mock.pass ? 50 : 0) + (signs >= READY_SCORE && rules >= READY_SCORE ? 100 : 0);
    S.g.xp += mock.xp; noteStudy(mock.items.length); FX = [];
    mock.rankUp = rankIdx(S.g.xp) > rankBefore ? RANKS[rankIdx(S.g.xp)].n : null;
    mock.newBadges = checkBadges(true); FX = [];
    save(); window.scrollTo(0, 0); render();
  }
  /* ---------- views ---------- */
  function progressBar(n, total, cls) { var pct = total ? Math.round(n / total * 100) : 0; return '<div class="bar ' + (cls || "") + '" role="progressbar" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + n + '"><i style="width:' + pct + '%"></i></div>'; }
  function goalLine() { var left = daysBetween(today(), GOAL); return left >= 0 ? "Goal: done by December 31, 2026. " + left + (left === 1 ? " day" : " days") + " left." : "Goal date (December 31, 2026) has passed. Keep going until the readiness bar is full."; }
  function readinessHtml() {
    var run = readyRun();
    return '<p><b>Readiness: ' + run + " of " + READY_RUN + "</b></p>" + progressBar(run, READY_RUN, "y") +
      '<p class="muted small">Voiture\'s recommendation, not an official rule: book the real test after ' + READY_RUN + " mocks in a row with " + READY_SCORE + " or more out of 20 in both sections.</p>";
  }
  function setTags(id) { var h = ""; [1, 2, 3].forEach(function (l) { h += '<span class="tag' + (topicDone(id, l) ? " done" : "") + '">' + LEVELS[l].short + (topicDone(id, l) ? " done" : "") + "</span>"; }); return h; }

  /* ---------- game views ---------- */
  function heroHtml() {
    var r = rankInfo(), st = streakNow(), done = studiedToday(), goal = S.g.goal, met = done >= goal;
    var msg = st === 0 ? "Study today to start a streak." : (done === 0 ? "Study today to keep your " + st + " day streak." : "Streak is safe for today.");
    var h = '<section class="hero" aria-label="Your rank"><div class="heroTop"><div><span class="eyebrow">Rank ' + (r.i + 1) + " of " + RANKS.length + '</span><div class="rank">' + esc(r.name) + '</div></div><div class="xpbig"><b>' + r.xp + "</b> XP</div></div>" +
      '<div class="xpbar" role="progressbar" aria-label="Progress to next rank" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + r.pct + '"><i style="width:' + r.pct + '%"></i></div>' +
      '<p class="small herosub">' + (r.next ? (r.to - r.xp) + " XP to " + esc(r.next) : "Top rank. Keep it sharp with mocks.") + "</p>" +
      '<div class="chips"><div class="chip"><span class="cl">Streak</span><b>🔥 ' + st + (st === 1 ? " day" : " days") + '</b><span class="cs">Best: ' + S.g.bestStreak + "</span></div>" +
      '<div class="chip"><span class="cl">Daily goal</span><b>' + (met ? "Done ✓" : Math.min(done, goal) + " of " + goal) + '</b><div class="xpbar sm"><i style="width:' + Math.min(100, Math.round(done / goal * 100)) + '%"></i></div></div></div>' +
      '<p class="small herosub">' + esc(msg) + "</p></section>";
    return h;
  }
  function badgesHtml(full) {
    var h = '<div class="badges">';
    BADGES.forEach(function (b) {
      var got = S.g.badges[b.id];
      h += '<div class="badge' + (got ? " got" : "") + '"><span class="bi" aria-hidden="true">' + (got ? b.icon : "?") + '</span><span class="bt"><b>' + esc(b.name) + "</b>" + (full || !got ? '<span class="muted small">' + esc(b.how) + "</span>" : "") + (got && full ? '<span class="small ok-t">Earned ' + esc(niceDate(got)) + "</span>" : "") + "</span></div>";
    });
    return h + "</div>";
  }
  function nextSetId(lvl) { for (var i = 0; i < SETS.length; i++) if (!topicDone(SETS[i].id, lvl)) return SETS[i].id; return null; }
  function pickQuick(st, lvl) {
    var un = st.qids.filter(function (id) { return !S.mastered[lvl][id]; }), dn = st.qids.filter(function (id) { return S.mastered[lvl][id]; });
    return shuffle(un).concat(shuffle(dn)).slice(0, 5);
  }
  function playSet(setId, lvl) {
    var st = SETBY[setId];
    if (S.g.quick) startSitting(lvl, pickQuick(st, lvl), st.name + " (quick 5)", null, { quick: true, parent: st.id });
    else startSitting(lvl, st.qids, st.name, st.id);
    window.scrollTo(0, 0);
  }
  function mapHtml() {
    var h = "", lastSec = "", nextId = nextSetId(level), idx = 0, open = false;
    function worldStats(sec) { var l = SETS.filter(function (s) { return s.sec === sec; }); var lit = l.filter(function (s) { return starsFor(s.id) > 0; }).length, stars = 0; l.forEach(function (s) { stars += starsFor(s.id); }); return lit + " of " + l.length + " lit, " + stars + " of " + l.length * 3 + " stars"; }
    SETS.forEach(function (st) {
      if (st.sec !== lastSec) {
        if (open) h += "</div>";
        lastSec = st.sec; idx = 0; open = true;
        h += '<h2 class="world">' + (st.sec === "signs" ? "World 1: Signs, lights and markings" : "World 2: Rules of the road") + '</h2><p class="muted small">' + worldStats(st.sec) + '</p><div class="path">';
      }
      idx++;
      var stars = starsFor(st.id), isNext = st.id === nextId;
      var cls = "node " + (st.sec === "signs" ? "sign" : "rule") + (stars ? " lit s" + stars : "") + (isNext ? " next" : "");
      var sg = ""; for (var k = 1; k <= 3; k++) sg += '<span class="' + (k <= stars ? "on" : "off") + '">★</span>';
      h += '<button class="' + cls + '" data-set="' + st.id + '" aria-label="' + esc(st.name) + ", " + stars + ' of 3 stars"><span class="pin" aria-hidden="true"><b>' + (stars === 3 ? "★" : idx) + '</b></span><span class="ntxt"><b>' + esc(st.name) + '</b><span class="muted small">' + st.qids.length + " questions" + (isNext ? " · next up" : "") + '</span></span><span class="stars" aria-hidden="true">' + sg + "</span></button>";
    });
    if (open) h += "</div>";
    return h;
  }

  function homeView() {
    var due = dueIds();
    var h = "<h1>G1 Tutor</h1><p>" + esc(goalLine()) + "</p>" + heroHtml();
    if (due.length) h += '<div class="card"><h3>Review first: ' + due.length + ' due</h3><p class="muted small">Questions you missed on earlier days. Up to ' + (S.g.quick ? 5 : 15) + ' at a time, at the level picked below.</p>' +
      '<button class="btn primary block big" data-act="review">Start review</button></div>';
    h += '<div class="card play"><h3>Pick a level</h3><div class="seg" role="group" aria-label="Level">';
    [1, 2, 3].forEach(function (l) { h += '<button type="button" data-level="' + l + '" class="' + (l === level ? "on" : "") + '">' + LEVELS[l].short + " " + LEVELS[l].name + "</button>"; });
    h += '</div><p class="muted small">' + esc(LEVELS[level].what) + "</p>";
    h += '<h3>Round size</h3><div class="seg" role="group" aria-label="Round size"><button type="button" data-round="full" class="' + (S.g.quick ? "" : "on") + '">Full set</button><button type="button" data-round="quick" class="' + (S.g.quick ? "on" : "") + '">Quick 5 (bus ride)</button></div>';
    var nid = nextSetId(level);
    h += nid ? '<button class="btn primary block big" data-act="playnext">▶ Play next: ' + esc(SETBY[nid].name) + "</button>" : '<p class="fb ok">Every topic has a star at this level. Try the next level, or take a mock.</p>';
    h += "</div>";
    h += "<h2>Your map</h2><p class=\"muted small\">Star 1 is Learn, star 2 is Practice, star 3 is Check. Tap a topic to play it at the level above.</p>";
    h += mapHtml();
    h += '<button class="set" data-act="weak"><span class="nm">Weak spots</span><span class="tag">' + weakIds().length + " questions</span></button>";
    h += "<h2>Badges: " + badgeCount() + " of " + BADGES.length + "</h2>" + badgesHtml(false);
    h += "<h2>Level 4 Mock</h2><div class=\"card\">" +
      "<p>20 sign questions and 20 rules questions, drawn at random. One at a time, no feedback until the end. Pass needs 16 of 20 (80%) in each section. No game effects in here. It is the real format. Results give XP and badges.</p>" +
      readinessHtml() + '<button class="btn primary block" data-act="mock">Start a mock</button></div>';
    h += '<details class="card"><summary><b>How to use this</b></summary><ol class="steps">' +
      "<li>Do each topic at Level 1 Learn. Each finished topic gives a star.</li><li>Then do it again at Level 2 Practice, then Level 3 Check.</li>" +
      "<li>Short on time? Pick Quick 5. Five questions count toward the topic too.</li>" +
      "<li>When every topic is done at Level 3, take Mocks until the readiness bar is full: " + READY_RUN + " in a row with 18+/20 in both sections.</li>" +
      "<li>Start each visit with Review if it shows up. Those are misses from earlier days.</li></ol>" +
      '<p class="muted small">Progress is saved on this phone, in this app only. It does not sync. After each set, tap Copy and send the summary line to Voiture.</p></details>';
    h += '<details class="card"><summary><b>Game settings</b></summary><div class="row settings"><button type="button" class="btn" data-act="tsfx" aria-pressed="' + !!S.g.sfx + '">Sound: ' + (S.g.sfx ? "on" : "off") + '</button><button type="button" class="btn" data-act="tvib" aria-pressed="' + !!S.g.vib + '">Vibration: ' + (S.g.vib ? "on" : "off") + "</button></div>" +
      '<h3>Daily goal (answers)</h3><div class="seg" role="group" aria-label="Daily goal">' + [5, 10, 20].map(function (g) { return '<button type="button" data-goal="' + g + '" class="' + (S.g.goal === g ? "on" : "") + '">' + g + "</button>"; }).join("") + '</div><p class="muted small">Sound and vibration only play in Levels 1 to 3, never in the mock. Vibration works on most Android phones. iPhones do not support it in web apps.</p></details>';
    h += '<p class="muted small verline">G1 Tutor ' + esc(VER) + "</p>";
    h += '<div class="card small muted"><p>About the real test (from drivetest.ca): multiple choice, two or three sections such as signs and rules of the road, at least 80% total to pass, not timed, usually 20 to 30 minutes. The number of questions and a mark per section are not published; this mock uses 20 + 20 and 16 in each, which is stricter than 80% total.</p>' +
      "<p>8 questions are the official MTO sample questions word for word. All the others were written by Voiture in the handbook's wording, so they are practice, not real test questions. Sign pictures are the official handbook images.</p></div>";
    return h;
  }

  function comboMeter() {
    var c = sit.combo, nx = c < 3 ? 3 : c < 5 ? 5 : c < 10 ? 10 : (Math.floor(c / 10) + 1) * 10, prev = c < 3 ? 0 : c < 5 ? 3 : c < 10 ? 5 : Math.floor(c / 10) * 10;
    var pct = Math.round((c - prev) / (nx - prev) * 100);
    return '<div class="gbar"><span class="combo' + (c >= 3 ? " hot" : "") + '">🔥 <b>' + c + '</b> in a row</span><div class="meter" aria-hidden="true"><i style="width:' + pct + '%"></i></div><span class="xpchip">+' + sit.xp + " XP</span></div>";
  }
  function sitView() {
    var total = sit.ids.length, m = masteredCount();
    if (sit.done) {
      var dh = '<p class="muted small">' + LEVELS[sit.level].short + " " + LEVELS[sit.level].name + " · " + esc(sit.name) + "</p>" +
        "<p><b>" + m + " of " + total + " mastered</b></p>" + progressBar(m, total);
      return dh + endSitView();
    }
    var c = sit.cur, q = BY[c.id], it = sit.items[c.id], fb = c.phase === "feedback";
    var enter = !c.seen; c.seen = true;
    var pct = total ? Math.round(m / total * 100) : 0;
    var cpct = (function () { var cc = sit.combo, nx = cc < 3 ? 3 : cc < 5 ? 5 : cc < 10 ? 10 : (Math.floor(cc / 10) + 1) * 10, pv = cc < 3 ? 0 : cc < 5 ? 3 : cc < 10 ? 5 : Math.floor(cc / 10) * 10; return Math.round((cc - pv) / (nx - pv) * 100); })();
    var h = '<div class="rbar"><button type="button" class="x" data-act="quit" aria-label="Leave this round">✕</button>' +
      '<div class="rprog" role="progressbar" aria-label="Mastered in this round" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + m + '"><i style="width:' + pct + '%"></i></div>' +
      '<span class="rchip cmb' + (sit.combo >= 3 ? " hot" : "") + '" aria-label="' + sit.combo + ' in a row">🔥 ' + sit.combo + "</span>" +
      '<span class="rchip xpc" aria-label="XP this round">⚡ ' + sit.xp + " XP</span>" +
      '<button type="button" class="x" id="sndBtn2" data-act="tsfx" aria-label="Sound">' + (S.g.sfx ? "🔊" : "🔇") + "</button></div>" +
      '<div class="cmeter" aria-hidden="true"><i style="width:' + cpct + '%"></i></div>' +
      '<p class="rsub">' + LEVELS[sit.level].short + " " + LEVELS[sit.level].name + " · " + esc(sit.name) + " · " + m + " of " + total + " mastered · " + esc(VER) + "</p>";
    if (it.status === "learning" && (c.phase !== "feedback" || it.attempts > 1)) h += '<p class="tag">Coming back: get it right twice in a row (' + it.streak + " of 2)</p>";
    if (c.phase === "teach") {
      h += '<div class="card learn' + (enter ? " enter" : "") + '"><p class="muted small">Learn · ' + esc(q.topic) + "</p>" + signHtml(q) +
        "<h3>" + esc(q.img ? "What it means" : "The rule") + "</h3><p><b>" + esc(q.img && q.q === "What does this sign mean?" ? q.a : q.q + " " + q.a) + "</b></p>" +
        "<p>" + esc(q.why[0]) + "</p>" + '<div class="trick">Trick: ' + esc(q.trick) + "</div><p class=\"small\">" + srcLink(q) + "</p></div>" +
        '<div class="sticky-foot"><button class="btn primary block big" data-act="taught">Got it. Quiz me</button></div>';
      return h;
    }
    h += '<div class="qwrap' + (enter ? " enter" : "") + '">' + signHtml(q) + '<p class="q">' + emph(q.q) + "</p></div>";
    var showWhy = fb && sit.level < 3, ok = fb && c.opts[c.pick].ok, fresh = fb && !c.fbSeen; if (fb) c.fbSeen = true;
    h += '<div class="opts">';
    c.opts.forEach(function (o, i) {
      var cls = "opt o" + i, pick = i === c.pick;
      if (fb) { if (o.ok) cls += " right" + (fresh ? " fresh" : ""); else if (pick) cls += " wrong" + (fresh ? " shake" : ""); else if (!c.showOthers) cls += " dim"; }
      var why = "";
      if (showWhy && (o.ok || pick || c.showOthers)) why = '<span class="why">' + (o.ok ? "Right: " : pick ? "Your pick: " : "") + esc(o.w) + "</span>";
      var pop = fresh && pick && ok && c.gain ? '<span class="xppop" aria-hidden="true">+' + c.gain + "</span>" : "";
      h += '<button class="' + cls + '" data-opt="' + i + '"' + (fb ? " disabled" : "") + '><span class="k">' + "ABCD"[i] + "</span><span>" + esc(o.t) + why + "</span>" + pop + "</button>";
    });
    h += "</div>";
    if (fb) {
      var right = c.opts.filter(function (o) { return o.ok; })[0];
      h += '<div class="sheetpad"></div><div class="sheet ' + (ok ? "good" : "miss") + (fresh ? " fresh" : "") + '" role="status"><div class="sheetin">' +
        '<div class="fb ' + (ok ? "ok" : "no") + '">' + esc(ok ? PRAISE[sit.steps % PRAISE.length] + (c.gain ? " +" + c.gain + " XP" : "") : "Not quite, it comes back") + "</div>";
      if (ok && c.notes && c.notes.length) h += '<p class="small gnotes">' + esc(c.notes.join(" · ")) + "</p>";
      if (!ok) h += '<p class="sans">Answer: <b>' + esc(right.t) + '</b></p><p class="small gnotes">It comes back in a few questions. That is how it sticks.</p>';
      if (sit.level === 3) h += '<p class="swhy">' + esc(q.why[0]) + "</p>";
      else h += '<div class="trick">Trick: ' + esc(q.trick) + '</div><div class="row sheetlinks"><button type="button" class="linkbtn" data-act="others" aria-expanded="' + !!c.showOthers + '">' + (c.showOthers ? "Hide the others" : "See why the others are wrong") + '</button><span class="small">' + srcLink(q) + "</span></div>";
      h += '<button class="btn block big go" data-act="next">Next</button></div></div>';
    }
    return h;
  }
  function endSitView() {
    var missed = sit.ids.filter(function (id) { return sit.items[id].missedFirst; });
    var target = sit.setId || sit.parent, rk = rankInfo();
    var h = '<div class="card cele"><h2>' + (sit.setId ? "Set done" : "Round done") + "</h2><p>All " + sit.ids.length + " mastered. " + (missed.length ? missed.length + " missed on the first try." : "No misses on the first try.") + "</p>" +
      '<div class="rewards"><div class="chip"><span class="cl">XP this round</span><b>+' + sit.xp + '</b></div><div class="chip"><span class="cl">Best combo</span><b>🔥 ' + sit.best + "</b></div>" +
      (target ? '<div class="chip"><span class="cl">Stars here</span><b>' + stars3(starsFor(target)) + "</b>" + (sit.starNew ? '<span class="cs">New star! +30 XP</span>' : "") + "</div>" : "") +
      '<div class="chip"><span class="cl">Streak</span><b>🔥 ' + streakNow() + "</b></div></div>" +
      (sit.flawless ? '<p class="fb ok">Flawless: no first-try misses. +15 XP</p>' : "") +
      '<p class="small"><b>' + esc(rk.name) + "</b>: " + (rk.next ? (rk.to - rk.xp) + " XP to " + esc(rk.next) : "top rank") + "</p>" + '<div class="xpbar" aria-hidden="true"><i style="width:' + rk.pct + '%"></i></div>';
    sit.newBadges.forEach(function (b) { h += '<p class="fb ok">' + b.icon + " Badge earned: " + esc(b.name) + "</p>"; });
    h += '<p class="small muted">Daily goal: ' + (studiedToday() >= S.g.goal ? "done ✓" : studiedToday() + " of " + S.g.goal + " answers") + '.</p>' +
      '<p class="small muted">Send this line to Voiture so it can track your levels and weak spots:</p><textarea class="copy" readonly>' + esc(sit.summary) + "</textarea>" +
      '<div class="row"><button class="btn primary" data-act="copysit">Copy</button><button class="btn" data-act="again">' + (sit.quick ? "Another quick 5" : "Do it again") + '</button><button class="btn" data-act="home">Back to the map</button></div></div>';
    if (missed.length) {
      h += "<h2>Your first-try misses</h2>";
      missed.forEach(function (id) {
        var q = BY[id];
        h += '<div class="card">' + signHtml(q) + "<p><b>" + esc(q.q) + "</b></p><p>Answer: " + esc(q.a) + "</p><p>" + esc(q.why[0]) + "</p>";
        if (sit.level === 3) { h += '<p class="small muted">Why the others are wrong:</p><ul class="small">'; q.d.forEach(function (t, i) { h += "<li>" + esc(t) + ": " + esc(q.why[i + 1]) + "</li>"; }); h += "</ul>"; }
        h += '<div class="trick">Trick: ' + esc(q.trick) + '</div><p class="small">' + srcLink(q) + "</p></div>";
      });
    }
    return h;
  }
  function stars3(n) { var o = ""; for (var k = 1; k <= 3; k++) o += k <= n ? "★" : "☆"; return o; }
  function mockView() {
    if (mock.done) return mockResults();
    var it = mock.items[mock.i], q = BY[it.id], n = mock.items.length;
    var answered = mock.items.filter(function (x) { return x.pick >= 0; }).length;
    var h = '<p class="muted small">Mock · ' + (q.sec === "signs" ? "Signs" : "Rules of the road") + " · question " + (mock.i + 1) + " of " + n + "</p>" + progressBar(answered, n, "y");
    h += signHtml(q) + '<p class="q">' + esc(q.q) + "</p>";
    it.opts.forEach(function (o, i) { h += '<button class="opt' + (i === it.pick ? " picked" : "") + '" data-mopt="' + i + '" aria-pressed="' + (i === it.pick) + '"><span class="k">' + "ABCD"[i] + "</span><span>" + esc(o.t) + "</span></button>"; });
    var last = mock.i === n - 1;
    if (last && answered < n) h += '<p class="muted small">' + (n - answered) + " still blank. A blank counts as wrong. Use Back to fill them in.</p>";
    h += '<div class="sticky-foot row"><button class="btn" data-act="mback"' + (mock.i === 0 ? " disabled" : "") + '>Back</button>' +
      (last ? '<button class="btn primary" data-act="mfinish" style="flex:1">Finish and see results</button>' : '<button class="btn primary" data-act="mnext" style="flex:1"' + (it.pick < 0 ? "" : "") + ">Next</button>") + "</div>";
    return h;
  }
  function mockResults() {
    var h = "<h1>" + (mock.pass ? "Pass" : "Not a pass yet") + "</h1><p>" + (mock.pass ? "80% or more in both sections." : "You need 16 of 20 in each section.") + "</p>";
    h += '<div class="grid2"><div class="stat"><span class="muted small">Signs</span><b>' + mock.signs + '/20</b><span class="small">' + (mock.signs >= PASS_EACH ? "Pass" : "Below 16") + '</span></div><div class="stat"><span class="muted small">Rules</span><b>' + mock.rules + '/20</b><span class="small">' + (mock.rules >= PASS_EACH ? "Pass" : "Below 16") + "</span></div></div>";
    h += '<div class="card">' + readinessHtml() + "</div>";
    h += '<div class="card"><h3>Rewards</h3><p><b>+' + mock.xp + " XP</b>. Total " + S.g.xp + " XP, " + esc(rankInfo().name) + ".</p>" + (mock.rankUp ? "<p>New rank: <b>" + esc(mock.rankUp) + "</b></p>" : "") +
      (mock.newBadges && mock.newBadges.length ? mock.newBadges.map(function (b) { return "<p>Badge earned: <b>" + esc(b.name) + "</b></p>"; }).join("") : "") +
      '<p class="muted small">XP for a mock: 2 per right answer, +50 for a pass, +100 for 18 or more in both sections.</p></div>';
    var line = "Mock " + S.mocks.length + " (" + today() + "): signs " + mock.signs + ", rules " + mock.rules + ", " + (mock.pass ? "pass" : "fail") + ", ready streak " + readyRun() + "/" + READY_RUN;
    h += '<textarea class="copy" readonly>' + esc(line) + '</textarea><div class="row"><button class="btn primary" data-act="copymock" data-line="' + esc(line) + '">Copy for Voiture</button><button class="btn" data-act="mock">Retake</button><button class="btn" data-act="home">Home</button></div>';
    var miss = mock.items.filter(function (it) { return !(it.pick >= 0 && it.opts[it.pick].ok); });
    if (miss.length) {
      h += "<h2>Review your misses (" + miss.length + ")</h2><p class=\"muted small\">These go into your Review queue for the next visit.</p>";
      miss.forEach(function (it) {
        var q = BY[it.id], picked = it.pick >= 0 ? it.opts[it.pick] : null;
        h += '<div class="card">' + signHtml(q) + "<p><b>" + esc(q.q) + "</b></p>" +
          (picked ? '<p class="small">You picked: ' + esc(picked.t) + "<br>" + esc(picked.w) + "</p>" : '<p class="small">Left blank.</p>') +
          "<p>Answer: <b>" + esc(q.a) + "</b></p><p>" + esc(q.why[0]) + '</p><div class="trick">Trick: ' + esc(q.trick) + '</div><p class="small">' + srcLink(q) + "</p></div>";
      });
    }
    return h;
  }

  function summaryText() {
    var t = today(), lines = ["G1 Tutor summary, " + t];
    var n = SETS.length;
    lines.push("Rank: " + rankInfo().name + ", " + S.g.xp + " XP. Streak: " + streakNow() + " days (best " + S.g.bestStreak + "). Stars: " + totalStars() + " of " + n * 3 + ". Answers today: " + studiedToday() + " (goal " + S.g.goal + "). Badges: " + badgeCount() + " of " + BADGES.length + ".");
    [1, 2, 3].forEach(function (l) { var d = SETS.filter(function (s) { return topicDone(s.id, l); }).length; lines.push(LEVELS[l].short + " " + LEVELS[l].name + ": " + d + " of " + n + " topics done"); });
    var todays = S.sittings.filter(function (s) { return s.date === t; });
    if (todays.length) { lines.push("Today:"); todays.forEach(function (s) { lines.push("- " + s.summary); }); }
    var mt = S.mocks.filter(function (m) { return m.date === t; });
    mt.forEach(function (m) { lines.push("- Mock: signs " + m.signs + ", rules " + m.rules + ", " + (m.pass ? "pass" : "fail")); });
    lines.push("Mocks total: " + S.mocks.length + ". Ready streak: " + readyRun() + "/" + READY_RUN + ".");
    lines.push("Reviews due: " + dueIds().length + ".");
    var weak = Object.keys(S.q).filter(function (id) { return BY[id] && S.q[id].bad > 0; }).sort(function (a, b) { return (S.q[b].bad - S.q[a].bad) || (S.q[a].ok - S.q[b].ok); }).slice(0, 10);
    if (weak.length) lines.push("Most missed: " + weak.map(function (id) { return code(BY[id]) + " (" + S.q[id].bad + " missed)"; }).join(", "));
    return lines.join("\n");
  }
  function progressView() {
    var h = "<h1>Progress</h1><p>" + esc(goalLine()) + '</p><p class="muted small">Saved on this phone only, since ' + esc(niceDate(S.started)) + ".</p>";
    var n = SETS.length;
    h += heroHtml();
    h += '<div class="grid2">';
    [1, 2, 3].forEach(function (l) { var d = SETS.filter(function (s) { return topicDone(s.id, l); }).length; h += '<div class="stat"><span class="muted small">' + LEVELS[l].short + " " + LEVELS[l].name + "</span><b>" + d + "/" + n + "</b>" + progressBar(d, n) + "</div>"; });
    h += '<div class="stat"><span class="muted small">Reviews due</span><b>' + dueIds().length + "</b></div></div>";
    h += '<div class="card">' + readinessHtml() + "</div>";
    h += "<h2>Badges: " + badgeCount() + " of " + BADGES.length + "</h2>" + badgesHtml(true);
    h += '<div class="card"><h3>Copy summary for Voiture</h3><textarea class="copy" readonly>' + esc(summaryText()) + '</textarea><button class="btn primary block" data-act="copysum">Copy summary for Voiture</button></div>';
    h += "<h2>Topics by level</h2><table><thead><tr><th>Topic</th><th class=\"n\">L1</th><th class=\"n\">L2</th><th class=\"n\">L3</th></tr></thead><tbody>";
    SETS.forEach(function (st) { h += "<tr><td>" + esc(st.name) + "</td>"; [1, 2, 3].forEach(function (l) { h += '<td class="n">' + (topicDone(st.id, l) ? "✓" : "·") + "</td>"; }); h += "</tr>"; });
    h += "</tbody></table>";
    if (S.mocks.length) {
      h += "<h2>Mock history</h2><table><thead><tr><th>Date</th><th class=\"n\">Signs</th><th class=\"n\">Rules</th><th class=\"n\">Result</th></tr></thead><tbody>";
      S.mocks.slice().reverse().forEach(function (m) { h += "<tr><td>" + esc(niceDate(m.date)) + '</td><td class="n">' + m.signs + '/20</td><td class="n">' + m.rules + '/20</td><td class="n">' + (m.pass ? "Pass" : "Fail") + "</td></tr>"; });
      h += "</tbody></table>";
    }
    h += '<h2>Backup</h2><p class="muted small">Progress lives in this app on this phone. To move it or keep a copy, copy the backup and keep it somewhere safe (or send it to Voiture). Paste a backup below to restore it.</p>' +
      '<div class="row"><button class="btn" data-act="backup">Copy backup</button></div><textarea class="copy" id="restoreBox" placeholder="Paste a backup here to restore"></textarea>' +
      '<div class="row"><button class="btn" data-act="restore">Restore backup</button><button class="btn" data-act="reset">Erase all progress</button></div>';
    return h;
  }

  function render() {
    document.querySelectorAll(".tabs button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-nav") === (view === "progress" ? "progress" : "home")); });
    var plain = view === "mock" && !!mock;
    document.body.classList.toggle("plain", plain); document.body.classList.toggle("game", !plain);
    document.body.classList.toggle("inround", !plain && view === "sit" && !!sit && !sit.done);
    var vt = document.getElementById("ver"); if (vt) vt.textContent = VER;
    var sb = document.getElementById("sndBtn"); if (sb) { sb.hidden = plain; sb.textContent = S.g.sfx ? "🔊" : "🔇"; sb.setAttribute("aria-pressed", String(!!S.g.sfx)); sb.setAttribute("aria-label", S.g.sfx ? "Sound on. Tap to mute" : "Sound off. Tap to unmute"); }
    if (!BANK.length) return;
    if (view === "sit" && sit) app.innerHTML = sitView();
    else if (view === "mock" && mock) app.innerHTML = mockView();
    else if (view === "progress") app.innerHTML = progressView();
    else { view = "home"; app.innerHTML = homeView(); }
  }
  function go(v) { view = v; location.hash = "#" + v; render(); window.scrollTo(0, 0); }

  /* ---------- events ---------- */
  document.addEventListener("click", function (e) {
    var el = e.target.closest("button"); if (!el) return;
    var a = el.getAttribute("data-act");
    if (el.hasAttribute("data-nav")) { go(el.getAttribute("data-nav")); return; }
    if (el.id === "homeBtn") { go("home"); return; }
    if (el.hasAttribute("data-level")) { level = +el.getAttribute("data-level"); render(); return; }
    if (el.hasAttribute("data-set")) { playSet(el.getAttribute("data-set"), level); return; }
    if (el.hasAttribute("data-round")) { S.g.quick = el.getAttribute("data-round") === "quick"; save(); render(); return; }
    if (el.hasAttribute("data-goal")) { S.g.goal = +el.getAttribute("data-goal"); save(); render(); return; }
    if (el.id === "sndBtn") { S.g.sfx = !S.g.sfx; save(); render(); if (S.g.sfx) sfx("tap"); return; }
    if (el.hasAttribute("data-opt")) { answerSit(+el.getAttribute("data-opt")); return; }
    if (el.hasAttribute("data-mopt")) { mock.items[mock.i].pick = +el.getAttribute("data-mopt"); render(); return; }
    switch (a) {
      case "review": startSitting(level, dueIds().slice(0, S.g.quick ? 5 : 15), "Review", null); window.scrollTo(0, 0); break;
      case "weak": startSitting(level, weakIds().slice(0, S.g.quick ? 5 : 15), "Weak spots", null); window.scrollTo(0, 0); break;
      case "playnext": var nid = nextSetId(level); if (nid) playSet(nid, level); break;
      case "tsfx": S.g.sfx = !S.g.sfx; save(); render(); if (S.g.sfx) sfx("tap"); break;
      case "tvib": S.g.vib = !S.g.vib; save(); render(); if (S.g.vib) buzz(20); break;
      case "taught": sit.items[sit.cur.id].taught = true; addXP(2, sit); save(); sfx("tap"); sit.cur.phase = "ask"; render(); window.scrollTo(0, 0); flushFx(); break;
      case "next": nextItem(); window.scrollTo(0, 0); break;
      case "others": sit.cur.showOthers = !sit.cur.showOthers; render(); break;
      case "quit": if (sit.done || confirm("Leave this round? Your answers are saved, but this round starts over.")) go("home"); break;
      case "again": if (sit.quick && sit.parent) playSet(sit.parent, sit.level); else startSitting(sit.level, sit.ids, sit.name, sit.setId); window.scrollTo(0, 0); break;
      case "copysit": copyText(sit.summary); break;
      case "home": go("home"); break;
      case "mock": startMock(); window.scrollTo(0, 0); break;
      case "mnext": if (mock.i < mock.items.length - 1) { mock.i++; render(); window.scrollTo(0, 0); } break;
      case "mback": if (mock.i > 0) { mock.i--; render(); window.scrollTo(0, 0); } break;
      case "mfinish": finishMock(); break;
      case "copymock": copyText(el.getAttribute("data-line")); break;
      case "copysum": copyText(summaryText()); break;
      case "backup": copyText(JSON.stringify(S)); break;
      case "restore":
        try { var obj = JSON.parse(document.getElementById("restoreBox").value); if (!obj || obj.v !== 1 || !obj.q) throw 0; S = migrate(obj); save(); toast("Backup restored"); render(); }
        catch (err) { toast("That does not look like a G1 Tutor backup"); }
        break;
      case "reset": if (confirm("Erase all saved progress on this phone? This cannot be undone.")) { S = fresh(); save(); render(); toast("Progress erased"); } break;
    }
  });
  window.addEventListener("hashchange", function () {
    var h = location.hash.replace("#", "");
    if (h === "progress") { view = "progress"; render(); }
    else if (h === "sit" && sit) { view = "sit"; render(); }
    else if (h === "mock" && mock) { view = "mock"; render(); }
    else if (h === "home" || h === "") { view = "home"; render(); }
  });

  /* ---------- boot ---------- */
  Promise.all([fetch("bank.json?v=25").then(function (r) { return r.json(); }), fetch("sets.json?v=25").then(function (r) { return r.json(); })])
    .then(function (res) {
      BANK = res[0]; SETS = res[1];
      BANK.forEach(function (q) { BY[q.id] = q; }); SETS.forEach(function (s) { SETBY[s.id] = s; });
      var h = location.hash.replace("#", ""); view = h === "progress" ? "progress" : "home";
      for (var l = 1; l <= 3; l++) { level = l; if (nextSetId(l)) break; }
      checkBadges(true); FX = []; save();
      render(); window.G1_READY = true;
    })
    .catch(function () { app.innerHTML = '<p class="pad">Could not load the questions. Open the app once with internet so it can save itself for offline use.</p>'; });
  if ("serviceWorker" in navigator) {
    var hadController = !!navigator.serviceWorker.controller, reloading = false;
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (!hadController || reloading) { hadController = true; return; }
      if (view === "home" || view === "progress") { reloading = true; location.reload(); } else toast("Update ready. It loads next time you open the app.");
    });
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(function (reg) { try { reg.update(); } catch (e) {} }).catch(function () {}); });
  }
})();

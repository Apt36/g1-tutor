/* G1 Tutor: vanilla JS, no build step. Progress is saved in localStorage on this device. */
(function () {
  "use strict";
  var KEY = "g1tutor.v1";
  var PER_SECTION = 20, PASS_EACH = 16, READY_SCORE = 18, READY_RUN = 3;
  var LEVELS = {
    1: { short: "L1", name: "Learn", what: "A short teaching card first, then the question. You see the answer and why right away." },
    2: { short: "L2", name: "Practice", what: "Question first. Then the right answer, why it is right, why each wrong answer is wrong, and the trick." },
    3: { short: "L3", name: "Check", what: "Right or wrong only, with a short reason. Full explanations at the end." },
    4: { short: "Mock", name: "Mock", what: "The real format: 20 signs and 20 rules, no help, results only at the end." }
  };
  var BANK = [], BY = {}, SETS = [], SETBY = {}, SMART = [];
  var app = document.getElementById("app");
  var level = 0; /* 0 = auto (the app picks the level per topic) */
  var VER = window.G1_VERSION || "v35";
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
    var d = { xp: 0, days: {}, badges: {}, bestStreak: 0, bestCombo: 0, perfect: 0, goal: 10, goalDone: null, sfx: true, vib: true, quick: true };
    for (var k in d) if (s.g[k] === undefined || s.g[k] === null && k !== "goalDone") s.g[k] = d[k];
    if (s.g.ui27 !== 1) { s.g.quick = true; s.g.ui27 = 1; }
    s.g.recent = s.g.recent || {};
    if (s.g.ui31 !== 1) {
      var had = (s.sittings && s.sittings.length) || (s.mocks && s.mocks.length) || s.g.xp > 0 || (s.topics && Object.keys(s.topics).length) || (s.q && Object.keys(s.q).length);
      if (s.g.intro === undefined) s.g.intro = had ? 1 : 0;
      if (s.g.target === undefined) s.g.target = had ? "2026-12-31" : null;
      /* seed "right in separate rounds" from the old answer history so past progress is not lost */
      Object.keys(s.q || {}).forEach(function (id) { var r = s.q[id]; if (r && r.wr === undefined) { var h = r.hist || [], k = 0; while (k < h.length && h[h.length - 1 - k][2]) k++; r.wr = Math.min(2, k); } });
      s.g.ui31 = 1;
    }
    s.mastered = s.mastered || { 1: {}, 2: {}, 3: {} }; [1, 2, 3].forEach(function (l) { s.mastered[l] = s.mastered[l] || {}; });
    s.topics = s.topics || {}; s.mocks = s.mocks || []; s.sittings = s.sittings || [];
    if (s.g.ui30 !== 1) {
      /* v30: any finished round at a topic now earns that level's star. Credit rounds finished before v30. */
      s.sittings.forEach(function (x) { if (x && x.set && /^T\d+$/.test(x.set) && x.level >= 1 && x.level <= 3) { s.topics[x.set] = s.topics[x.set] || {}; if (!s.topics[x.set][x.level]) s.topics[x.set][x.level] = x.date || today(); } });
      s.g.ui30 = 1;
    }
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
  function weakIds() { return weakList(); }
  /* a question counts as a "round hit" when it was right on the first try in a round; two hits in separate rounds clears a weak spot */
  function roundResult(id, hit) { var r = S.q[id]; if (!r) return; r.wr = hit ? Math.min(2, (r.wr || 0) + 1) : 0; }
  function weakList() {
    var list = BANK.filter(function (q) { var r = S.q[q.id]; return r && r.bad > 0 && (r.wr || 0) < 2; });
    list.sort(function (a, b) { var ra = S.q[a.id], rb = S.q[b.id]; return (rb.bad * 2 - (rb.wr || 0) * 2 + (rb.ok === 0 ? 2 : 0)) - (ra.bad * 2 - (ra.wr || 0) * 2 + (ra.ok === 0 ? 2 : 0)); });
    return list.map(function (q) { return q.id; });
  }
  function answeredCount() { var n = 0; BANK.forEach(function (q) { if (S.q[q.id] && S.q[q.id].n) n++; }); return n; }
  function isStrong(id) { var r = S.q[id], h = r && r.hist; return !!h && h.length >= 2 && h[h.length - 1][2] === 1 && h[h.length - 2][2] === 1; }
  function strength(ids) { var seen = 0, strong = 0; ids.forEach(function (id) { var r = S.q[id]; if (r && r.n) seen++; if (isStrong(id)) strong++; }); var n = ids.length; return { n: n, seen: seen, strong: strong, pct: n ? Math.round(strong / n * 100) : 0, seenPct: n ? Math.round(seen / n * 100) : 0 }; }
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
    if (text) { var m = document.createElement("div"); m.className = "fxmsg s" + size; m.textContent = text; box.appendChild(m);
      setTimeout(function () { if (m.parentNode) m.parentNode.removeChild(m); }, 2300); }
    if (!REDUCED && size >= 3) {
      var cols = ["#4C8DFF", "#2FBF71", "#9B6BFF", "#F2F4F7", "#FF5A5F"], n = size >= 3 ? 36 : 18;
      for (var i = 0; i < n; i++) {
        var p = document.createElement("i"); p.className = "conf"; p.style.left = Math.round(Math.random() * 100) + "%"; p.style.background = cols[i % cols.length];
        p.style.animationDelay = (Math.random() * 0.35).toFixed(2) + "s"; p.style.setProperty("--dx", Math.round(Math.random() * 120 - 60) + "px"); box.appendChild(p);
        (function (el) { setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 2600); })(p);
      }
    }
  }
  function showAnswer() { if (document.querySelector(".fbsheet")) { window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    var fbk = document.getElementById("fbk"); if (!fbk) return;
    var rb = document.querySelector(".rbar"), nb = document.querySelector(".nextbar");
    var minTop = (rb ? rb.getBoundingClientRect().bottom : 0) + 6, maxBottom = window.innerHeight - (nb ? nb.getBoundingClientRect().height : 0) - 6;
    var picks = [document.querySelector(".opt.right"), document.querySelector(".opt.wrong")].filter(Boolean);
    var high = picks.reduce(function (a, e) { return Math.min(a, e.getBoundingClientRect().top); }, 1e9);
    /* show the whole feedback if it fits, but never scroll the picked and right options off the top */
    var by = Math.min(fbk.getBoundingClientRect().bottom - maxBottom, high - minTop);
    if (by > 0) window.scrollBy({ top: by, behavior: "auto" });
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
  function optionsFor(q, prevOrder) {
    var o = [{ t: q.a, w: q.why[0], ok: true }];
    q.d.forEach(function (t, i) { o.push({ t: t, w: q.why[i + 1], ok: false }); });
    var res = shuffle(o);
    if (prevOrder && res.length > 1) {
      var tries = 0;
      while (tries < 5 && res.map(function (x) { return x.t; }).join("|") === prevOrder) { res = shuffle(o); tries++; }
    }
    return res;
  }
  /* display-time short form: first sentence, trimmed at a clause break when it is still long. The bank text is never changed; the full text sits behind "More". */
  function wc(t) { return t.split(/\s+/).filter(Boolean).length; }
  /* text of `full` that is not already visible in `shown` (sentence-aware). Also drops a later sentence that repeats an earlier one. */
  function normTxt(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim(); }
  function overlapRatio(a, b) { var A = a.split(" ").filter(Boolean), Bs = {}; b.split(" ").filter(Boolean).forEach(function (w) { Bs[w] = 1; }); if (!A.length) return 0; var n = 0; A.forEach(function (w) { if (Bs[w]) n++; }); return n / A.length; }
  /* the part of `full` that is not already visible in `shown`. A sentence is dropped when it repeats what is shown or an earlier sentence. */
  function whyRest(full, shown) {
    var shownN = normTxt(shown), fullN = normTxt(full);
    if (shownN && (shownN === fullN || shownN.indexOf(fullN) >= 0)) return "";
    var seen = shownN ? [shownN] : [], out = [];
    splitSentences(full).forEach(function (p) {
      var np = normTxt(p); if (!np) return;
      var isDup = seen.some(function (s) {
        if (s === np) return true;
        if ((" " + s + " ").indexOf(" " + np + " ") >= 0 && np.split(" ").length >= 3) return true;
        return np.split(" ").length >= 4 && overlapRatio(np, s) >= 0.85 && overlapRatio(s, np) >= 0.6;
      });
      if (!isDup) out.push(p);
      seen.push(np);
    });
    return out.join(" ");
  }
  /* why[0] minus sentences that just repeat the answer text */
  function whyNoAnswer(q) { return whyRest(q.why[0], q.a); }
  /* split into sentences. A sentence ends at . ! ? followed by a space and a capital letter, digit or quote, or at the end.
     So "a.m.", "p.m." and decimals do not split it. */
  function splitSentences(s) {
    s = String(s || "").trim();
    var out = [], re = /[.!?]+(?=\s+["“(]?[A-Z0-9])/g, last = 0, m;
    while ((m = re.exec(s))) { out.push(s.slice(last, m.index + m[0].length).trim()); last = m.index + m[0].length; }
    if (s.slice(last).trim()) out.push(s.slice(last).trim());
    return out.length ? out : [s];
  }
  /* v34: the test wording line must be a full sentence. Stems that end in ":" get the answer added. */
  function testWording(q) {
    var stem = String(q.q || "").trim(), a = String(q.a || "").trim();
    if (!/:$/.test(stem)) return stem;
    stem = stem.replace(/\s*:\s*$/, "");
    if (/^[A-Z][a-z]/.test(a) && !/^I\b/.test(a) && !/^(No|Yes)\b/.test(a)) a = a.charAt(0).toLowerCase() + a.slice(1);
    a = a.replace(/[.]+$/, "");
    return stem + " " + a + ".";
  }
  /* v38: return genuine per-option wrong-pick explanation only; never emit a redundant "No. The right answer is..." fallback. */
  function plainWhy(q, w) {
    w = String(w == null ? "" : w).trim();
    if (!w) return "";
    if (/^No\.\s+The right answer is\b/i.test(w)) return "";
    var main = String((q && q.why && q.why[0]) || "").trim(), core = main.replace(/[.!?]+$/, "").toLowerCase();
    var wCore = w.replace(/^No[.,!\s]+/i, "").replace(/[.!?]+$/, "").toLowerCase();
    if (core.length >= 12 && w.toLowerCase().indexOf(core) >= 0) return "";
    if (wCore.length >= 12 && core.indexOf(wCore) >= 0) return "";
    return w;
  }
  /* v35/v38: after a wrong pick, show why the pick is wrong (when distinct), the bold right answer, and the plain-English ELI5 why. */
  function answerSentence(a) {
    a = String(a || "").trim().replace(/[.!?]+$/, "");
    if (/^(The|A|An)\b/.test(a)) return "The right answer is \u201c" + a + "\u201d.";
    return "The right answer is " + a + ".";
  }
  function fbIcon(ok) {
    if (ok) return '<span class="fb-ic" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" fill="#2FBF71"/><path d="M7.5 12.5L10.5 15.5L16.5 9" stroke="#04160C" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
    return '<span class="fb-ic" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" fill="#FF5A5F"/><path d="M8.5 8.5L15.5 15.5M15.5 8.5L8.5 15.5" stroke="#1A0405" stroke-width="2.4" stroke-linecap="round"/></svg></span>';
  }
  function eli5Line(q) {
    var w = String((q && q.why && q.why[0]) || "").trim();
    if (!w) w = String((q && q.trick) || "").trim();
    if (w && !/[.!?]$/.test(w)) w += ".";
    return w;
  }
  function missLines(q, picked) {
    var ans = answerSentence(q.a);
    var l1 = String(plainWhy(q, picked && picked.w) || "").trim();
    if (l1 && !/[.!?]$/.test(l1)) l1 += ".";
    var l3 = eli5Line(q);
    if (l1 && (normTxt(l1) === normTxt(ans) || normTxt(l1) === normTxt(l3))) l1 = "";
    if (l3 && normTxt(l3) === normTxt(ans)) l3 = String(q.trick || "").trim();
    if (l3 && !/[.!?]$/.test(l3)) l3 += ".";
    return (l1 ? '<p class="fb-body">' + esc(l1) + '</p>' : '') + '<p class="fb-body"><strong>' + esc(ans) + "</strong></p>" + (l3 ? '<p class="fb-why">' + esc(l3) + "</p>" : "");
  }
  function roadMissLines(q, pickedText) {
    var w = q.why || [], di = (q.d || []).indexOf(pickedText);
    var ans = answerSentence(q.a);
    var l1 = di >= 0 && w[di + 1] ? String(w[di + 1]).trim() : "";
    l1 = plainWhy(q, l1);
    if (l1 && !/[.!?]$/.test(l1)) l1 += ".";
    var l3 = String(w[0] || "").trim();
    if (l3 && !/[.!?]$/.test(l3)) l3 += ".";
    if (l1 && (normTxt(l1) === normTxt(ans) || normTxt(l1) === normTxt(l3))) l1 = "";
    return (l1 ? '<p class="fb-body">' + esc(l1) + '</p>' : '') + '<p class="fb-body"><strong>' + esc(ans) + "</strong></p>" + (l3 ? '<p class="fb-why">' + esc(l3) + "</p>" : "");
  }
  function shortLine(str, max) {
    max = max || 12; var s = String(str == null ? "" : str).trim();
    if (wc(s) <= max) return s;
    var parts = splitSentences(s), out = parts[0].trim();
    for (var i = 1; i < parts.length; i++) { var nx = out + " " + parts[i].trim(); if (wc(out) < 3 || wc(nx) <= max) out = nx; else break; }
    return out;
  }
  function signHtml(q, nocap) {
    if (!q.img) return "";
    return '<div class="sign"><img src="' + esc((window.G1_IMG || {})[q.img] || "") + '" alt="' + esc(q.desc || "Road sign") + '"></div>' + (nocap ? "" : '<p class="muted small cap">' + esc(q.desc || "") + "</p>");
  }
  /* v28 pictures: overlay data in extra.js, keyed by question id (bank.json unchanged) */
  function xq(q) { return (window.G1_X || {})[q.id] || q.x || {}; }
  var SIGN_VARS = [
    "You see this sign ahead on your drive. What does it tell you?",
    "What rule or warning does this Ontario road sign show?"
  ];
  function qVariantInfo(q, lvl, attempt, isReview) {
    var x = xq(q), vars = (window.G1_VAR || {})[q.id];
    var rep = (lvl >= 2) || !!isReview || (attempt > 0);
    if (!rep) return { text: lvl && lvl < 3 && x.sq ? x.sq : q.q, isVar: false };
    /* Sign repeat phrasing on Pass 2/3/Review */
    if (q.img && q.q === "What does this sign mean?") {
      var si = ((lvl === 3 ? 1 : 0) + (attempt || 0)) % SIGN_VARS.length;
      return { text: SIGN_VARS[si], isVar: true };
    }
    /* Curated MTO-accurate rephrased variants */
    if (vars && vars.length) {
      var vi = ((lvl === 3 ? 1 : 0) + (attempt || 0)) % vars.length;
      return { text: vars[vi], isVar: true };
    }
    /* Alternate between Ottawa scenario (sq) and official/handbook wording (q) on repeats */
    if (x.sq && x.sq !== q.q) {
      var useSq = (lvl === 2 && !(attempt % 2)) ? false : (lvl === 3 ? false : true);
      return { text: useSq ? x.sq : q.q, isVar: useSq };
    }
    return { text: q.q, isVar: false };
  }
  function qText(q, lvl) {
    var it = sit && sit.items && sit.items[q.id];
    var isRev = !!(sit && (sit.weak || sit.name === "Review"));
    return qVariantInfo(q, lvl, it ? it.attempts : 0, isRev).text;
  }
  function picSrc(spec, x, rev) {
    if (!spec) return "";
    if (spec.indexOf("f:") === 0) return '<img src="' + esc((window.G1_FIG || {})[spec.slice(2)] || "") + '" alt="Diagram from the MTO Driver\'s Handbook">';
    if (spec.indexOf("img:") === 0) return '<img src="' + esc((window.G1_IMG || {})[spec.slice(4)] || "") + '" alt="Road sign">';
    if (spec.indexOf("sh:") === 0) { var a = spec.slice(3).split(","); return window.G1_SCENE ? G1_SCENE.shape(a[0], a[1], a[2], a[3]) : ""; }
    return window.G1_SCENE ? G1_SCENE.render(spec, x.n, rev) : "";
  }
  function hasPic(q) { var x = xq(q); return !!(x.p || x.pi); }
  function picHtml(q, rev, cls) {
    var x = xq(q);
    if (x.pi) return '<div class="sign"><img src="' + esc((window.G1_IMG || {})[x.pi] || "") + '" alt="Road sign example"></div>';
    if (!x.p) return "";
    var spec = rev && x.fp ? x.fp : x.p;
    var rendered = picSrc(spec, x, rev);
    var moveBar = rev && !cls && rendered.indexOf('data-has-move="1"') >= 0
      ? '<div class="movebar"><span class="mlab">Watch the right move:</span><button type="button" class="replay" data-replay="1" aria-label="Replay">&#8635; Replay</button></div>'
      : "";
    return '<div class="pic' + (cls ? " " + cls : "") + (spec.indexOf("f:") === 0 ? " fig" : "") + (moveBar ? " anim" : "") + '" data-pic="' + esc(q.id) + '">' + rendered + moveBar + "</div>";
  }
  function photoHtml(q) {
    var x = xq(q), ph = x.ph && (window.G1_PHOTO || {})[x.ph]; if (!ph) return "";
    return '<figure class="photo"><img src="' + esc(ph.src) + '" alt="Street photo of this sign"><figcaption>In the wild</figcaption></figure>';
  }
  /* v29: short looping animation for the questions where motion is the point. Learn and Practice only. */
  /* v35: animated scenes. Before the answer (phase "pre") the scene plays the situation (lights, other
     vehicles, pedestrians) with your car waiting, so the right move is not shown. After the answer
     (phase "post") it plays your correct move under the label "Watch the right move:". Both have a replay tap. */
  function animPic(q, pre) {
    var A = window.G1_ANIM; if (!A || !A.has(q.id)) return "";
    var phase = pre ? "pre" : "post";
    var bar = pre ? "" : '<div class="movebar"><span class="mlab">Watch the right move:</span><button type="button" class="replay" data-replay="1" aria-label="Replay">&#8635; Replay</button></div>';
    var d = '<div class="pic anim" data-anim="' + esc(q.id) + '" data-phase="' + phase + '">' + A.svg(q.id, { phase: phase }) + bar + "</div>";
    return q.img ? '<div class="duo">' + signHtml(q, true) + d + "</div>" + '<p class="muted small cap">' + esc(q.desc || "") + "</p>" : d;
  }
  function creditHtml(q) {
    var x = xq(q), o = "", ph = x.ph && (window.G1_PHOTO || {})[x.ph];
    if (ph) o += '<p class="small">Photo: ' + esc(ph.by) + ", " + esc(ph.lic) + ', <a href="' + esc(ph.url) + '" target="_blank" rel="noopener">Wikimedia Commons</a></p>';
    if (x.p && (x.p.indexOf("f:") === 0 || (x.fp || "").indexOf("f:") === 0)) o += '<p class="small">Diagram: Official MTO Driver\'s Handbook, Ontario</p>';
    if (x.ex || x.sq) o += '<p class="small">Street scenes are written for this app, not taken from the handbook. Rules are the same across Ontario.</p>';
    return o;
  }
  function srcLink(q, label) { return '<a href="' + esc(q.src) + '" target="_blank" rel="noopener">' + esc(label || (q.hs ? "Handbook: " + q.hs : "Handbook section")) + "</a>"; }

  /* ---------- sittings (Levels 1 to 3) ---------- */
  function startSitting(lvl, ids, name, setId, extra) {
    if (!ids.length) { toast("Nothing in this set right now"); return; }
    var order = lvl === 1 ? ids.slice() : shuffle(ids);
    extra = extra || {};
    sit = { level: lvl, name: name, setId: setId || null, ids: ids.slice(), queue: order, items: {}, cur: null, done: false, steps: 0, combo: 0, best: 0, xp: 0, quick: !!extra.quick, weak: !!extra.weak, parent: extra.parent || null, newBadges: [], starNew: false };
    ids.forEach(function (id) { sit.items[id] = { status: "new", streak: 0, attempts: 0, missedFirst: false, taught: false }; });
    view = "sit"; location.hash = "#sit"; nextItem();
  }
  var MAX_MISSES = 3; /* after 3 misses on one item the round moves on and the item waits in Review */
  function masteredCount() { var n = 0; for (var k in sit.items) if (sit.items[k].status === "mastered") n++; return n; }
  function nextItem() {
    if (!sit.queue.length) { finishSitting(); return; }
    var id = sit.queue.shift(); var it = sit.items[id];
    var ph = (!it.taught && (sit.level === 1 || (sit.level <= 3 && !(S.q[id] && S.q[id].n)))) ? "teach" : "ask";
    /* v32: one short ladder card (stopping / standing / parking) before the first of those sign questions in a round */
    if (SSP_IDS[id] && !sit.ladderDone) { sit.ladderDone = true; sit.ladderNext = ph; ph = "ladder"; }
    var opts = optionsFor(BY[id], it.lastOrder); it.lastOrder = opts.map(function (x) { return x.t; }).join("|"); sit.cur = { id: id, opts: opts, pick: -1, phase: ph };
    sit.cur.teachAfter = ph === "ladder" && sit.ladderNext === "teach";
    if (ph === "teach") { var ak = autoGlossKey(BY[id]); if (ak) sit.cur.gloss = ak; }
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
    if (!ok) it.wrong = (it.wrong || 0) + 1;
    if (it.status !== "mastered" && it.wrong >= MAX_MISSES) { var qi = sit.queue.indexOf(id); if (qi >= 0) sit.queue.splice(qi, 1); it.status = "later"; }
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
    if (it.status === "later") notes.push("Saved to Review for later");
    c.gain = gain; c.notes = notes;
    if (gain) addXP(gain, sit);
    noteStudy(1);
    checkBadges(false).forEach(function (b) { sit.newBadges.push(b); });
    save(); render();
    if (snd) sfx(snd); if (vib) buzz(vib);
    showAnswer();
    flushFx();
  }
  function finishSitting() {
    sit.done = true;
    var missed = sit.ids.filter(function (id) { return sit.items[id].missedFirst; });
    var flawless = missed.length === 0, lvl = sit.level;
    var target = sit.setId || sit.parent;
    if (sit.setId) { S.topics[sit.setId] = S.topics[sit.setId] || {}; if (!S.topics[sit.setId][lvl]) sit.starNew = true; S.topics[sit.setId][lvl] = today(); }
    else if (sit.parent) { S.topics[sit.parent] = S.topics[sit.parent] || {}; if (!S.topics[sit.parent][lvl]) sit.starNew = true; S.topics[sit.parent][lvl] = today(); }
    if (target) S.g.recent[target] = sit.ids.slice();
    sit.ids.forEach(function (id) { roundResult(id, !sit.items[id].missedFirst); });
    sit.weakLeft = weakList().length;
    var bonus = 10 + (flawless ? 15 : 0) + (sit.starNew ? 30 : 0);
    sit.bonus = bonus; sit.flawless = flawless;
    addXP(bonus, sit);
    if (flawless && sit.setId) S.g.perfect++;
    checkBadges(false).forEach(function (b) { sit.newBadges.push(b); });
    FX.push({ t: "", s: 3, snd: "done", vib: [30, 50, 30, 50, 100] });
    var rk = rankInfo();
    sit.summary = LEVELS[lvl].short + " " + sit.name + ": " + sit.ids.length + " mastered, missed first try: " + (missed.length ? missed.map(function (id) { return code(BY[id]); }).join(", ") : "none") +
      " | +" + sit.xp + " XP, total " + S.g.xp + " (" + rk.name + ")" +
      " | stars " + (target ? starsFor(target) + " of 3 here, " : "") + totalStars() + " of " + SETS.length * 3 + " overall" +
      " | streak " + streakNow() + (streakNow() === 1 ? " day" : " days") + " | best combo " + sit.best;
    S.sittings.push({ date: today(), level: lvl, set: sit.setId || sit.parent, name: sit.name, n: sit.ids.length, missed: missed, summary: sit.summary });
    if (S.sittings.length > 300) S.sittings = S.sittings.slice(-300);
    save(); render(); window.scrollTo(0, 0);
    var old = document.querySelectorAll("#fx .fxmsg"); for (var oi = 0; oi < old.length; oi++) old[oi].parentNode.removeChild(old[oi]);
    flushFx();
  }
  /* ---------- mock (Level 4) ---------- */
  /* mock draw: spread across topic groups (every group at least once, in proportion to its size) so no area dominates */
  function drawSection(sec) {
    var pool = BANK.filter(function (q) { return q.sec === sec; }), groups = {}, keys, alloc = {}, rem = {}, used = 0, out = [], seen = {}, i;
    pool.forEach(function (q) { (groups[q.group] = groups[q.group] || []).push(q); });
    keys = Object.keys(groups);
    keys.forEach(function (k) { var x = PER_SECTION * groups[k].length / pool.length; alloc[k] = Math.max(1, Math.floor(x)); rem[k] = x - alloc[k] + Math.random() * 0.5; used += alloc[k]; });
    keys.sort(function (a, b) { return rem[b] - rem[a]; });
    for (i = 0; used < PER_SECTION; i++, used++) alloc[keys[i % keys.length]]++;
    while (used > PER_SECTION) { var big = keys.slice().sort(function (a, b) { return alloc[b] - alloc[a]; })[0]; alloc[big]--; used--; }
    function take(q) { if (q.img) { if (seen[q.img]) return false; seen[q.img] = 1; } out.push(q.id); return true; }
    var left = [];
    keys.forEach(function (k) { var g = shuffle(groups[k]), got = 0; g.forEach(function (q) { if (got < alloc[k] && take(q)) got++; else left.push(q); }); });
    shuffle(left).forEach(function (q) { if (out.length < PER_SECTION) take(q); });
    return shuffle(out);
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
      record(it.id, 4, ok, true); roundResult(it.id, ok);
    });
    mock.done = true; mock.signs = signs; mock.rules = rules; mock.pass = signs >= PASS_EACH && rules >= PASS_EACH;
    mock.hadRun = readyRun();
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
  var INTRO = [
    { ic: "📝", h: "The G1 test", l: ["Multiple choice", "Signs and rules of the road", "Not timed. Marked on the spot", "Pass mark: 80%"], src: ["drivetest.ca/tests/knowledge-tests", "https://drivetest.ca/tests/knowledge-tests/"] },
    { ic: "🪪", h: "Bring and pay", l: ["2 pieces of ID", "Money for fees. Cash, debit or credit", "Glasses if you drive with them", "G1 package $159.75. Retest $16"], src: ["Ontario handbook, drivetest.ca/tests/fees", "https://www.ontario.ca/document/official-mto-drivers-handbook/getting-your-drivers-licence"], note: "Fees checked Dec 2026. Confirm before you go." },
    { ic: "🛣️", h: "How this works", l: ["Follow the path. Finish a level to open the next", "Take mocks: 20 signs + 20 rules", "3 mocks at 18+ in both: Ready to book"], flow: true },
    { ic: "✅", h: "Good to know", l: ["Practice questions are written for this app from the official handbook", "8 are official samples", "Your progress stays on this phone"], src: ["Official MTO Driver's Handbook", "https://www.ontario.ca/document/official-mto-drivers-handbook"] }
  ];
  function introView() {
    var h = '<div class="intro"><div class="irow"><span class="muted small">Welcome</span><button type="button" class="linkbtn" data-act="introskip">Skip</button></div><div class="slides" id="slides" tabindex="0" aria-label="Intro cards, swipe">';
    INTRO.forEach(function (c, i) {
      h += '<section class="slide" aria-label="Card ' + (i + 1) + " of " + INTRO.length + '"><div class="ic" aria-hidden="true">' + c.ic + "</div><h1>" + esc(c.h) + "</h1><ul>" + c.l.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" +
        (c.note ? '<p class="small muted">' + esc(c.note) + "</p>" : "") + (c.src ? '<p class="small"><a href="' + esc(c.src[1]) + '" target="_blank" rel="noopener">Source: ' + esc(c.src[0]) + "</a></p>" : "") + "</section>";
    });
    h += '</div><div class="idots" aria-hidden="true">' + INTRO.map(function (c, i) { return '<i class="' + (i === 0 ? "on" : "") + '"></i>'; }).join("") + '</div><button type="button" class="btn primary block big" data-act="intronext" id="introBtn">Next</button></div>';
    return h;
  }
  function wireIntro() {
    var sl = document.getElementById("slides"); if (!sl) return;
    sl.addEventListener("scroll", function () {
      var ix = Math.round(sl.scrollLeft / sl.clientWidth), ds = document.querySelectorAll(".idots i"), b = document.getElementById("introBtn");
      for (var k = 0; k < ds.length; k++) ds[k].className = k === ix ? "on" : "";
      if (b) b.textContent = ix >= INTRO.length - 1 ? "Let's go" : "Next";
    });
  }
  function goalLine() { if (!S.g.target) return ""; var left = daysBetween(today(), S.g.target); return left >= 0 ? "Goal: done by " + niceDate(S.g.target) + ". " + left + (left === 1 ? " day" : " days") + " left." : "Goal date has passed. Keep going until the Ready to book meter is green."; }
  /* Ready to book meter: green only after READY_RUN mocks in a row with READY_SCORE or more out of 20 in BOTH sections. The real pass is 16. */
  function meterHtml(cls) {
    var run = Math.min(readyRun(), READY_RUN), ready = run >= READY_RUN, need = READY_RUN - run, d = "", k;
    for (k = 0; k < READY_RUN; k++) d += '<i class="dot' + (k < run ? " on" : "") + '"></i>';
    var label = ready ? "Ready to book" : need + " more mock" + (need === 1 ? "" : "s") + " at " + READY_SCORE + "+";
    return '<div class="rdy' + (ready ? " green" : "") + (cls ? " " + cls : "") + '" role="img" aria-label="' + (ready ? "Ready to book. " + READY_RUN + " mocks in a row with " + READY_SCORE + " or more out of 20 in both sections." : need + " more mocks in a row with " + READY_SCORE + " or more out of 20 in both sections needed. Pass mark is 16.") + '"><span class="dots">' + d + '</span><span class="rl">' + label + "</span></div>";
  }
  function histDots() {
    if (!S.mocks.length) return "";
    var h = '<div class="hist" aria-label="Last mocks, lowest section score">';
    S.mocks.slice(-6).forEach(function (m) { var lo = Math.min(m.signs, m.rules), c = lo >= READY_SCORE ? "g" : lo >= PASS_EACH ? "p" : "f"; h += '<span class="hd ' + c + '" aria-label="Mock: signs ' + m.signs + ", rules " + m.rules + '">' + lo + "</span>"; });
    return h + "</div>";
  }
  function readinessHtml() {
    return meterHtml("big") + histDots() + '<p class="muted small">Green after ' + READY_RUN + " mocks in a row with " + READY_SCORE + " or more out of 20 in both signs and rules. The pass mark is 80%, so 18 gives you a safety margin. This is a study guide, not an official rule.</p>";
  }
  function strBars() {
    var sg = strength(BANK.filter(function (q) { return q.sec === "signs"; }).map(function (q) { return q.id; })), ru = strength(BANK.filter(function (q) { return q.sec === "rules"; }).map(function (q) { return q.id; }));
    function row(n, x) { return '<div class="srow2"><span class="sl">' + n + '</span><div class="sbar" role="img" aria-label="' + n + ": " + x.strong + " of " + x.n + ' questions strong, ' + x.seen + ' seen"><i class="se" style="width:' + x.seenPct + '%"></i><i class="st" style="width:' + x.pct + '%"></i></div><b>' + x.pct + "%</b></div>"; }
    return '<div class="strs">' + row("Signs", sg) + row("Rules", ru) + "</div>";
  }
  function weakChip() {
    var n = weakList().length;
    if (n) return '<button type="button" class="wchip" data-act="weak" aria-label="Weak spots: ' + n + ' questions to fix">🎯 Weak spots <b>' + n + "</b></button>";
    return answeredCount() >= 10 ? '<span class="wchip off">✓ No weak spots</span>' : "";
  }
  /* v42: cohesive Home stats. Each bar = coverage only (seen / total). Right of bar = seen/total. Accuracy = share of seen questions NOT in Weak spots (same rule as weakList). Pure counts, no question text. */
  function secIds(sec) { return BANK.filter(function (q) { return q.sec === sec; }).map(function (q) { return q.id; }); }
  function isWeakRec(r) { return !!r && r.bad > 0 && (r.wr || 0) < 2; }
  function sectionStats(ids) {
    var x = strength(ids), weak = 0;
    ids.forEach(function (id) { var r = S.q[id]; if (r && r.n > 0 && isWeakRec(r)) weak++; });
    x.unseen = x.n - x.seen; x.weak = weak; x.solid = x.seen - weak;
    x.accPct = x.seen ? Math.round(x.solid / x.seen * 100) : null;
    return x;
  }
  function homeStrRows() {
    function row(n, x) {
      var done = x.unseen === 0 && x.n > 0;
      var frac = x.seen + "/" + x.n;
      var meta;
      if (x.seen === 0) meta = "0 seen · " + x.n + " unseen";
      else if (!done) meta = x.unseen + " unseen · " + x.accPct + "% accuracy";
      else meta = '<span class="as">All seen</span> · ' + x.accPct + "% accuracy";
      var lab = n + ": " + x.seen + " of " + x.n + " seen" + (x.seen ? ", " + x.unseen + " unseen, " + x.accPct + "% accuracy" : ", " + x.n + " unseen") + ".";
      return '<div class="ssec" role="img" aria-label="' + esc(lab) + '"><div class="srow3"><span class="sl">' + n + '</span><div class="sbar"><i class="cov' + (done ? " done" : "") + '" style="width:' + x.seenPct + '%"></i></div><b class="frac' + (done ? " done" : "") + '">' + frac + '</b></div><div class="smeta">' + meta + "</div></div>";
    }
    var sg = sectionStats(secIds("signs")), ru = sectionStats(secIds("rules"));
    var seen = sg.seen + ru.seen, n = sg.n + ru.n, un = n - seen, bankPct = n ? Math.round(seen / n * 100) : 0;
    var bank = seen === 0 ? "0 / " + n + " seen · " + n + " unseen · 0% of bank studied" : un === 0 ? "All " + n + " questions seen · 100% of bank studied" : seen + " / " + n + " seen · " + un + " unseen · " + bankPct + "% of bank studied";
    return '<div class="strs hstrs">' + row("Signs", sg) + row("Rules", ru) + '</div><div class="sbank' + (un === 0 && n ? " all" : "") + '">' + bank + "</div>";
  }
  function homeStrip() { return '<div class="hstrip"><div class="hrow">' + meterHtml() + weakChip() + "</div>" + homeStrRows() + "</div>"; }
  function strengthNote() {
    var a = strength(BANK.map(function (q) { return q.id; }));
    if (!a.seen) return "Start at node 1. Bars fill as you get questions right twice in a row.";
    if (a.pct < 30) return "Building. The bars show questions you got right twice in a row.";
    if (a.pct < 70) return "Getting solid. Keep going, and use Weak spots for the rest.";
    if (readyRun() >= READY_RUN) return "Strong, and your mocks agree.";
    return "Strong. Now prove it with mocks.";
  }
  function startWeak() {
    var ids = weakList().slice(0, 8);
    if (!ids.length) { toast("No weak spots"); return; }
    startSitting(2, ids, "Weak spots", null, { weak: true }); window.scrollTo(0, 0);
  }
  function setTags(id) { var h = ""; [1, 2, 3].forEach(function (l) { h += '<span class="tag' + (topicDone(id, l) ? " done" : "") + '">' + LEVELS[l].short + (topicDone(id, l) ? " done" : "") + "</span>"; }); return h; }

  /* ---------- game views ---------- */
  function heroHtml() {
    var r = rankInfo(), st = streakNow(), done = studiedToday(), goal = S.g.goal, met = done >= goal;
    return '<section class="status" aria-label="Your rank"><div class="srow"><b>Rank ' + (r.i + 1) + ": " + esc(r.name) + "</b><span>" + r.xp + " XP</span></div>" +
      '<div class="bar" role="progressbar" aria-label="Progress to next rank" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + r.pct + '"><i style="width:' + r.pct + '%"></i></div>' +
      '<p class="small muted">' + (r.next ? (r.to - r.xp) + " XP to " + esc(r.next) : "Top rank. Keep it sharp with mocks.") + "</p>" +
      '<div class="srow small"><span>Streak: ' + st + (st === 1 ? " day" : " days") + " (best " + S.g.bestStreak + ")</span><span>Daily goal: " + (met ? "done ✓" : Math.min(done, goal) + " of " + goal) + "</span></div>" +
      '<p class="small muted">' + (st === 0 ? "Study today to start a streak." : done === 0 ? "Study today to keep your " + st + " day streak." : "Streak is safe for today.") + "</p></section>";
  }
  function badgesHtml(full) {
    var h = '<div class="badges">';
    BADGES.forEach(function (b) {
      var got = S.g.badges[b.id];
      h += '<div class="badge' + (got ? " got" : "") + '"><span class="bi" aria-hidden="true">' + (got ? b.icon : "?") + '</span><span class="bt"><b>' + esc(b.name) + "</b>" + (full || !got ? '<span class="muted small">' + esc(b.how) + "</span>" : "") + (got && full ? '<span class="small ok-t">Earned ' + esc(niceDate(got)) + "</span>" : "") + "</span></div>";
    });
    return h + "</div>";
  }
  /* Start node: first topic still missing a star in the current pass (pass 1 = Learn on every topic, then Practice, then Check). */
  function nextTopicId() { for (var p = 1; p <= 3; p++) for (var i = 0; i < SETS.length; i++) if (starsFor(SETS[i].id) < p) return SETS[i].id; return null; }
  function firstEmpty() { for (var i = 0; i < SETS.length; i++) if (starsFor(SETS[i].id) === 0) return i; return -1; }
  function isLocked(id) { var f = firstEmpty(), k = SETS.indexOf(SETBY[id]); return f >= 0 && k > f; }
  function roundSize(st) { return Math.max(5, Math.ceil(st.qids.length / 3)); }
  function autoLevel(id) { return !topicDone(id, 1) ? 1 : !topicDone(id, 2) ? 2 : 3; }
  /* round picker: up to 2 due misses, then never-seen, then not mastered at this level, then not in the last round, then the rest */
  function pickQuick(st, lvl) {
    var n = roundSize(st), t = today(), recent = S.g.recent[st.id] || [], used = {}, out = [];
    function take(list, max) { shuffle(list).forEach(function (id) { if (out.length < n && (max === undefined || max-- > 0) && !used[id]) { used[id] = 1; out.push(id); } }); }
    var q = st.qids;
    take(q.filter(function (id) { var r = S.q[id]; return r && r.due && r.due <= t; }), 2);
    take(q.filter(function (id) { return !S.q[id] || !S.q[id].n; }));
    take(q.filter(function (id) { return !S.mastered[lvl][id] && recent.indexOf(id) < 0; }));
    take(q.filter(function (id) { return recent.indexOf(id) < 0; }));
    take(q);
    return shuffle(out);
  }
  function playSet(setId, lvl) {
    var st = SETBY[setId]; if (!st) return;
    if (isLocked(setId)) { var f = SETS[firstEmpty()]; toast("Locked. Finish " + (firstEmpty() + 1) + ". " + shortName(f.name) + " first."); sfx("tap"); return; }
    lvl = lvl || autoLevel(setId);
    if (S.g.quick) startSitting(lvl, pickQuick(st, lvl), st.name, null, { quick: true, parent: st.id });
    else startSitting(lvl, st.qids, st.name, st.id);
    window.scrollTo(0, 0);
  }
  function autoStart() {
    var id = nextTopicId();
    if (id) { playSet(id, 0); return; }
    var ids = weakList().slice(0, 5); if (ids.length < 5) ids = ids.concat(shuffle(BANK.map(function (q) { return q.id; })).filter(function (x) { return ids.indexOf(x) < 0; })).slice(0, 5);
    startSitting(3, ids, "Mixed", null); window.scrollTo(0, 0);
  }
  function shortName(n) { return String(n).replace(/\s(\d+) of \d+$/, " $1"); }
  /* home: a winding path of round nodes, one per topic */
  var PX = 128;
  function pathHtml() {
    var cur = nextTopicId(), n = SETS.length, rows = n + 2, pts = [], h = "", i;
    var x = function (k) { return 50 + 24 * Math.sin(k * 0.95); };
    for (i = 0; i < rows; i++) pts.push({ x: x(i), y: i * PX + 56 });
    var d = "M" + pts[0].x.toFixed(1) + " " + pts[0].y; for (i = 1; i < rows; i++) { var a = pts[i - 1], b = pts[i], my = (a.y + b.y) / 2; d += " C" + a.x.toFixed(1) + " " + my + " " + b.x.toFixed(1) + " " + my + " " + b.x.toFixed(1) + " " + b.y; }
    h += '<div class="path" style="height:' + (rows * PX + 40) + 'px"><svg class="pline" viewBox="0 0 100 ' + (rows * PX + 40) + '" preserveAspectRatio="none" aria-hidden="true"><path d="' + d + '" vector-effect="non-scaling-stroke"/></svg>';
    var passed = false;
    SETS.forEach(function (st, k) {
      var stars = starsFor(st.id), isCur = st.id === cur; if (isCur) passed = true;
      var lock = !isCur && isLocked(st.id);
      var state = isCur ? "cur" : stars === 3 ? "done" : stars > 0 ? "part" : lock ? "next lock" : "new";
      var sg = ""; for (var q = 1; q <= 3; q++) sg += '<i class="' + (q <= stars ? "on" : "off") + '">' + (q <= stars ? "★" : "☆") + "</i>";
      h += '<button type="button" class="node ' + state + '" data-set="' + st.id + '" style="left:' + pts[k + 1].x.toFixed(1) + '%;top:' + (pts[k + 1].y - 32) + 'px" aria-label="' + esc(st.name) + ", " + stars + ' of 3 stars' + (isCur ? ", start here" : lock ? ", locked" : "") + '">' +
        (isCur ? '<span class="bubble">Start</span>' : "") + '<span class="disc"><span class="dn">' + (stars === 3 ? "✓" : lock ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>' : k + 1) + '</span></span><span class="nst" aria-hidden="true">' + sg + '</span><span class="nlab">' + esc(shortName(st.name)) + "</span></button>";
    });
    var all = !cur;
    h += '<button type="button" class="node trophy ' + (all ? "cur" : "new") + '" data-act="mock" style="left:' + pts[rows - 1].x.toFixed(1) + '%;top:' + (pts[rows - 1].y - 32) + 'px" aria-label="Mock test">' + (all ? '<span class="bubble">Mock</span>' : "") + '<span class="disc"><span class="dn">🏆</span></span><span class="nlab">Mock</span></button>';
    h += "</div>" + smartCard() + roadHomeCard();
    return h;
  }
  /* bonus track: not on the test path, not in the mock */
  function smartCard() {
    if (!SMART.length) return "";
    var h = '<section class="card smart" aria-label="Bonus track"><h2>Bonus: Drive smart</h2><p class="small muted">Not on the G1 test. Real-road skills from the handbook.</p><div class="sgrid">';
    SMART.forEach(function (st) { var n = starsFor(st.id); h += '<button type="button" class="sbtn" data-set="' + st.id + '"><b>' + esc(st.name) + '</b><span aria-label="' + n + ' of 3 stars">' + stars3(n) + "</span></button>"; });
    return h + "</div></section>";
  }
  function topBar() {
    var el = document.getElementById("hstat"); if (!el || !BANK.length) return;
    var st = streakNow(), done = studiedToday(), goal = S.g.goal, pct = Math.min(100, Math.round(done / goal * 100)), due = dueIds().length;
    el.innerHTML = '<span class="chip" aria-label="' + st + ' day streak">🔥 ' + st + '</span><span class="chip" aria-label="' + S.g.xp + ' XP">⚡ ' + S.g.xp + '</span>' +
      '<span class="ring" style="--p:' + pct + '" role="img" aria-label="Today: ' + Math.min(done, goal) + ' of ' + goal + ' answers"><b>' + (done >= goal ? "✓" : Math.min(done, goal)) + "</b></span>" +
      (due ? '<button type="button" class="chip rv" data-act="review" aria-label="Review ' + due + ' missed questions">↻ ' + due + "</button>" : "");
  }
  function homeView() { return homeStrip() + pathHtml(); }
  function comboMeter() {
    var c = sit.combo, nx = c < 3 ? 3 : c < 5 ? 5 : c < 10 ? 10 : (Math.floor(c / 10) + 1) * 10, prev = c < 3 ? 0 : c < 5 ? 3 : c < 10 ? 5 : Math.floor(c / 10) * 10;
    var pct = Math.round((c - prev) / (nx - prev) * 100);
    return '<div class="gbar"><span class="combo' + (c >= 3 ? " hot" : "") + '">🔥 <b>' + c + '</b> in a row</span><div class="meter" aria-hidden="true"><i style="width:' + pct + '%"></i></div><span class="xpchip">+' + sit.xp + " XP</span></div>";
  }

  /* v32 plain-words glossary: short literal explanations of driving words, from the Official MTO Driver's Handbook and the Highway Traffic Act s. 1 */
  var GLOSS = [{"k":"ssp","l":"Stopping, standing, parking","t":["Stopping: your car halts, even for a moment.","Standing: your car sits still (not a person on two feet), except while picking up or dropping off passengers.","Parking: your car sits still, except while loading or unloading passengers or goods.","It counts whether or not anyone is inside the car."],"s":"Highway Traffic Act, s. 1","u":"https://www.ontario.ca/laws/statute/90h08","re":"no[ -]?(stopping|standing|parking)\\b","m":"Ladder, strictest to loosest: No stopping = nothing. No standing = people only. No parking = people or stuff.","lad":1},{"k":"standing","l":"Standing","t":["In Ontario driving rules, standing means your car is sitting still in place (not a person standing on two feet)."],"s":"Highway Traffic Act, s. 1","u":"https://www.ontario.ca/laws/statute/90h08","re":"\\bstanding\\b"},{"k":"yield","l":"Yield","t":["Yield means letting another road user go ahead of you instead of going first."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/driving-through-intersections","re":"\\byield"},{"k":"row","l":"Right-of-way","t":["Right-of-way means which road user has the legal turn to go first in a given situation."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/driving-through-intersections","re":"right.of.way"},{"k":"merge","l":"Merge","t":["When two separate lanes of traffic join together into one single lane."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/freeway-driving","re":"\\bmerg"},{"k":"demerit","l":"Demerit point","t":["A mark added to your Ontario driving record after a conviction for certain driving offences."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/keeping-your-drivers-licence","re":"demerit"},{"k":"ctrl","l":"Controlled intersection","t":["Controlled: an intersection with traffic lights, a yield sign, or a stop sign.","Uncontrolled: an intersection with no traffic signs or lights."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/driving-through-intersections","re":"uncontrolled|controlled intersection"},{"k":"stoparm","l":"Stop arm","t":["A small red stop sign on a folding arm mounted on the driver's side of a school bus."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/stopping","re":"stop arm|stop sign arm"},{"k":"hov","l":"HOV lane","t":["HOV stands for High-Occupancy Vehicle.","It is a special highway lane set aside for carpools (vehicles carrying multiple people), buses, and eligible green-plate vehicles."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/freeway-driving","re":"\\bHOV\\b|high.occupancy"},{"k":"stripedbuf","l":"Striped buffer","t":["A wide painted strip with diagonal white lines separating an HOV lane from the regular highway lanes."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/freeway-driving","re":"striped buffer|buffer zone"},{"k":"pxo","l":"Pedestrian crossover","t":["A specially marked road crossing with overhead signs and lights set up for people walking to cross the street."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/driving-through-intersections","re":"crossover"},{"k":"blind","l":"Blind spot","t":["The area beside and slightly behind your car that your side and rear-view mirrors cannot show you."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/getting-ready-drive","re":"blind spot"},{"k":"median","l":"Median","t":["A raised barrier, grass strip, or painted island running down the middle of a road between opposite directions of traffic."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/stopping","re":"\\bmedian"},{"k":"curblane","l":"Curb lane","t":["The driving lane closest to the sidewalk curb along the right edge of a city street."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/changing-positions","re":"curb lane"},{"k":"roadshoulder","l":"Shoulder","t":["The paved or gravel strip running along the outside edge of a highway or rural road, beside the main driving lanes."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/freeway-driving","re":"\\bshoulder\\b(?! check)"},{"k":"sharrow","l":"Sharrow","t":["Two arrow-shaped chevrons painted above a bicycle symbol on the road surface."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/sharing-road-other-road-users","re":"sharrow"},{"k":"follow","l":"Following distance","t":["The space and time gap you keep between the front of your car and the back of the vehicle ahead of you."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/driving-along","re":"two.second|following distance"},{"k":"tailgate","l":"Tailgating","t":["Driving much too close behind the vehicle ahead of you, leaving very little space to stop."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/driving-along","re":"tailgat|following too close"},{"k":"hydro","l":"Hydroplaning","t":["When your tires lose grip on the asphalt and glide on top of a thin layer of water, like water skis."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/driving-night-and-bad-weather","re":"hydroplan"},{"k":"abs","l":"ABS","t":["Anti-lock Braking System: a brake feature that senses when a wheel is about to lock up during hard braking."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/dealing-particular-situations","re":"\\bABS\\b|anti.lock"},{"k":"novice","l":"Novice driver","t":["A new driver in Ontario's graduated licensing system (G1, G2, M1, or M2)."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/getting-your-drivers-licence","re":"novice"},{"k":"busbay","l":"Bus bay","t":["An indented pocket carved into the curb at the side of the road where city buses pull in to pick up and drop off passengers."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/sharing-road-other-road-users","re":"bus bay|\\bbay\\b"},{"k":"twlt","l":"Two-way left-turn lane","t":["A shared centre lane on some roads bordered by yellow lines, set between the two directions of travel."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/pavement-markings","re":"two.way left"},{"k":"jack","l":"Jackknife","t":["When a towed trailer swings sideways and folds toward the towing vehicle, like a folding pocketknife."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/towing","re":"jackknif"},{"k":"dutch","l":"Dutch reach","t":["A technique for unlatching your car door from the inside that naturally turns your body toward traffic behind you."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/parking-along-roadways","re":"dutch reach"},{"k":"cont","l":"Continuity lines","t":["Painted broken lane lines that are wider and spaced closer together than regular lane dashes."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/pavement-markings","re":"continuity"},{"k":"accel","l":"Acceleration lane","t":["A short entry lane that runs beside a freeway after an on-ramp, leading into the main highway lanes."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/freeway-driving","re":"acceleration lane"},{"k":"thresh","l":"Threshold braking","t":["A braking technique used in vehicles without anti-lock brakes (ABS) to slow down hard without locking the wheels."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/dealing-particular-situations","re":"threshold"},{"k":"transit","l":"Transit priority signal","t":["A special white vertical bar light mounted above a regular traffic signal at some city intersections."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/traffic-lights","re":"transit priority"},{"k":"csz","l":"Community safety zone","t":["A signed stretch of road near schools, parks, or neighbourhoods designated by the city for extra pedestrian safety."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/signs","re":"community safety zone"},{"k":"steer","l":"Steer it, Clear it","t":["Ontario's slogan for handling minor fender-benders with no injuries when the vehicles can still be driven."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/dealing-particular-situations","re":"steer it"},{"k":"pilot","l":"Pilot vehicle","t":["An official marked truck or car that leads a line of traffic through a road-work zone."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/dealing-particular-situations","re":"pilot|pace vehicle"},{"k":"bac","l":"BAC","t":["BAC stands for Blood-Alcohol Concentration: the amount of alcohol measured in a driver's bloodstream."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/keeping-your-drivers-licence","re":"\\bBAC\\b|blood.alcohol"},{"k":"impound","l":"Impound","t":["When police tow a vehicle away to a storage lot and hold it there for a set number of days."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/keeping-your-drivers-licence","re":"impound"},{"k":"smv","l":"Slow-moving vehicle","t":["A vehicle such as a farm tractor or street sweeper that travels much slower than normal road traffic."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/sharing-road-other-road-users","re":"slow[- ]moving"},{"k":"shoulder","l":"Shoulder check","t":["Turning your head to look back over your shoulder through the side window."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/changing-positions","re":"shoulder check"},{"k":"stopline","l":"Stop line","t":["A thick solid white line painted straight across your lane just before an intersection or crosswalk."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/pavement-markings","re":"stop line"},{"k":"hazardl","l":"Hazard lights","t":["Your car's four-way flashers, which make both the left and right turn signals blink at the same time."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/freeway-driving","re":"hazard"},{"k":"pbrake","l":"Parking brake","t":["A separate mechanical or electronic brake (also called the handbrake) that holds a parked car in place."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/parking-along-roadways","re":"parking brake"},{"k":"decl","l":"Highway driving declaration","t":["A form you sign before the Level Two (G) road test listing your recent highway driving experience."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/level-two-road-test","re":"declaration of highway"},{"k":"ooo","l":"Out-of-order","t":["When a DriveTest examiner cancels a road test before it starts because a requirement or vehicle check was not met."],"s":"Official MTO Driver's Handbook","u":"https://www.ontario.ca/document/official-mto-drivers-handbook/level-two-road-test","re":"out-of-order"}];
  var SSP_IDS = { S284: 1, S285: 1, S286: 1, S412: 1, S413: 1, S414: 1, S415: 1, S416: 1, S417: 1 };
  function glossByKey(k) { for (var i = 0; i < GLOSS.length; i++) if (GLOSS[i].k === k) return GLOSS[i]; return null; }
  /* terms found in what is on screen: question + options, plus the explanation once the answer is shown */
  function glossHits(q, withFb) {
    /* v32: only the question, the right answer and the main explanation count (a wrong option can mention an unrelated term, e.g. "Yield ahead" on the slow-moving vehicle question) */
    var t = [q.q, q.a].join(" ") + (withFb ? " " + q.why[0] : "");
    var out = [];
    GLOSS.forEach(function (g) {
      if (g.lad) { if (SSP_IDS[q.id] || new RegExp(g.re, "i").test(t)) out.push(g); return; }
      if (new RegExp(g.re, "i").test(t)) out.push(g);
    });
    /* the ladder covers stopping/standing/parking, so drop nothing; put it first */
    out.sort(function (a, b) { return (b.lad ? 1 : 0) - (a.lad ? 1 : 0); });
    return out;
  }
  function topicOf(id) { var q = BY[id]; return q ? q.set : null; }
  function glossSeenTopic(k, setId) { var g = S.g.gx || {}; return !!(g[k] && g[k][setId]); }
  function markGlossSeen(k, setId) { S.g.gx = S.g.gx || {}; S.g.gx[k] = S.g.gx[k] || {}; S.g.gx[k][setId] = 1; }
  function glossCard(g) {
    var h = '<div class="gcard" role="region" aria-label="' + esc(g.l) + '"><div class="gh"><b>' + esc(g.l) + '</b><button type="button" class="gx" data-gloss="' + g.k + '" aria-label="Close">✕</button></div>';
    if (g.lad) h += ladderHtml();
    /* v32: the ladder already says stopping/standing/parking in plain words, so the card keeps only the "occupied" line */
    var lines = g.lad ? g.t.slice(3) : g.t;
    if (lines.length) h += '<ul class="gl">' + lines.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
    if (g.m && !g.lad) h += '<div class="trick">' + esc(g.m) + "</div>";
    h += '<p class="gsrc small muted">Source: <a href="' + g.u + '" target="_blank" rel="noopener">' + esc(g.s) + "</a></p></div>";
    return h;
  }
  function imgOf(k) { return '<img src="' + esc((window.G1_IMG || {})[k] || "") + '" alt="">'; }
  function ladderHtml() {
    var rows = [["3-1-9", "No stopping", "Nothing. Not even a moment."], ["3-1-10", "No standing", "People hop in or out only."], ["3-1-11", "No parking", "People or stuff, but no waiting."]];
    return '<div class="ladder" aria-label="Strictest to loosest">' + rows.map(function (r, i) {
      return '<div class="lrow"><span class="ln">' + (i + 1) + '</span><span class="lim sign">' + imgOf(r[0]) + '</span><span class="lt"><b>' + r[1] + "</b><span>" + r[2] + "</span></span></div>";
    }).join("") + '<p class="lex">🚗 Picking someone up on Bank St: OK under No standing. Not under No stopping.</p></div>';
  }
  /* first teaching card in a topic that uses a glossary term: open that term's card automatically, once per topic */
  function autoGlossKey(q) {
    var hits = glossHits(q, false).filter(function (g) { return !(g.lad && sit.ladderDone); }), setId = q.set || "x";
    for (var i = 0; i < hits.length; i++) if (!glossSeenTopic(hits[i].k, setId)) { markGlossSeen(hits[i].k, setId); save(); return hits[i].k; }
    return null;
  }
  /* chips + open card. autoKey: term to open automatically (first teaching card for the topic) */
  function glossBlock(q, withFb, autoKey) {
    var hits = glossHits(q, withFb);
    if (!hits.length) return "";
    var open = sit.cur && sit.cur.gloss;
    var chips = hits.slice(0, 3).map(function (g) {
      var gl = g.lad ? "standing" : g.l.toLowerCase().replace(/\b(hov|g1|g2|mto|ttc|bac)\b/g, function (m) { return m.toUpperCase(); });
      return '<button type="button" class="gchip' + (open === g.k ? " on" : "") + '" data-gloss="' + g.k + '" aria-expanded="' + (open === g.k) + '">What does ' + esc(gl) + " mean?</button>";
    }).join("");
    var card = open ? glossByKey(open) : null;
    /* v34: the definition is a bottom sheet over a dim backdrop, above the action button, so the page layout does not grow */
    return '<div class="gwrap"><div class="gchips">' + chips + "</div></div>" + (card ? '<div class="gback" data-gclose="1"></div>' + glossCard(card) : "");
  }

  /* v34: on pass 2 or 3 of a node (the node already has a star), Learn cards offer "Skip to questions". */
  function canSkipTeach() { var id = sit && (sit.setId || sit.parent); return !!(id && SETBY[id] && (starsFor(id) >= 1 || sit.level >= 2)); }
  function sitView() {
    var total = sit.ids.length, m = masteredCount();
    if (sit.done) return endSitView();
    var c = sit.cur, q = BY[c.id], it = sit.items[c.id], fb = c.phase === "feedback";
    var pct = total ? Math.round(m / total * 100) : 0;
    var h = '<div class="rbar"><button type="button" class="x" data-act="quit" aria-label="Leave this round">✕</button>' +
      '<div class="rprog" role="progressbar" aria-label="Mastered in this round" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + m + '"><i style="width:' + pct + '%"></i></div>' +
      '<span class="rchip cmb' + (sit.combo >= 3 ? " hot" : "") + '" aria-label="' + sit.combo + ' in a row">🔥 ' + sit.combo + "</span>" +
      '<span class="rchip xpc" aria-label="XP this round">' + sit.xp + " XP</span>" +
      '<button type="button" class="x" id="sndBtn2" data-act="tsfx" aria-label="Sound">' + (S.g.sfx ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.2a9 9 0 0 1 0 13.6"/></svg>' : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>') + "</button></div>" +
      '<p class="rsub">' + (!sit.setId && !sit.parent ? esc(sit.name) + " · " : "") + LEVELS[sit.level].name.toUpperCase() + " · " + Math.min(m + 1, total) + " OF " + total + "</p>";
    if (it.status === "learning" && (c.phase !== "feedback" || it.attempts > 1)) h += '<p class="tag">Again · ' + it.streak + "/2</p>";
    if (c.phase === "ladder") {
      h += '<div class="card learn laddercard" data-qid="' + esc(q.id) + '"><p class="muted small">Stopping, standing, parking</p>' + ladderHtml() +
        '<p class="gsrc small muted">Source: <a href="' + glossByKey("ssp").u + '" target="_blank" rel="noopener">Highway Traffic Act, s. 1</a></p></div>' +
        '<div class="sticky-foot"><button class="btn primary block big" data-act="ladderok">Got it</button></div>';
      return h;
    }
    if (c.phase === "teach") {
      var generic = q.img && q.q === "What does this sign mean?", line = shortLine(generic ? q.a : q.why[0]);
      var tx = xq(q), an = sit.level < 3 ? animPic(q, true) : "", vis = an ? an : q.img ? signHtml(q, true) : tx.po ? '<div class="sign">' + picSrc(tx.po[q.a], tx, true) + "</div>" : picHtml(q, true), ph = photoHtml(q);
      h += '<div class="card learn" data-qid="' + esc(q.id) + '"><p class="muted small">' + esc(q.topic) + "</p>" + (ph ? '<div class="duo">' + vis + ph + "</div>" : vis) +
        '<p class="tline">' + esc(line) + "</p>" + (tx.ex ? '<p class="ex"><span aria-hidden="true">🚗</span> ' + esc(tx.ex) + "</p>" : "") + '<div class="trick">Trick: ' + esc(q.trick) + "</div>" +
        '<details class="more"><summary>More</summary>' + (generic ? "" : "<p><b>" + esc(q.q) + "</b></p>") + "<p>Answer: " + esc(q.a) + "</p>" + (whyRest(q.why[0], generic ? q.a : line) ? "<p>" + esc(whyRest(q.why[0], generic ? q.a : line)) + "</p>" : "") + creditHtml(q) + '<p class="small">' + srcLink(q) + "</p></details>" + glossBlock(q, false, null) + "</div>" +
        '<div class="sticky-foot"><button class="btn primary block big" data-act="taught">Got it</button>' + (canSkipTeach() ? '<button type="button" class="linkbtn skipteach" data-act="skipteach">Skip to questions</button>' : "") + "</div>";
      return h;
    }
    var X = xq(q), lv = sit.level, pgrid = lv < 3 && X.po;
    h += '<div class="qwrap' + (fb ? " answered" : "") + '" data-qid="' + esc(q.id) + '">' + ((lv < 3 && !fb && animPic(q, true)) || (q.img ? signHtml(q) : lv < 3 ? picHtml(q, fb) : X.pi ? picHtml(q) : "")) + (function () { var att = it ? Math.max(0, fb ? it.attempts - 1 : it.attempts) : 0; var vi = qVariantInfo(q, lv, att, !!(sit && (sit.weak || sit.name === "Review"))); return '<p class="q">' + emph(vi.text) + "</p>" + (vi.isVar ? '<p class="vnote">Practice wording (based on Official MTO Handbook)</p>' : ""); })() + (fb ? "" : glossBlock(q, false, null)) + "</div>";
    var ok = fb && c.opts[c.pick].ok; if (fb) c.fbSeen = true;
    h += '<div class="opts' + (pgrid ? " pgrid" : "") + '">';
    c.opts.forEach(function (o, i) {
      var cls = "opt o" + i, pick = i === c.pick;
      if (fb) { if (o.ok) cls += " right"; else if (pick) cls += " wrong"; else cls += " dim"; }
      var why = "";
      /* v35: on a miss the 3-line box already gives the picked option's line and why the right answer is right, so More does not repeat them. */
      if (fb && c.more && sit.level < 3 && !(!ok && (o.ok || pick))) why = '<span class="why">' + (o.ok ? "Right: " : pick ? "Your pick: " : "") + esc(o.ok ? o.w : plainWhy(q, o.w)) + "</span>";
      var pop = pick && ok && c.gain ? '<span class="xppop" aria-hidden="true">+' + c.gain + "</span>" : "";
      if (pgrid) { h += '<button class="' + cls + ' popt" data-opt="' + i + '"' + (fb ? " disabled" : "") + '><span class="k">' + "ABCD"[i] + '</span><span class="plab">' + esc(o.t) + '</span><span class="pim" aria-hidden="true">' + picSrc(X.po[o.t], X, true) + "</span>" + pop + "</button>"; return; }
      var badge = fb ? (o.ok ? "✓" : pick ? "✕" : "ABCD"[i]) : "ABCD"[i];
      h += '<button class="' + cls + '" data-opt="' + i + '"' + (fb ? " disabled" : "") + '><span class="k">' + badge + "</span><span>" + esc(o.t) + why + "</span>" + pop + "</button>";
    });
    h += "</div>";
    if (fb) {
      var right = c.opts.filter(function (o) { return o.ok; })[0];
      var eli5 = eli5Line(q);
      h += '<div class="fbsheet"><div class="fbsheet-inner ' + (ok ? "good" : "miss") + '" id="fbk" role="status">';
      h += '<div class="fb-head">' + fbIcon(ok) + '<h2 class="fb-title">' + (ok ? "Nice." : "Not quite.") + "</h2></div>";
      if (sit.level === 3) h += (!q.img && X.p ? picHtml(q, true, "sm") : X.po ? '<div class="sign sm">' + picSrc(X.po[q.a], X, true) + "</div>" : "");
      if (!ok) {
        h += missLines(q, c.opts[c.pick]);
      } else if (eli5) {
        h += '<p class="fb-body">' + esc(eli5) + "</p>";
      }
      if (sit.level < 3 && window.G1_ANIM && G1_ANIM.has(q.id)) h += animPic(q, false);
      h += glossBlock(q, true, null);
      h += '<div class="fb-actions"><button class="btn block big ' + (ok ? "res-ok" : "res-miss") + ' go" data-act="next">Next</button></div>';
      h += "</div></div>";
    }
    return h;
  }
  function endSitView() {
    var missed = sit.ids.filter(function (id) { return sit.items[id].missedFirst; }), n = sit.ids.length, right = n - missed.length;
    var rate = missed.length === 0 ? 3 : missed.length <= Math.max(1, Math.floor(n / 4)) ? 2 : 1;
    var big = ""; for (var k = 1; k <= 3; k++) big += '<span class="bs ' + (k <= rate ? "on" : "off") + '" style="animation-delay:' + (k * 0.18) + 's">★</span>';
    var h = '<div class="card cele clear"><div class="bigstars" role="img" aria-label="' + rate + ' of 3 stars">' + big + '</div><p class="xpbig">+' + sit.xp + ' XP</p><p class="rline">' + right + "/" + n + " · 🔥 " + streakNow() + "</p>";
    var nx = nextTopicId(), nk = nx ? SETS.indexOf(SETBY[nx]) : -1, again = sit.weak ? null : sit.parent || sit.setId, opened = sit.starNew && nx && again !== nx && SETS.indexOf(SETBY[again]) >= 0;
    if (sit.starNew) h += '<p class="fb ok newstar">★ New star' + (opened ? ' · <span class="unl">🔓 Level ' + (nk + 1) + " unlocked</span>" : "") + "</p>";
    var mv = sit.newBadges.length ? "" : motiveLine(); if (mv) h += '<p class="motive">' + esc(mv) + "</p>";
    sit.newBadges.forEach(function (b) { h += '<p class="fb ok">' + b.icon + " " + esc(b.name) + "</p>"; });
    if (sit.weak) h += '<p class="fb ok">' + (sit.weakLeft ? "🎯 " + sit.weakLeft + " weak spot" + (sit.weakLeft === 1 ? "" : "s") + " left" : "🎯 No weak spots left") + "</p>";
    if (sit.weak && sit.weakLeft) h += '<button type="button" class="btn primary block big" data-act="weak">More weak spots</button><div class="row two"><button type="button" class="btn" data-act="keep">Next level</button><button type="button" class="btn" data-act="home">Done</button></div></div>';
    else h += '<button type="button" class="btn primary block big" data-act="keep">' + (nx ? "Next level" : "Mock test") + "</button>" +
      '<div class="row two">' + (again ? '<button type="button" class="btn" data-act="replay">Replay</button>' : "") + '<button type="button" class="btn" data-act="home">Done</button></div></div>';
    h += '<details class="card more"><summary>More</summary>';
    if (missed.length) {
      missed.forEach(function (id) {
        var q = BY[id];
        h += '<div class="mrow">' + (q.img ? signHtml(q, true) : picHtml(q, true, "sm")) + "<p><b>" + esc(q.q) + "</b></p><p>Answer: " + esc(q.a) + "</p>" + '<p class="small">' + esc(q.why[0]) + "</p>" + '<div class="trick">Trick: ' + esc(q.trick) + '</div><p class="small">' + srcLink(q) + "</p></div>";
      });
    } else h += "<p>No misses.</p>";
    h += '<textarea class="copy" readonly>' + esc(sit.summary) + '</textarea><button type="button" class="btn" data-act="copysit">Copy summary</button></details>';
    return h;
  }
  /* small, occasional motivation on a new star only */
  var MOTIVE = ["One step closer to your G1.", "Every rule you know makes the road safer.", "Keep going. You are building real skill.", "Another star. The test is getting closer.", "Small steps add up.", "You are getting ready, one level at a time."];
  function motiveLine() { if (!sit || !sit.starNew) return ""; var n = totalStars(); return n % 2 === 1 || n === SETS.length * 3 ? MOTIVE[Math.floor(n / 2) % MOTIVE.length] : ""; }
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
    var lo = Math.min(mock.signs, mock.rules), note = readyRun() >= READY_RUN ? "" : lo >= READY_SCORE ? "" : mock.hadRun > 0 ? "Streak reset. Needs " + READY_SCORE + "+ in both." : mock.pass ? "Passed. Needs " + READY_SCORE + "+ in both for the meter." : "";
    h += '<div class="card">' + meterHtml("big") + histDots() + (note ? '<p class="small">' + note + "</p>" : "") + "</div>";
    h += '<div class="card"><h3>Rewards</h3><p><b>+' + mock.xp + " XP</b>. Total " + S.g.xp + " XP, " + esc(rankInfo().name) + ".</p>" + (mock.rankUp ? "<p>New rank: <b>" + esc(mock.rankUp) + "</b></p>" : "") +
      (mock.newBadges && mock.newBadges.length ? mock.newBadges.map(function (b) { return "<p>Badge earned: <b>" + esc(b.name) + "</b></p>"; }).join("") : "") +
      '<p class="muted small">XP for a mock: 2 per right answer, +50 for a pass, +100 for 18 or more in both sections.</p></div>';
    var line = "Mock " + S.mocks.length + " (" + today() + "): signs " + mock.signs + ", rules " + mock.rules + ", " + (mock.pass ? "pass" : "fail") + ", ready streak " + readyRun() + "/" + READY_RUN;
    h += '<textarea class="copy" readonly>' + esc(line) + '</textarea><div class="row"><button class="btn primary" data-act="copymock" data-line="' + esc(line) + '">Copy result</button><button class="btn" data-act="mock">Retake</button><button class="btn" data-act="home">Home</button></div>';
    var miss = mock.items.filter(function (it) { return !(it.pick >= 0 && it.opts[it.pick].ok); });
    if (miss.length) {
      h += "<h2>Review your misses (" + miss.length + ")</h2><p class=\"muted small\">These go into your Review queue for the next visit.</p>";
      miss.forEach(function (it) {
        var q = BY[it.id], picked = it.pick >= 0 ? it.opts[it.pick] : null;
        h += '<div class="card">' + signHtml(q) + "<p><b>" + esc(q.q) + "</b></p>" +
          (picked ? '<p class="small">You picked: ' + esc(picked.t) + "<br>" + esc(picked.w) + "</p>" : '<p class="small">Left blank.</p>') +
          "<p>Answer: <b>" + esc(q.a) + "</b></p>" + "<p>" + esc(q.why[0]) + "</p>" + '<div class="trick">Trick: ' + esc(q.trick) + '</div><p class="small">' + srcLink(q) + "</p></div>";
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
    var h = "<h1>Progress</h1>" + (goalLine() ? "<p>" + esc(goalLine()) + "</p>" : "") + '<p class="muted small">Saved on this phone only, since ' + esc(niceDate(S.started)) + ".</p>";
    var n = SETS.length;
    h += heroHtml();
    h += '<div class="card"><h3>How strong you are</h3>' + strBars() + '<p class="small muted">' + strengthNote() + "</p></div>";
    h += '<div class="grid2">';
    [1, 2, 3].forEach(function (l) { var d = SETS.filter(function (s) { return topicDone(s.id, l); }).length; h += '<div class="stat"><span class="muted small">' + LEVELS[l].short + " " + LEVELS[l].name + "</span><b>" + d + "/" + n + "</b>" + progressBar(d, n) + "</div>"; });
    h += '<div class="stat"><span class="muted small">Reviews due</span><b>' + dueIds().length + "</b></div></div>";
    h += '<div class="card">' + readinessHtml() + "</div>";
    h += '<div class="card"><h3>Mock test</h3><p class="muted small">20 signs and 20 rules. No help until the end.</p><button class="btn primary block" data-act="mock">Start a mock</button></div>';
    h += '<div class="row"><button class="btn" data-act="reviewall">Review (' + dueIds().length + ' due)</button><button class="btn" data-act="weak">Weak spots (' + weakList().length + ')</button></div>';
    h += '<details class="card"><summary>Play options</summary><h3>Level</h3><div class="seg" role="group" aria-label="Level">' + [[0, "Auto"], [1, "Learn"], [2, "Practice"], [3, "Check"]].map(function (l) { return '<button type="button" data-level="' + l[0] + '" class="' + (l[0] === level ? "on" : "") + '">' + l[1] + "</button>"; }).join("") + "</div>" +
      '<h3>Round size</h3><div class="seg" role="group" aria-label="Round size"><button type="button" data-round="quick" class="' + (S.g.quick ? "on" : "") + '">Quick (5 to 7)</button><button type="button" data-round="full" class="' + (S.g.quick ? "" : "on") + '">Full set</button></div>' +
      '<h3>Daily goal (answers)</h3><div class="seg" role="group" aria-label="Daily goal">' + [5, 10, 20].map(function (g) { return '<button type="button" data-goal="' + g + '" class="' + (S.g.goal === g ? "on" : "") + '">' + g + "</button>"; }).join("") + "</div>" +
      '<div class="row settings"><button type="button" class="btn" data-act="tsfx" aria-pressed="' + !!S.g.sfx + '">Sound: ' + (S.g.sfx ? "on" : "off") + '</button><button type="button" class="btn" data-act="tvib" aria-pressed="' + !!S.g.vib + '">Vibration: ' + (S.g.vib ? "on" : "off") + "</button></div>" +
      '<p class="muted small">Start takes you through every topic at Learn, then all again at Practice, then Check, then the mock. Each finished round opens the next topic. Stars: 1 Learn, 2 Practice, 3 Check. Sound and vibration are off in the mock. iPhones do not vibrate in web apps.</p></details>';
    h += '<button type="button" class="btn block" data-act="intro">Show the intro cards again</button>';
    h += '<details class="card"><summary>About the real test</summary><p class="small">From drivetest.ca: multiple choice, at least 80% to pass, not timed. This mock uses 20 + 20 questions and needs 16 in each section, which is stricter than 80% total.</p><p class="small">8 questions are the official MTO sample questions word for word. The rest were written for this app in the handbook\'s wording, so they are practice, not real test questions. Official sources: drivetest.ca/tests/knowledge-tests and the handbook page Getting Your Driver\'s Licence. Sign pictures are from the official handbook.</p></details>';
    h += '<details class="card"><summary>Picture credits</summary><p class="small">Sign pictures and road diagrams: Official MTO Driver\'s Handbook, © King\'s Printer for Ontario, used for personal study. Simple road scenes and icons are drawn for this app. The scenario lines use Ottawa street names as local flavour. They are written for this app to match the handbook rule; they are not official. In Learn and Practice, many rules questions use a scenario line; Check and the mock keep the test wording.</p>' +
      Object.keys(window.G1_PHOTO || {}).map(function (k) { var ph = G1_PHOTO[k]; return '<p class="small">Street photo: ' + esc(ph.by) + ", " + esc(ph.lic) + ', <a href="' + esc(ph.url) + '" target="_blank" rel="noopener">Wikimedia Commons</a></p>'; }).join("") + "</details>";
    h += "<h2>Badges: " + badgeCount() + " of " + BADGES.length + "</h2>" + badgesHtml(true);
    h += '<div class="card"><h3>Copy my summary</h3><textarea class="copy" readonly>' + esc(summaryText()) + '</textarea><button class="btn primary block" data-act="copysum">Copy my summary</button></div>';
    h += "<h2>Topics by level</h2><table><thead><tr><th>Topic</th><th class=\"n\">Strong</th><th class=\"n\">L1</th><th class=\"n\">L2</th><th class=\"n\">L3</th></tr></thead><tbody>";
    SETS.forEach(function (st) { h += "<tr><td>" + esc(st.name) + '</td><td class="n">' + strength(st.qids).pct + "%</td>"; [1, 2, 3].forEach(function (l) { h += '<td class="n">' + (topicDone(st.id, l) ? "✓" : "·") + "</td>"; }); h += "</tr>"; });
    h += "</tbody></table>";
    if (S.mocks.length) {
      h += "<h2>Mock history</h2><table><thead><tr><th>Date</th><th class=\"n\">Signs</th><th class=\"n\">Rules</th><th class=\"n\">Result</th></tr></thead><tbody>";
      S.mocks.slice().reverse().forEach(function (m) { h += "<tr><td>" + esc(niceDate(m.date)) + '</td><td class="n">' + m.signs + '/20</td><td class="n">' + m.rules + '/20</td><td class="n">' + (m.pass ? "Pass" : "Fail") + "</td></tr>"; });
      h += "</tbody></table>";
    }
    h += '<h2>Backup</h2><p class="muted small">Progress lives in this app on this phone. To move it or keep a copy, copy the backup and keep it somewhere safe. Paste a backup below to restore it.</p>' +
      '<div class="row"><button class="btn" data-act="backup">Copy backup</button></div><textarea class="copy" id="restoreBox" placeholder="Paste a backup here to restore"></textarea>' +
      '<div class="row"><button class="btn" data-act="restore">Restore backup</button><button class="btn" data-act="reset">Erase all progress</button></div>';
    return h;
  }


  /* v33 Road tests: after your G1, not on the G1 test. Separate from the path, stars, meter, weak spots and mock. */
  var ROAD = null, roadSt = { scr: "home", task: null, qi: 0, qpick: null, score: 0, gloss: null, showFree: false };
  function rtState() { S.g.rt = S.g.rt || { tick: {}, best: {} }; S.g.rt.tick = S.g.rt.tick || {}; S.g.rt.best = S.g.rt.best || {}; return S.g.rt; }
  function rtPic(spec) { return '<div class="pic rtpic">' + picSrc(spec, {}, true) + "</div>"; }
  function rtGloss(text) {
    var hits = [];
    GLOSS.forEach(function (g) { if (new RegExp(g.re, "i").test(text)) hits.push(g); });
    if (!hits.length) return "";
    var chips = hits.slice(0, 3).map(function (g) {
      return '<button type="button" class="gchip' + (roadSt.gloss === g.k ? " on" : "") + '" data-rgloss="' + g.k + '" aria-expanded="' + (roadSt.gloss === g.k) + '">💬 What does ' + esc(g.lad ? "standing" : g.l.toLowerCase()) + " mean?</button>";
    }).join("");
    var card = roadSt.gloss ? glossCard(glossByKey(roadSt.gloss)) : "";
    if (card) card = card.replace(/data-gloss=/g, "data-rgloss=");
    return (card ? '<div class="gwrap">' + card + "</div>" : "") + '<div class="gwrap"><div class="gchips">' + chips + "</div></div>";
  }
  function roadHomeCard() {
    if (!ROAD) return "";
    return '<section class="card smart roadcard" aria-label="Road tests"><h2>Road tests</h2><p class="small muted">After your G1, not on the G1 test.</p><button type="button" class="btn primary block" data-road="home">Open road tests</button></section>';
  }
  function rtBar(title) {
    return '<div class="rtbar"><button type="button" class="btn" data-road="back" aria-label="Back">‹ Back</button><b>' + esc(title) + "</b></div>";
  }
  function rtSrc(url, label) { return '<p class="small muted rtsrc">Source: <a href="' + url + '" target="_blank" rel="noopener">' + esc(label) + "</a></p>"; }
  function roadView() {
    if (!ROAD) return "<p>Loading…</p>";
    var h = "", rs = rtState();
    if (roadSt.scr === "home") {
      h += rtBar("Road tests") + '<p class="rtlabel">After your G1, not on the G1 test.</p>';
      h += '<div class="rttime">';
      ROAD.timeline.forEach(function (s, i) {
        h += '<div class="rtstep"><span class="rtn">' + (i + 1) + '</span>' + rtPic(s.pic) + '<div><b>' + esc(s.t) + '</b><span>' + esc(s.d) + "</span></div></div>" + (i < 2 ? '<div class="rtarrow" aria-hidden="true">↓</div>' : "");
      });
      h += "</div><ul class=\"rtfacts\">" + ROAD.facts.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + "</ul>";
      h += rtSrc(ROAD.srcLic, "Handbook: Getting your driver's licence");
      h += '<h3 class="rth">Level One road test (for G2)</h3><p class="small muted">Basic driving skills. The handbook lists what road tests check:</p><div class="sgrid">';
      ROAD.l1.forEach(function (t, i) { h += '<button type="button" class="sbtn" data-road="l1" data-i="' + i + '"><b>' + esc(t.name) + "</b></button>"; });
      h += '</div><button type="button" class="btn block rtquizbtn" data-road="quiz1">Quick quiz: 5 questions</button>';
      h += '<h3 class="rth">Level Two road test (for full G)</h3><div class="sgrid">';
      ROAD.l2.forEach(function (t) {
        var done = t.check.filter(function (_, k) { return rs.tick[t.k + ":" + k]; }).length;
        h += '<button type="button" class="sbtn rttask" data-road="task" data-k="' + t.k + '"><b>' + t.n + ". " + esc(t.name) + '</b><span class="small muted">' + done + "/" + t.check.length + " practised" + (t.skip ? " · skipped on G test for now" : "") + "</span></button>";
      });
      h += "</div>";
      h += '<details class="card rtnotes"><summary><b>Before the Level Two test</b></summary><ul class="rtfacts">' + ROAD.decl.map(function (d) { return "<li>" + esc(d) + "</li>"; }).join("") + "</ul>" +
        '<button type="button" class="btn" data-road="free">' + (roadSt.showFree ? "Hide" : "Show") + ' the freeway list</button>' + (roadSt.showFree ? '<p class="small">' + esc(ROAD.freeways) + ". The 417 is on the list.</p>" : "") +
        '<p class="small">' + esc(ROAD.skipNote) + "</p>" + rtGloss("Declaration of Highway Driving Experience out-of-order") + rtSrc(ROAD.src2, "Handbook: The Level Two Road Test") + "</details>";
      h += '<p class="small muted">Self-quizzes are bot-written from the handbook, not real test questions. Practice checklist: tick with your supervising driver.</p>';
      return h;
    }
    if (roadSt.scr === "l1") {
      var a = ROAD.l1[roadSt.i];
      h += rtBar("Level One") + '<p class="rtlabel">After your G1, not on the G1 test.</p><div class="card rtc">' + rtPic(a.pic) + "<h3>" + esc(a.name) + "</h3><ul class=\"rtw\">" + a.w.map(function (w) { return "<li>" + esc(w) + "</li>"; }).join("") + "</ul>" + rtSrc(ROAD.srcLic, "Handbook: Getting your driver's licence > Could You Pass?") + "</div>";
      return h;
    }
    if (roadSt.scr === "task") {
      var t = ROAD.l2.filter(function (x) { return x.k === roadSt.task; })[0];
      h += rtBar("Level Two") + '<p class="rtlabel">After your G1, not on the G1 test.</p><h3 class="rth">' + t.n + ". " + esc(t.name) + "</h3>";
      if (t.skip) h += '<p class="small muted">Skipped on the G test for now.</p>';
      h += '<p class="ex"><span aria-hidden="true">🚗</span> ' + esc(t.ex) + "</p>";
      t.phases.forEach(function (ph, pi) {
        h += '<div class="card rtc"><p class="muted small">Step ' + (pi + 1) + " of " + t.phases.length + ": " + esc(ph.p) + "</p>" + rtPic(ph.pic) + '<ul class="rtw">' + ph.w.map(function (w) { return "<li>" + esc(w) + "</li>"; }).join("") + "</ul>" + rtGloss(ph.w.join(" ") + " " + ph.p) + "</div>";
      });
      h += rtSrc(t.url, t.src);
      h += '<div class="card rtc"><h3>Practice checklist</h3><p class="small muted">Tick each one with your supervising driver.</p>';
      t.check.forEach(function (c, k) {
        var on = !!rs.tick[t.k + ":" + k];
        h += '<button type="button" class="rtck' + (on ? " on" : "") + '" data-road="tick" data-k="' + t.k + ":" + k + '" aria-pressed="' + on + '"><span class="box">' + (on ? "☑" : "☐") + "</span> " + esc(c) + "</button>";
      });
      h += '</div><button type="button" class="btn primary block rtquizbtn" data-road="quiz" data-k="' + t.k + '">Quick quiz: 5 questions</button>';
      var b = rs.best[t.k]; if (b != null) h += '<p class="small muted">Best quiz score: ' + b + "/5</p>";
      return h;
    }
    if (roadSt.scr === "quiz" || roadSt.scr === "quiz1") {
      var qs = roadSt.scr === "quiz1" ? ROAD.l1quiz : ROAD.l2.filter(function (x) { return x.k === roadSt.task; })[0].quiz;
      h += rtBar("Quick quiz") + '<p class="rtlabel">Bot-written. After your G1, not on the G1 test.</p>';
      if (roadSt.qi >= qs.length) {
        h += '<div class="card rtc rtres"><h3>Score: ' + roadSt.score + " / 5</h3><button type=\"button\" class=\"btn primary block\" data-road=\"back\">Done</button></div>";
        return h;
      }
      var q = qs[roadSt.qi];
      var opts = roadSt.opts || (roadSt.opts = shuffleOpts(q));
      var qpic = roadSt.scr === "quiz1" ? (ROAD.l1[Math.min(roadSt.qi, ROAD.l1.length - 1)].pic) : ROAD.l2.filter(function (x) { return x.k === roadSt.task; })[0].phases[0].pic;
      h += '<p class="muted small">Question ' + (roadSt.qi + 1) + " of 5</p>" + rtPic(qpic) + '<p class="q">' + esc(q.q) + '</p><div class="opts">';
      opts.forEach(function (o, i) {
        var cls = "opt";
        if (roadSt.qpick != null) { if (o === q.a) cls += " right"; else if (i === roadSt.qpick) cls += " wrong"; else cls += " dim"; }
        h += '<button type="button" class="' + cls + '" data-road="ans" data-i="' + i + '"' + (roadSt.qpick != null ? " disabled" : "") + '><span class="k">' + "ABCD"[i] + "</span><span>" + esc(o) + "</span></button>";
      });
      h += "</div>";
      if (roadSt.qpick != null) {
        var ok = opts[roadSt.qpick] === q.a;
        var reli5 = (q.why && q.why[0]) || "";
        h += '<div class="fbsheet"><div class="fbsheet-inner ' + (ok ? "good" : "miss") + '" id="fbk" role="status">';
        h += '<div class="fb-head">' + fbIcon(ok) + '<h2 class="fb-title">' + (ok ? "Nice." : "Not quite.") + "</h2></div>";
        h += ok ? (reli5 ? '<p class="fb-body">' + esc(reli5) + "</p>" : "") : roadMissLines(q, opts[roadSt.qpick]);
        h += '<div class="fb-actions"><button type="button" class="btn block big ' + (ok ? "res-ok" : "res-miss") + '" data-road="nextq">Next</button></div>';
        h += "</div></div>";
      }
      return h;
    }
    return h;
  }
  function shuffleOpts(q) {
    var a = [q.a].concat(q.d);
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; }
    return a;
  }
  function roadGo(scr) { roadSt.scr = scr; roadSt.gloss = null; render(); window.scrollTo(0, 0); }
  function roadClick(el) {
    var r = el.getAttribute("data-road"), rs = rtState();
    if (r === "home") { view = "road"; location.hash = "#road"; roadGo("home"); return; }
    if (r === "back") {
      if (roadSt.scr === "home") { go("home"); return; }
      if (roadSt.scr === "quiz") { roadGo("task"); return; }
      roadGo("home"); return;
    }
    if (r === "l1") { roadSt.i = +el.getAttribute("data-i"); roadGo("l1"); return; }
    if (r === "task") { roadSt.task = el.getAttribute("data-k"); roadGo("task"); return; }
    if (r === "free") { roadSt.showFree = !roadSt.showFree; render(); return; }
    if (r === "tick") { var k = el.getAttribute("data-k"); if (rs.tick[k]) delete rs.tick[k]; else rs.tick[k] = 1; save(); render(); return; }
    if (r === "quiz" || r === "quiz1") { if (r === "quiz") roadSt.task = el.getAttribute("data-k"); roadSt.qi = 0; roadSt.qpick = null; roadSt.score = 0; roadSt.opts = null; roadSt.from = r; roadGo(r); return; }
    if (r === "ans") { if (roadSt.qpick != null) return; roadSt.qpick = +el.getAttribute("data-i"); var qs = roadSt.scr === "quiz1" ? ROAD.l1quiz : ROAD.l2.filter(function (x) { return x.k === roadSt.task; })[0].quiz; if (roadSt.opts[roadSt.qpick] === qs[roadSt.qi].a) roadSt.score++; render(); return; }
    if (r === "nextq") {
      roadSt.qi++; roadSt.qpick = null; roadSt.opts = null;
      if (roadSt.qi >= 5 && roadSt.scr === "quiz") { var b = rs.best[roadSt.task]; if (b == null || roadSt.score > b) rs.best[roadSt.task] = roadSt.score; save(); }
      render(); window.scrollTo(0, 0); return;
    }
  }

  function render() {
    var nav = view === "progress" ? "progress" : "home";
    document.querySelectorAll(".tabs button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-nav") === nav); });
    var plain = view === "mock" && !!mock;
    document.body.classList.toggle("plain", plain); document.body.classList.toggle("game", !plain);
    var inRound = !plain && view === "sit" && !!sit && !sit.done;
    var hasFb = (inRound && sit.cur && sit.cur.phase === "feedback") || (view === "road" && roadSt && roadSt.qpick != null);
    document.body.classList.toggle("inround", inRound);
    document.body.classList.toggle("hasfb", !!hasFb);
    document.body.classList.toggle("onhome", view === "home");
    var vt = document.getElementById("ver"); if (vt) vt.textContent = VER;
    var sb = document.getElementById("sndBtn"); if (sb) { sb.hidden = true; }
    if (!BANK.length) return;
    topBar();
    if (view === "sit" && sit) app.innerHTML = sitView();
    else if (view === "mock" && mock) app.innerHTML = mockView();
    else if (view === "progress") app.innerHTML = progressView();
    else if (view === "road") app.innerHTML = roadView();
    else if (view === "intro" || (view === "home" && S.g.intro !== 1)) { view = "intro"; app.innerHTML = introView(); wireIntro(); }
    else { view = "home"; app.innerHTML = homeView(); document.documentElement.style.setProperty("--hb", ((document.querySelector(".top") || { offsetHeight: 52 }).offsetHeight) + "px"); centerCurrent(); }
    if (window.G1_ANIM && view === "sit") G1_ANIM.mount(app);
    /* v34: measure the action button so the glossary sheet sits just above it */
    var gf = document.querySelector(".gcard") ? (document.querySelector(".sticky-foot") || document.querySelector(".nextbar")) : null;
    if (gf) document.documentElement.style.setProperty("--gfoot", Math.ceil(gf.getBoundingClientRect().height) + "px");
  }
  function centerCurrent() {
    var el = document.querySelector(".node.cur"); if (!el) return;
    var r = el.getBoundingClientRect(), hb = (document.querySelector(".top") || { offsetHeight: 0 }).offsetHeight + (document.querySelector(".hrow") || { offsetHeight: 0 }).offsetHeight;
    window.scrollTo(0, Math.max(0, window.pageYOffset + r.top - hb - (window.innerHeight - hb) / 2 + r.height / 2));
  }
  function go(v) { view = v; location.hash = "#" + v; if (v !== "home") window.scrollTo(0, 0); render(); }

  /* ---------- events ---------- */
  document.addEventListener("click", function (e) {
    if (e.target.hasAttribute && e.target.hasAttribute("data-gclose")) { if (sit && sit.cur) sit.cur.gloss = null; if (typeof roadSt !== "undefined" && roadSt) roadSt.gloss = null; render(); return; }
    var el = e.target.closest("button"); if (!el) return;
    var a = el.getAttribute("data-act");
    if (el.hasAttribute("data-nav")) { go(el.getAttribute("data-nav")); return; }
    if (el.hasAttribute("data-replay")) {
      var box = el.closest(".anim"); var sv = box && box.querySelector("svg");
      if (sv) {
        try { sv.unpauseAnimations(); sv.setCurrentTime(0); } catch (x) {}
        var mv = sv.querySelector(".sc-move");
        if (mv) { mv.style.animation = "none"; void mv.getBoundingClientRect(); mv.style.animation = ""; }
      }
      return;
    }
    if (el.hasAttribute("data-road")) { roadClick(el); return; }
    if (el.hasAttribute("data-rgloss")) { var rg = el.getAttribute("data-rgloss"); roadSt.gloss = (roadSt.gloss === rg || el.classList.contains("gx")) ? null : rg; render(); return; }
    if (el.id === "homeBtn") { go("home"); return; }
    if (el.hasAttribute("data-level")) { level = +el.getAttribute("data-level"); render(); return; }
    if (el.hasAttribute("data-set")) { playSet(el.getAttribute("data-set"), level); return; }
    if (el.hasAttribute("data-round")) { S.g.quick = el.getAttribute("data-round") === "quick"; save(); render(); return; }
    if (el.hasAttribute("data-goal")) { S.g.goal = +el.getAttribute("data-goal"); save(); render(); return; }
    if (el.id === "sndBtn") { S.g.sfx = !S.g.sfx; save(); render(); if (S.g.sfx) sfx("tap"); return; }
    if (el.hasAttribute("data-opt")) { answerSit(+el.getAttribute("data-opt")); return; }
    if (el.hasAttribute("data-gloss")) { var gk = el.getAttribute("data-gloss"); if (sit && sit.cur) { sit.cur.gloss = sit.cur.gloss === gk ? null : gk; if (el.classList.contains("gx")) sit.cur.gloss = null; render(); } return; }
    if (el.hasAttribute("data-mopt")) { mock.items[mock.i].pick = +el.getAttribute("data-mopt"); render(); return; }
    switch (a) {
      case "review": case "reviewall": startSitting(level || 2, dueIds().slice(0, S.g.quick ? 5 : 15), "Review", null); window.scrollTo(0, 0); break;
      case "weak": startWeak(); break;
      case "intro": view = "intro"; render(); window.scrollTo(0, 0); break;
      case "introskip": case "introdone": S.g.intro = 1; save(); view = "home"; location.hash = "#home"; render(); window.scrollTo(0, 0); break;
      case "intronext": var sl = document.getElementById("slides"); if (sl) { var w = sl.clientWidth, ix = Math.round(sl.scrollLeft / w); if (ix >= INTRO.length - 1) { S.g.intro = 1; save(); view = "home"; render(); window.scrollTo(0, 0); } else sl.scrollTo({ left: (ix + 1) * w, behavior: REDUCED ? "auto" : "smooth" }); } break;
      case "keep": if (nextTopicId()) autoStart(); else { startMock(); window.scrollTo(0, 0); } break;
      case "replay": var rid = sit && (sit.parent || sit.setId), rl = sit && sit.level; if (rid) { if (sit.setId) { startSitting(rl, SETBY[rid].qids, SETBY[rid].name, rid); window.scrollTo(0, 0); } else playSet(rid, rl); } break;
      case "tsfx": S.g.sfx = !S.g.sfx; save(); render(); if (S.g.sfx) sfx("tap"); break;
      case "tvib": S.g.vib = !S.g.vib; save(); render(); if (S.g.vib) buzz(20); break;
      case "ladderok": sit.cur.phase = sit.ladderNext || "ask"; if (sit.cur.phase === "teach") { var ak2 = autoGlossKey(BY[sit.cur.id]); if (ak2) sit.cur.gloss = ak2; } render(); window.scrollTo(0, 0); break;
      /* v34: skipping the rest of the Learn cards counts each one as read (same +2 XP as Got it), and goes straight to the questions. */
      case "skipteach": {
        var sk = 0;
        for (var skid in sit.items) { var skit = sit.items[skid]; if (sit.cur && skid === sit.cur.id) continue; if (!skit.taught && (!S.q[skid] || !S.q[skid].n || sit.level === 1)) { skit.taught = true; sk++; } }
        if (sk) addXP(2 * sk, sit);
        sit.skipTeach = true; save();
      }
      case "taught": sit.items[sit.cur.id].taught = true; addXP(2, sit); save(); sfx("tap"); sit.cur.phase = "ask"; render(); window.scrollTo(0, 0); flushFx(); break;
      case "next": nextItem(); window.scrollTo(0, 0); break;
      case "others": sit.cur.more = !sit.cur.more; render(); showAnswer(); break;
      case "quit": if (sit.done || confirm("Leave this round? Your answers are saved, but this round starts over.")) go("home"); break;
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
    else if (h === "road") { view = "road"; render(); }
    else if (h === "sit" && sit) { view = "sit"; render(); }
    else if (h === "mock" && mock) { view = "mock"; render(); }
    else if (h === "home" || h === "") { view = "home"; render(); }
  });

  /* ---------- boot ---------- */
  Promise.all([fetch("bank.json?v=36").then(function (r) { return r.json(); }), fetch("sets.json?v=36").then(function (r) { return r.json(); }),
    fetch("smart.json?v=36").then(function (r) { return r.json(); }).catch(function () { return { sets: [], questions: [] }; }),
    fetch("road.json?v=36").then(function (r) { return r.json(); }).catch(function () { return null; })])
    .then(function (res) {
      BANK = res[0]; SETS = res[1]; SMART = res[2].sets || [];
      BANK.forEach(function (q) { BY[q.id] = q; }); SETS.forEach(function (s) { SETBY[s.id] = s; });
      (res[2].questions || []).forEach(function (q) { BY[q.id] = q; }); SMART.forEach(function (s) { SETBY[s.id] = s; });
      ROAD = res[3] || null;
      var h = location.hash.replace("#", ""); view = h === "progress" ? "progress" : h === "road" ? "road" : "home";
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
  window.G1_DEV = { ask: function (id, lvl) { startSitting(lvl || 1, [id], "Test", null); if (sit && sit.cur) { sit.cur.phase = "ask"; sit.cur.gloss = null; render(); } }, mock: function () { startMock(); } };
})();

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
  function load() { try { var s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s && s.v === 1) return s; } catch (e) {} return fresh(); }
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
  function startSitting(lvl, ids, name, setId) {
    if (!ids.length) { toast("Nothing in this set right now"); return; }
    var order = lvl === 1 ? ids.slice() : shuffle(ids);
    sit = { level: lvl, name: name, setId: setId || null, ids: ids.slice(), queue: order, items: {}, cur: null, done: false, steps: 0 };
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
    save(); render();
  }
  function finishSitting() {
    sit.done = true;
    var missed = sit.ids.filter(function (id) { return sit.items[id].missedFirst; });
    if (sit.setId) { S.topics[sit.setId] = S.topics[sit.setId] || {}; S.topics[sit.setId][sit.level] = today(); }
    sit.summary = LEVELS[sit.level].short + " " + sit.name + ": " + sit.ids.length + " mastered, missed first try: " + (missed.length ? missed.map(function (id) { return code(BY[id]); }).join(", ") : "none");
    S.sittings.push({ date: today(), level: sit.level, set: sit.setId, name: sit.name, n: sit.ids.length, missed: missed, summary: sit.summary });
    if (S.sittings.length > 300) S.sittings = S.sittings.slice(-300);
    save(); render();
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

  function homeView() {
    var due = dueIds();
    var h = "<h1>G1 Tutor</h1><p>" + esc(goalLine()) + "</p>";
    h += '<div class="card"><h3>How to use this</h3><ol class="steps">' +
      "<li>Do each topic at Level 1 Learn.</li><li>Then do it again at Level 2 Practice.</li><li>Then Level 3 Check.</li>" +
      "<li>When every topic is done at Level 3, take Mocks until the readiness bar is full: " + READY_RUN + " in a row with 18+/20 in both sections.</li>" +
      "<li>Start each visit with Review if it shows up. Those are misses from earlier days.</li></ol>" +
      '<p class="muted small">Progress is saved on this phone, in this app only. It does not sync. After each set, tap Copy and send the summary line to Voiture.</p></div>';
    if (due.length) h += '<div class="card"><h3>Review first: ' + due.length + " due</h3><p class=\"muted small\">Questions you missed on earlier days. Up to 15 at a time, at the level picked below.</p>" +
      '<button class="btn primary block" data-act="review">Start review</button></div>';
    h += "<h2>Pick a level</h2><div class=\"seg\" role=\"group\" aria-label=\"Level\">";
    [1, 2, 3].forEach(function (l) { h += '<button type="button" data-level="' + l + '" class="' + (l === level ? "on" : "") + '">' + LEVELS[l].short + " " + LEVELS[l].name + "</button>"; });
    h += '</div><p class="muted small">' + esc(LEVELS[level].what) + "</p>";
    h += '<button class="set" data-act="weak"><span class="nm">Weak spots</span><span class="tag">' + weakIds().length + " questions</span></button>";
    var lastSec = "";
    SETS.forEach(function (st) {
      if (st.sec !== lastSec) { lastSec = st.sec; h += "<h2>" + (st.sec === "signs" ? "Signs, lights and markings" : "Rules of the road") + "</h2>"; }
      h += '<button class="set" data-set="' + st.id + '"><span class="nm">' + esc(st.name) + ' <span class="muted small">(' + st.qids.length + ")</span></span><span>" + setTags(st.id) + "</span></button>";
    });
    h += "<h2>Level 4 Mock</h2><div class=\"card\">" +
      "<p>20 sign questions and 20 rules questions, drawn at random. One at a time, no feedback until the end. Pass needs 16 of 20 (80%) in each section.</p>" +
      readinessHtml() + '<button class="btn primary block" data-act="mock">Start a mock</button></div>';
    h += '<div class="card small muted"><p>About the real test (from drivetest.ca): multiple choice, two or three sections such as signs and rules of the road, at least 80% total to pass, not timed, usually 20 to 30 minutes. The number of questions and a mark per section are not published; this mock uses 20 + 20 and 16 in each, which is stricter than 80% total.</p>' +
      "<p>8 questions are the official MTO sample questions word for word. All the others were written by Voiture in the handbook's wording, so they are practice, not real test questions. Sign pictures are the official handbook images.</p></div>";
    return h;
  }

  function sitView() {
    var total = sit.ids.length, m = masteredCount();
    var head = '<p class="muted small">' + LEVELS[sit.level].short + " " + LEVELS[sit.level].name + " · " + esc(sit.name) + "</p>" +
      "<p><b>" + m + " of " + total + " mastered</b></p>" + progressBar(m, total);
    if (sit.done) return head + endSitView();
    var c = sit.cur, q = BY[c.id], it = sit.items[c.id];
    var h = head;
    if (it.status === "learning" && (c.phase !== "feedback" || it.attempts > 1)) h += '<p class="tag">Coming back: get it right twice in a row (' + it.streak + " of 2)</p>";
    if (c.phase === "teach") {
      h += '<div class="card"><p class="muted small">Learn · ' + esc(q.topic) + "</p>" + signHtml(q) +
        "<h3>" + esc(q.img ? "What it means" : "The rule") + "</h3><p><b>" + esc(q.img && q.q === "What does this sign mean?" ? q.a : q.q + " " + q.a) + "</b></p>" +
        "<p>" + esc(q.why[0]) + "</p>" + '<div class="trick">Trick: ' + esc(q.trick) + "</div><p class=\"small\">" + srcLink(q) + "</p></div>" +
        '<div class="sticky-foot"><button class="btn primary block" data-act="taught">Got it. Quiz me</button></div>';
      return h;
    }
    h += signHtml(q) + '<p class="q">' + esc(q.q) + "</p>";
    var showWhy = c.phase === "feedback" && sit.level < 3;
    c.opts.forEach(function (o, i) {
      var cls = "opt";
      if (c.phase === "feedback") { if (o.ok) cls += " right"; else if (i === c.pick) cls += " wrong"; }
      var why = "";
      if (showWhy) why = '<span class="why">' + (o.ok ? "Right: " : i === c.pick ? "Your pick: " : "") + esc(o.w) + "</span>";
      h += '<button class="' + cls + '" data-opt="' + i + '"' + (c.phase === "feedback" ? " disabled" : "") + '><span class="k">' + "ABCD"[i] + "</span><span>" + esc(o.t) + why + "</span></button>";
    });
    if (c.phase === "feedback") {
      var ok = c.opts[c.pick].ok, right = c.opts.filter(function (o) { return o.ok; })[0];
      h += '<div class="fb ' + (ok ? "ok" : "no") + '">' + (ok ? "Right." : "Not quite. The answer is: " + esc(right.t)) + "</div>";
      if (sit.level === 3) h += "<p>" + esc(q.why[0]) + "</p>";
      else h += '<div class="trick">Trick: ' + esc(q.trick) + '</div><p class="small">' + srcLink(q) + "</p>";
      if (!ok) h += '<p class="muted small">This one comes back in a few questions.</p>';
      h += '<div class="sticky-foot"><button class="btn primary block" data-act="next">Next</button></div>';
    }
    return h;
  }
  function endSitView() {
    var missed = sit.ids.filter(function (id) { return sit.items[id].missedFirst; });
    var h = '<div class="card"><h2>Set done</h2><p>All ' + sit.ids.length + " mastered. " + (missed.length ? missed.length + " missed on the first try." : "No misses on the first try.") + "</p>" +
      '<p class="small muted">Send this line to Voiture so it can track your levels and weak spots:</p><textarea class="copy" readonly>' + esc(sit.summary) + "</textarea>" +
      '<div class="row"><button class="btn primary" data-act="copysit">Copy</button><button class="btn" data-act="again">Do it again</button><button class="btn" data-act="home">Back to topics</button></div></div>';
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
    h += '<div class="grid2">';
    [1, 2, 3].forEach(function (l) { var d = SETS.filter(function (s) { return topicDone(s.id, l); }).length; h += '<div class="stat"><span class="muted small">' + LEVELS[l].short + " " + LEVELS[l].name + "</span><b>" + d + "/" + n + "</b>" + progressBar(d, n) + "</div>"; });
    h += '<div class="stat"><span class="muted small">Reviews due</span><b>' + dueIds().length + "</b></div></div>";
    h += '<div class="card">' + readinessHtml() + "</div>";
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
    if (el.hasAttribute("data-set")) { var st = SETBY[el.getAttribute("data-set")]; startSitting(level, st.qids, st.name, st.id); window.scrollTo(0, 0); return; }
    if (el.hasAttribute("data-opt")) { answerSit(+el.getAttribute("data-opt")); return; }
    if (el.hasAttribute("data-mopt")) { mock.items[mock.i].pick = +el.getAttribute("data-mopt"); render(); return; }
    switch (a) {
      case "review": startSitting(level, dueIds().slice(0, 15), "Review", null); window.scrollTo(0, 0); break;
      case "weak": startSitting(level, weakIds(), "Weak spots", null); window.scrollTo(0, 0); break;
      case "taught": sit.items[sit.cur.id].taught = true; sit.cur.phase = "ask"; render(); window.scrollTo(0, 0); break;
      case "next": nextItem(); window.scrollTo(0, 0); break;
      case "again": startSitting(sit.level, sit.ids, sit.name, sit.setId); window.scrollTo(0, 0); break;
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
        try { var obj = JSON.parse(document.getElementById("restoreBox").value); if (!obj || obj.v !== 1 || !obj.q) throw 0; S = obj; save(); toast("Backup restored"); render(); }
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
  Promise.all([fetch("bank.json").then(function (r) { return r.json(); }), fetch("sets.json").then(function (r) { return r.json(); })])
    .then(function (res) {
      BANK = res[0]; SETS = res[1];
      BANK.forEach(function (q) { BY[q.id] = q; }); SETS.forEach(function (s) { SETBY[s.id] = s; });
      var h = location.hash.replace("#", ""); view = h === "progress" ? "progress" : "home";
      render(); window.G1_READY = true;
    })
    .catch(function () { app.innerHTML = '<p class="pad">Could not load the questions. Open the app once with internet so it can save itself for offline use.</p>'; });
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
  }
})();

/* G1 Tutor v35: Road Diagram SVG System (350x240, vertical driving UP, Saul visual spec). */
(function () {
  var W = 350, H = 240;
  var C = {
    verge: "#24382B",
    vergeN: "#15211A",
    gravel: "#4A4F55",
    sidewalk: "#5A6069",
    curb: "#9AA1AA",
    asphalt: "#33383F",
    asphaltTop: "#383D45",
    asphaltBot: "#2F343B",
    white: "#F4F5F7",
    yel: "#F5C518",
    you: "#4C8DFF",
    car1: "#C9CED6",
    car2: "#7C8592",
    ok: "#2FBF71",
    wrong: "#FF5A5F",
    rail: "#8A9099"
  };

  function g(x, y, r, body, cls) {
    return '<g' + (cls ? ' class="' + cls + '"' : '') + ' transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')' + (r ? ' rotate(' + r + ')' : '') + '">' + body + '</g>';
  }
  function rect(x, y, w, h, f, extra) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + f + '"' + (extra || '') + '/>';
  }
  function line(x1, y1, x2, y2, s, w, dash, cls) {
    return '<line' + (cls ? ' class="' + cls + '"' : '') + ' x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + s + '" stroke-width="' + (w || 3) + '" stroke-linecap="butt"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>';
  }
  function pill(x, y, text, anchor) {
    var s = String(text || '');
    var pw = Math.max(30, Math.round(s.length * 4.9 + 10));
    var px = anchor === 'start' ? x : anchor === 'end' ? x - pw : x - pw / 2;
    if (px < 6) px = 6;
    if (px + pw > W - 6) px = W - 6 - pw;
    var py = y - 9;
    if (py < 4) py = 4;
    if (py + 18 > H - 4) py = H - 22;
    return '<g class="sc-pill">' +
      '<rect x="' + px.toFixed(1) + '" y="' + py.toFixed(1) + '" width="' + pw + '" height="18" rx="6" fill="rgba(11,13,16,.86)"/>' +
      '<text x="' + (px + pw / 2).toFixed(1) + '" y="' + (py + 12.5).toFixed(1) + '" font-size="9.5" font-family="system-ui,-apple-system,sans-serif" font-weight="700" fill="#F2F4F7" text-anchor="middle">' + s + '</text>' +
    '</g>';
  }
  function leader(x1, y1, x2, y2) {
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="rgba(244,245,247,.5)" stroke-width="1"/>';
  }
  function defs() {
    return '<defs>' +
      '<linearGradient id="asph" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="' + C.asphaltTop + '"/><stop offset="100%" stop-color="' + C.asphaltBot + '"/></linearGradient>' +
      '<filter id="vsh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="2" stdDeviation="1.6" flood-color="#000" flood-opacity=".45"/></filter>' +
      '<pattern id="hovHatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="10" stroke="#F4F5F7" stroke-width="2" stroke-opacity=".9"/></pattern>' +
    '</defs>';
  }

  /* ---------- Vehicles (top-down, FRONT = UP / -Y) ---------- */
  function carShape(col, isYou, sig) {
    var body = '<g filter="url(#vsh)">';
    if (isYou) {
      body += '<circle class="sc-pulse" cx="0" cy="0" r="30" fill="none" stroke="#4C8DFF" stroke-width="2" opacity=".35"/>';
    }
    /* side mirrors */
    body += rect(-16, -9, 3, 4, col, ' rx="1"') + rect(13, -9, 3, 4, col, ' rx="1"');
    /* main body 26x46 */
    body += rect(-13, -23, 26, 46, col, ' rx="7"' + (isYou ? ' stroke="#F4F5F7" stroke-width="2"' : ''));
    /* windshield (top 30%) */
    body += '<polygon points="-10,-13 10,-13 8,-3 -8,-3" fill="#0D1726" opacity=".9"/>';
    /* rear window (bottom 15%) */
    body += '<polygon points="-8,11 8,11 9,18 -9,18" fill="#0D1726" opacity=".85"/>';
    /* headlights 5x3 #FFF2C2 */
    body += rect(-10, -23, 5, 3, '#FFF2C2', ' rx="1"') + rect(5, -23, 5, 3, '#FFF2C2', ' rx="1"');
    /* taillights 5x3 #FF4D4D */
    body += rect(-10, 20, 5, 3, '#FF4D4D', ' rx="1"') + rect(5, 20, 5, 3, '#FF4D4D', ' rx="1"');
    if (sig === 'l') {
      body += '<circle class="sc-blink" cx="-13" cy="-20" r="3.5" fill="#FFB020"/><circle class="sc-blink" cx="-13" cy="20" r="3.5" fill="#FFB020"/>';
    } else if (sig === 'r') {
      body += '<circle class="sc-blink" cx="13" cy="-20" r="3.5" fill="#FFB020"/><circle class="sc-blink" cx="13" cy="20" r="3.5" fill="#FFB020"/>';
    }
    body += '</g>';
    return body;
  }


  /* Hill-parking car with clearly visible protruding front tires rotated by turnDeg */
  function wheelCar(col, isYou, turnDeg) {
    var t = turnDeg || 0;
    var body = '<g filter="url(#vsh)">';
    if (isYou) body += '<circle class="sc-pulse" cx="0" cy="0" r="30" fill="none" stroke="#4C8DFF" stroke-width="2" opacity=".35"/>';
    body += '<g transform="translate(-13 -13) rotate(' + t + ')">' + rect(-3.5, -6, 6, 12, '#0B0D10', ' rx="2" stroke="#F4F5F7" stroke-width="1.2"') + '</g>';
    body += '<g transform="translate(13 -13) rotate(' + t + ')">' + rect(-2.5, -6, 6, 12, '#0B0D10', ' rx="2" stroke="#F4F5F7" stroke-width="1.2"') + '</g>';
    body += rect(-15, 7, 4, 11, '#0B0D10', ' rx="1.5"') + rect(11, 7, 4, 11, '#0B0D10', ' rx="1.5"');
    body += rect(-12, -23, 24, 46, col, ' rx="7"' + (isYou ? ' stroke="#F4F5F7" stroke-width="2"' : ''));
    body += '<polygon points="-9,-13 9,-13 7,-3 -7,-3" fill="#0D1726" opacity=".9"/>';
    body += '<polygon points="-7,11 7,11 8,18 -8,18" fill="#0D1726" opacity=".85"/>';
    body += rect(-9, -23, 4.5, 3, '#FFF2C2', ' rx="1"') + rect(4.5, -23, 4.5, 3, '#FFF2C2', ' rx="1"');
    body += rect(-9, 20, 4.5, 3, '#FF4D4D', ' rx="1"') + rect(4.5, 20, 4.5, 3, '#FF4D4D', ' rx="1"');
    return body + '</g>';
  }

  var V = {
    you: function (a) { return carShape(C.you, true, a); },
    car: function (a) { return carShape(a === '2' ? C.car2 : C.car1, false, a === 'l' || a === 'r' ? a : ''); },
    red: function () { return carShape('#D9534F', false); },
    truck: function (sig) {
      var s = '<g filter="url(#vsh)">' +
        rect(-15, -43, 30, 22, '#C84B31', ' rx="5"') +
        '<polygon points="-12,-38 12,-38 10,-30 -10,-30" fill="#0D1726" opacity=".9"/>' +
        rect(-12, -43, 5, 3, '#FFF2C2', ' rx="1"') + rect(7, -43, 5, 3, '#FFF2C2', ' rx="1"') +
        rect(-15, -19, 30, 60, '#DDE1E6', ' rx="3" stroke="#9AA1AA" stroke-width="1"') +
        rect(-12, 38, 5, 3, '#FF4D4D', ' rx="1"') + rect(7, 38, 5, 3, '#FF4D4D', ' rx="1"');
      if (sig === 'r') {
        s += '<circle class="sc-blink" cx="16" cy="-40" r="6" fill="#FFB020" opacity=".45"/><circle class="sc-blink" cx="16" cy="-40" r="3.5" fill="#FFB020"/>' +
             '<circle class="sc-blink" cx="16" cy="39" r="5" fill="#FFB020" opacity=".4"/><circle class="sc-blink" cx="16" cy="39" r="3.2" fill="#FFB020"/>';
      } else if (sig === 'l') {
        s += '<circle class="sc-blink" cx="-16" cy="-40" r="6" fill="#FFB020" opacity=".45"/><circle class="sc-blink" cx="-16" cy="-40" r="3.5" fill="#FFB020"/>' +
             '<circle class="sc-blink" cx="-16" cy="39" r="5" fill="#FFB020" opacity=".4"/><circle class="sc-blink" cx="-16" cy="39" r="3.2" fill="#FFB020"/>';
      }
      return s + '</g>';
    },
    bus: function (sig) {
      var s = '<g filter="url(#vsh)">' +
        rect(-15, -48, 30, 96, '#F2F4F7', ' rx="6" stroke="#9AA1AA" stroke-width="1"') +
        rect(-15, -36, 3, 72, '#1E242D') + rect(12, -36, 3, 72, '#1E242D') +
        rect(-11, -44, 22, 8, '#0D1726', ' rx="2"') +
        rect(-12, -48, 5, 3, '#FFF2C2', ' rx="1"') + rect(7, -48, 5, 3, '#FFF2C2', ' rx="1"') +
        rect(-12, 45, 5, 3, '#FF4D4D', ' rx="1"') + rect(7, 45, 5, 3, '#FF4D4D', ' rx="1"');
      if (sig === 'l') {
        s += '<circle class="sc-blink" cx="-16" cy="-42" r="7" fill="#FFB020" opacity=".45"/><circle class="sc-blink" cx="-16" cy="-42" r="3.8" fill="#FFB020"/>' +
             '<circle class="sc-blink" cx="-16" cy="42" r="6" fill="#FFB020" opacity=".4"/><circle class="sc-blink" cx="-16" cy="42" r="3.5" fill="#FFB020"/>';
      } else if (sig === 'r') {
        s += '<circle class="sc-blink" cx="16" cy="-42" r="7" fill="#FFB020" opacity=".45"/><circle class="sc-blink" cx="16" cy="-42" r="3.8" fill="#FFB020"/>' +
             '<circle class="sc-blink" cx="16" cy="42" r="6" fill="#FFB020" opacity=".4"/><circle class="sc-blink" cx="16" cy="42" r="3.5" fill="#FFB020"/>';
      }
      return s + '</g>';
    },
    sbus: function (a) {
      var fl = a === 'r' ? '#FF3B30' : a === 'y' ? '#FFB020' : '#7A5A00';
      return '<g filter="url(#vsh)">' +
        rect(-15, -42, 30, 84, '#E8A817', ' rx="6" stroke="#7A5A00" stroke-width="1"') +
        rect(-11, -38, 22, 8, '#0D1726', ' rx="2"') +
        '<circle class="' + (a ? 'sc-blink' : '') + '" cx="-10" cy="-42" r="3" fill="' + fl + '"/>' +
        '<circle class="' + (a ? 'sc-blink' : '') + '" cx="10" cy="-42" r="3" fill="' + fl + '"/>' +
        '<circle class="' + (a ? 'sc-blink' : '') + '" cx="-10" cy="42" r="3" fill="' + fl + '"/>' +
        '<circle class="' + (a ? 'sc-blink' : '') + '" cx="10" cy="42" r="3" fill="' + fl + '"/>' +
        (a === 'r' ? rect(-22, -20, 7, 14, '#FF3B30', ' rx="2"') : '') +
      '</g>';
    },
    street: function () {
      return '<g filter="url(#vsh)">' +
        rect(-17, -62, 34, 124, '#DA291C', ' rx="11"') +
        /* 6px white band along each side */
        rect(-17, -46, 6, 92, '#F4F5F7', ' rx="1"') +
        rect(11, -46, 6, 92, '#F4F5F7', ' rx="1"') +
        /* dark windshields both ends */
        rect(-11, -56, 22, 10, '#0D1726', ' rx="4"') +
        rect(-11, 46, 22, 10, '#0D1726', ' rx="4"') +
        /* pantograph on roof */
        line(-9, -8, 9, -8, '#1A1A1A', 2) + line(0, -16, 0, 8, '#1A1A1A', 2) +
        /* right-side passenger doors */
        rect(15, -24, 3, 14, '#0D1726') + rect(15, 16, 3, 14, '#0D1726') +
      '</g>';
    },
    moto: function (a) {
      var m = '<g filter="url(#vsh)">' +
        rect(-3, -15, 6, 8, '#1A1A1A', ' rx="2"') +
        rect(-3, 7, 6, 8, '#1A1A1A', ' rx="2"') +
        rect(-6, -12, 12, 24, '#C9CED6', ' rx="5"') +
        line(-9, -7, 9, -7, '#1A1A1A', 2.2) +
        '<circle cx="0" cy="-15" r="2.5" fill="#FFF2C2"/>' +
        '<circle cx="0" cy="0" r="5" fill="#1A1A1A" stroke="#F4F5F7" stroke-width="1"/>';
      if (a === 's') {
        m += '<circle class="sc-blink" cx="-9" cy="-12" r="5" fill="#FFB020" opacity=".45"/>' +
             '<circle class="sc-blink" cx="-9" cy="-12" r="3" fill="#FFB020"/>' +
             '<circle class="sc-blink" cx="-8" cy="12" r="3" fill="#FFB020"/>';
      }
      return m + '</g>';
    },
    pol: function () {
      return carShape('#1F2937', false) +
        '<rect class="sc-em1" x="-7" y="-2" width="7" height="4" rx="1" fill="#FF3B30"/>' +
        '<rect class="sc-em2" x="0" y="-2" width="7" height="4" rx="1" fill="#2F7BFF"/>';
    },
    amb: function () {
      return '<g filter="url(#vsh)">' +
        rect(-14, -26, 28, 52, '#F4F5F7', ' rx="6" stroke="#9AA1AA" stroke-width="1"') +
        rect(-10, -20, 20, 8, '#0D1726', ' rx="2"') +
        rect(-2.5, -4, 5, 16, '#DA291C') + rect(-8, 1.5, 16, 5, '#DA291C') +
        '<rect class="sc-em1" x="-7" y="-25" width="7" height="4" rx="1" fill="#FF3B30"/>' +
        '<rect class="sc-em2" x="0" y="-25" width="7" height="4" rx="1" fill="#2F7BFF"/>' +
      '</g>';
    },
    fire: function () {
      return '<g filter="url(#vsh)">' +
        rect(-15, -34, 30, 68, '#DA291C', ' rx="6"') +
        rect(-11, -28, 22, 8, '#0D1726', ' rx="2"') +
        rect(-3, -14, 6, 42, '#DDE1E6', ' rx="1"') +
        '<rect class="sc-em1" x="-7" y="-33" width="7" height="4" rx="1" fill="#FF3B30"/>' +
        '<rect class="sc-em2" x="0" y="-33" width="7" height="4" rx="1" fill="#2F7BFF"/>' +
      '</g>';
    },
    plow: function () {
      return '<g filter="url(#vsh)">' +
        rect(-15, -24, 30, 48, '#E07A16', ' rx="5"') +
        '<polygon points="-22,-24 22,-31 22,-25 -22,-18" fill="#9AA1AA"/>' +
        '<rect class="sc-em2" x="-7" y="-6" width="14" height="4" rx="1" fill="#2F7BFF"/>' +
      '</g>';
    },
    tow: function () {
      return '<g filter="url(#vsh)">' +
        rect(-14, -24, 28, 48, '#5A6069', ' rx="5"') +
        rect(-10, -18, 20, 7, '#0D1726', ' rx="2"') +
        '<rect class="sc-blink" x="-7" y="-4" width="14" height="4" rx="1" fill="#FFB020"/>' +
      '</g>';
    },
    bike: function () {
      return '<g filter="url(#vsh)">' +
        rect(-1.8, -15, 3.6, 9, '#11161D', ' rx="1.5"') +
        rect(-1.8, 6, 3.6, 9, '#11161D', ' rx="1.5"') +
        line(0, -10, 0, 10, '#2FBF71', 2.4) +
        line(-7.5, -6.5, 7.5, -6.5, '#E5E7EB', 2.2) +
        '<ellipse cx="0" cy="1" rx="6.5" ry="4.2" fill="#1E293B" stroke="#94A3B8" stroke-width="1"/>' +
        '<circle cx="0" cy="-1" r="4.3" fill="#2FBF71" stroke="#F4F5F7" stroke-width="1.3"/>' +
      '</g>';
    },
    ped: function () {
      return '<circle cx="0" cy="0" r="6.5" fill="#9B6BFF" stroke="#F4F5F7" stroke-width="1.5"/>';
    },
    chair: function () {
      return '<circle cx="0" cy="0" r="8" fill="#4C8DFF" stroke="#F4F5F7" stroke-width="1.5"/><text x="0" y="3.5" font-size="9" text-anchor="middle" fill="#fff">♿</text>';
    },
    deer: function () {
      return '<ellipse cx="0" cy="0" rx="6" ry="12" fill="#8B5A2B"/><circle cx="0" cy="-12" r="4" fill="#8B5A2B"/>';
    },
    buggy: function () {
      return '<g filter="url(#vsh)"><ellipse cx="0" cy="-16" rx="4.5" ry="9" fill="#6B4423"/>' + rect(-10, -4, 20, 22, '#1E222A', ' rx="3" stroke="#9AA1AA" stroke-width="1"') + '</g>';
    },
    train: function () {
      return rect(-14, -60, 28, 120, '#3B4A5A', ' rx="4"') + rect(-11, -56, 22, 10, '#F5C518');
    },
    farm: function () {
      return rect(-12, -18, 24, 34, '#2E7D32', ' rx="4"') + '<polygon points="-8,18 8,18 0,30" fill="#FF6A00" stroke="#DA291C" stroke-width="1.5"/>';
    },
    trailer: function () {
      return carShape(C.you, true) + line(0, 23, 0, 32, '#1A1A1A', 3) + rect(-13, 32, 26, 36, '#DDE1E6', ' rx="3" stroke="#9AA1AA" stroke-width="1"');
    },
    eyes: function () {
      return '<circle cx="-4" cy="0" r="2.5" fill="#FFF2C2"/><circle cx="4" cy="0" r="2.5" fill="#FFF2C2"/>';
    }
  };

  /* ---------- small marks ---------- */
  function light(x, y, st) {
    var c = function (k, col) {
      var on = st === col[0] || (st === 'fy' && col[0] === 'y') || (st === 'fr' && col[0] === 'r');
      return '<circle' + (on && (st === 'fy' || st === 'fr') ? ' class="sc-blink"' : '') + ' cx="0" cy="' + k + '" r="4.5" fill="' + (on ? col[1] : '#2A2F38') + '"/>';
    };
    return g(x, y, 0, rect(-8, -19, 16, 38, '#0B0D10', ' rx="4" stroke="#2A2F38" stroke-width="1"') + c(-11, ['r', '#FF5A5F']) + c(0, ['y', '#F5C518']) + c(11, ['g', '#2FBF71']));
  }
  function stopSign(x, y) {
    return g(x, y, 0, '<polygon points="-5,-11 5,-11 11,-5 11,5 5,11 -5,11 -11,5 -11,-5" fill="#DA291C" stroke="#F4F5F7" stroke-width="1.5"/><text x="0" y="3" font-size="6" text-anchor="middle" fill="#F4F5F7" font-weight="800" font-family="system-ui">STOP</text>');
  }
  function hyd(x, y) {
    return g(x, y, 0, '<circle r="6" fill="#DA291C" stroke="#F4F5F7" stroke-width="1.5"/><circle r="2" fill="#F4F5F7"/>');
  }
  function xmark(x, y) {
    return g(x, y, 0, '<circle r="11" fill="#FF5A5F" stroke="#0B0D10" stroke-width="1.5"/>' + line(-4.5, -4.5, 4.5, 4.5, '#F4F5F7', 2.6) + line(4.5, -4.5, -4.5, 4.5, '#F4F5F7', 2.6));
  }
  function checkMark(x, y) {
    return g(x, y, 0, '<circle r="11" fill="#2FBF71" stroke="#0B0D10" stroke-width="1.5"/><path d="M-4.5 0 L-1 3.5 L5 -4" fill="none" stroke="#F4F5F7" stroke-width="2.6" stroke-linecap="round"/>');
  }
  function distMark(x1, y1, x2, y2, label) {
    var mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    return line(x1, y1, x2, y2, '#F4F5F7', 2, '5 4') +
      '<circle cx="' + x1 + '" cy="' + y1 + '" r="3" fill="#F4F5F7"/><circle cx="' + x2 + '" cy="' + y2 + '" r="3" fill="#F4F5F7"/>' +
      pill(mx, my, label);
  }
  function trailPath(d, isPost) {
    if (!isPost) return '';
    return '<path class="sc-trail" d="' + d + '" fill="none" stroke="#2FBF71" stroke-width="2.5" stroke-dasharray="4 5" stroke-linecap="round"/>';
  }
  function dirArrow(x, y, up) {
    var d = up ? -1 : 1;
    return '<g opacity=".55">' + line(x, y - 9 * d, x, y + 6 * d, '#F4F5F7', 2) +
      '<polygon points="' + x + ',' + (y + 11 * d) + ' ' + (x - 4.5) + ',' + (y + 4 * d) + ' ' + (x + 4.5) + ',' + (y + 4 * d) + '" fill="#F4F5F7"/></g>';
  }
  function hovDiamond(cx, cy) {
    return '<polygon points="' + cx + ',' + (cy - 11) + ' ' + (cx + 7) + ',' + cy + ' ' + cx + ',' + (cy + 11) + ' ' + (cx - 7) + ',' + cy + '" fill="none" stroke="#F4F5F7" stroke-width="2.5"/>';
  }
  function crosswalk(x, y, w, h, verticalBars) {
    var o = '';
    if (verticalBars) {
      for (var i = x + 4; i < x + w - 4; i += 12) o += rect(i, y, 6, h, C.white, ' opacity=".9"');
    } else {
      for (var j = y + 4; j < y + h - 4; j += 12) o += rect(x, j, w, 6, C.white, ' opacity=".9"');
    }
    return o;
  }

  /* v43: SVG path-following actor helper. Every V.* vehicle faces UP (0,-1) at rot=0,
     so tangent+90deg aligns the vehicle nose along any curved or straight SVG path. */
  function pathStart(d) {
    var m = /M\s*([-\d.]+)[,\s]+([-\d.]+)/.exec(d);
    return m ? [parseFloat(m[1]), parseFloat(m[2])] : [0, 0];
  }
  function pathMove(inner, d, opt) {
    opt = opt || {};
    var p0 = pathStart(d);
    var dur = opt.dur || 1150;
    var delay = opt.delay || 0;
    var orient = opt.orient || 'auto';
    var loop = opt.loop ? '1' : '0';
    var initRot = opt.initRot != null ? opt.initRot : (orient.indexOf('fixed:') === 0 ? (parseFloat(orient.slice(6)) || 0) : 0);
    return '<g class="sc-path-actor" data-path="' + d + '" data-dur="' + dur + '" data-delay="' + delay + '" data-orient="' + orient + '" data-loop="' + loop + '" transform="translate(' + p0[0] + ' ' + p0[1] + ') rotate(' + initRot + ')">' + inner + '</g>';
  }

  /* ---------- Bespoke Flagship Vertical Scenes (v:name) ---------- */
  function bespoke(name, rev) {
    var o = defs();
    var hasMove = false;
    switch (name) {
      case "hov_buffer": {
        hasMove = true;
        /* HOV 56..124 (68px), Buffer 124..140 (16px), Reg1 140..222 (82px), Reg2 222..290 (68px) */
        o += rect(0, 0, W, H, C.verge);
        o += rect(46, 0, 10, H, C.gravel) + rect(290, 0, 10, H, C.gravel);
        o += rect(56, 0, 234, H, 'url(#asph)');
        o += line(56, 0, 56, H, C.white, 3) + line(290, 0, 290, H, C.white, 3);
        o += line(222, 0, 222, H, C.white, 3, '16 24', 'sc-dash');
        /* HOV Striped Buffer (x=124..140): solid below y=74, dashed transfer opening above y=74 */
        o += rect(124, 74, 16, H - 74, 'url(#hovHatch)');
        o += line(124, 74, 124, H, C.white, 3) + line(140, 74, 140, H, C.white, 3);
        o += line(132, 0, 132, 70, C.white, 3, '10 10', 'sc-dash');
        /* White HOV diamonds in far-left lane (centre x=90) */
        o += hovDiamond(90, 52) + hovDiamond(90, 190);
        /* Other traffic placed cleanly below the top merge zone so YOU merges into an open gap */
        o += '<g class="sc-drift-down">' + g(181, 152, 0, V.car()) + g(256, 98, 0, V.car('2')) + '</g>';
        if (rev) {
          var hovD = 'M 90 166 L 90 92 C 90 50 181 60 181 22';
          o += trailPath(hovD, true);
          o += xmark(132, 132);
          o += pathMove(V.you('r'), hovD, { dur: 1250 });
        } else {
          o += g(90, 140, 0, V.you());
          o += pill(24, 140, 'YOU') + leader(40, 140, 72, 140);
        }
        o += pill(90, 224, 'HOV');
        o += pill(181, 224, 'Striped buffer') + leader(144, 224, 136, 214);
        break;
      }

      case "fw_farleft": {
        hasMove = true;
        o += rect(0, 0, W, H, C.verge);
        o += rect(50, 0, 10, H, C.gravel) + rect(288, 0, 10, H, C.gravel);
        o += rect(60, 0, 228, H, 'url(#asph)');
        o += line(60, 0, 60, H, C.white, 3) + line(288, 0, 288, H, C.white, 3);
        o += line(136, 0, 136, H, C.white, 3, '16 24', 'sc-dash');
        o += line(212, 0, 212, H, C.white, 3, '16 24', 'sc-dash');
        o += dirArrow(98, 26, true) + dirArrow(174, 26, true) + dirArrow(250, 26, true);
        o += '<g class="sc-drift-down">' + g(250, 92, 0, V.car()) + '</g>';
        if (rev) {
          var fwD = 'M 174 166 C 174 136 98 138 98 108 L 98 78 C 98 52 174 52 174 26';
          o += trailPath(fwD, true);
          o += pathMove(V.you('l'), fwD, { dur: 1450 });
        } else {
          o += g(174, 154, 0, V.you());
          o += pill(98, 154, 'YOU') + leader(116, 154, 158, 154);
        }
        o += pill(98, 224, 'Far left lane');
        break;
      }

      case "tram_pass":
      case "tram_right": {
        hasMove = true;
        /* Two-way city street: sidewalks + curbs BOTH sides, NEVER grass! */
        /* 4 lanes x 60px = 240px -> x=55..295. Sidewalks 0..55 & 295..350 */
        o += rect(0, 0, W, H, C.sidewalk);
        o += rect(55, 0, 240, H, 'url(#asph)');
        o += line(55, 0, 55, H, C.curb, 3) + line(295, 0, 295, H, C.curb, 3);
        /* Double solid yellow centre line (two 3px lines, 4px gap) */
        o += line(173, 0, 173, H, C.yel, 3) + line(177, 0, 177, H, C.yel, 3);
        /* White dashed lane lines */
        o += line(115, 0, 115, H, C.white, 3, '16 24', 'sc-dash');
        o += line(235, 0, 235, H, C.white, 3, '16 24', 'sc-dash');
        /* Streetcar tracks in both inner lanes (x=145 and x=205, 2px rails 8px apart) */
        o += line(141, 0, 141, H, C.rail, 2) + line(149, 0, 149, H, C.rail, 2);
        o += line(201, 0, 201, H, C.rail, 2) + line(209, 0, 209, H, C.rail, 2);
        /* Direction arrows */
        o += dirArrow(85, 30, false) + dirArrow(265, 30, true);
        /* Oncoming car going DOWN on left side of yellow line */
        o += '<g class="sc-drift-down-fast">' + g(145, 68, 180, V.car('2')) + '</g>';
        /* TTC red streetcar on your tracks */
        o += g(205, 96, 0, V.street());
        if (rev) {
          var tramD = 'M 205 196 C 205 166 265 168 265 136 L 265 44';
          o += trailPath(tramD, true);
          o += pathMove(V.you('r'), tramD, { dur: 1300 });
        } else {
          o += g(205, 196, 0, V.you());
          o += pill(265, 196, 'YOU') + leader(246, 196, 222, 196);
        }
        /* Labels: strictly inside their 60px lanes */
        o += pill(85, 224, 'Oncoming');
        o += pill(265, 224, 'Curb lane');
        break;
      }

      case "moto_left": {
        hasMove = true;
        /* City 4-way intersection: sidewalks + curbs, NO grass! */
        o += rect(0, 0, W, H, C.sidewalk);
        o += rect(115, 0, 120, H, 'url(#asph)');
        o += rect(0, 62, W, 116, 'url(#asph)');
        /* Curbs around corners */
        o += line(115, 0, 115, 62, C.curb, 3) + line(235, 0, 235, 62, C.curb, 3);
        o += line(115, 178, 115, H, C.curb, 3) + line(235, 178, 235, H, C.curb, 3);
        o += line(0, 62, 115, 62, C.curb, 3) + line(235, 62, W, 62, C.curb, 3);
        o += line(0, 178, 115, 178, C.curb, 3) + line(235, 178, W, 178, C.curb, 3);
        /* Double yellow centre lines */
        o += line(173, 0, 173, 56, C.yel, 3) + line(177, 0, 177, 56, C.yel, 3);
        o += line(173, 184, 173, H, C.yel, 3) + line(177, 184, 177, H, C.yel, 3);
        o += line(0, 118, 108, 118, C.yel, 3) + line(0, 122, 108, 122, C.yel, 3);
        o += line(242, 118, W, 118, C.yel, 3) + line(242, 122, W, 122, C.yel, 3);
        /* Crosswalks & stop line */
        o += crosswalk(118, 164, 114, 12, true) + crosswalk(118, 48, 114, 12, true);
        o += line(178, 182, 233, 182, C.white, 4);
        /* Oncoming motorcycle facing DOWN on clean dark asphalt clear of crosswalk bars */
        if (rev) {
          var mlD = 'M 145 84 L 145 206';
          o += trailPath(mlD, true);
          o += pathMove(V.moto('s'), mlD, { dur: 1150, initRot: 180 });
          o += g(205, 211, 0, V.you('l'));
          o += checkMark(205, 164);
        } else {
          o += '<g class="sc-drift-down-slow">' + g(145, 84, 180, V.moto('s')) + '</g>';
          o += g(205, 211, 0, V.you('l'));
        }
        /* Labels */
        o += pill(54, 84, 'Signal blinking') + leader(96, 84, 132, 84);
        o += pill(292, 211, 'YOU') + leader(272, 211, 222, 211);
        break;
      }

      case "fw_truck": {
        hasMove = true;
        o += rect(0, 0, W, H, C.verge);
        o += rect(75, 0, 10, H, C.gravel) + rect(265, 0, 10, H, C.gravel);
        o += rect(85, 0, 180, H, 'url(#asph)');
        o += line(85, 0, 85, H, C.white, 3) + line(265, 0, 265, H, C.white, 3);
        o += line(145, 0, 145, H, C.white, 3, '16 24', 'sc-dash');
        o += line(205, 0, 205, H, C.white, 3, '16 24', 'sc-dash');
        o += g(175, 178, 0, V.truck());
        if (rev) {
          var fwtD = 'M 175 104 C 175 74 235 76 235 44';
          o += trailPath(fwtD, true);
          o += pathMove(V.you('r'), fwtD, { dur: 1150 });
        } else {
          o += g(175, 88, 0, V.you());
          o += pill(314, 88, 'YOU') + leader(296, 88, 192, 88);
        }
        o += pill(115, 224, 'No trucks');
        break;
      }

      case "fw_shoulder": {
        o += rect(0, 0, W, H, C.verge);
        o += rect(65, 0, 10, H, C.gravel);
        o += rect(75, 0, 180, H, 'url(#asph)');
        /* Wide paved shoulder on right: x=255..295 */
        o += rect(255, 0, 40, H, '#3E434B');
        o += rect(295, 0, 10, H, C.gravel);
        o += line(75, 0, 75, H, C.white, 3) + line(255, 0, 255, H, C.white, 3);
        o += line(135, 0, 135, H, C.white, 3, '16 24', 'sc-dash');
        o += line(195, 0, 195, H, C.white, 3, '16 24', 'sc-dash');
        /* Jammed traffic in main lanes */
        o += g(105, 70, 0, V.car()) + g(105, 150, 0, V.car('2'));
        o += g(165, 58, 0, V.car('2')) + g(165, 136, 0, V.you());
        o += g(225, 82, 0, V.car()) + g(225, 162, 0, V.car('2'));
        /* Ambulance using shoulder */
        o += '<g class="sc-drift-up">' + g(275, 170, 0, V.amb()) + '</g>';
        o += pill(275, 224, 'Shoulder');
        o += pill(38, 136, 'YOU') + leader(58, 136, 148, 136);
        break;
      }

      case "fw_plows": {
        o += rect(0, 0, W, H, '#2A3540');
        o += rect(75, 0, 10, H, C.gravel) + rect(265, 0, 10, H, C.gravel);
        o += rect(85, 0, 180, H, '#3A424D');
        o += line(85, 0, 85, H, C.white, 3) + line(265, 0, 265, H, C.white, 3);
        o += line(145, 0, 145, H, C.white, 3, '16 24', 'sc-dash');
        o += line(205, 0, 205, H, C.white, 3, '16 24', 'sc-dash');
        /* Staggered snow plows */
        o += g(115, 58, 0, V.plow()) + g(175, 92, 0, V.plow()) + g(235, 126, 0, V.plow());
        o += g(175, 196, 0, V.you());
        if (rev) o += xmark(145, 118) + xmark(205, 150);
        o += pill(298, 196, 'YOU') + leader(278, 196, 192, 196);
        break;
      }

      case "fw_trouble": {
        o += rect(0, 0, W, H, C.verge);
        o += rect(65, 0, 10, H, C.gravel);
        o += rect(75, 0, 180, H, 'url(#asph)');
        o += rect(255, 0, 44, H, '#3E434B');
        o += line(75, 0, 75, H, C.white, 3) + line(255, 0, 255, H, C.white, 3);
        o += line(135, 0, 135, H, C.white, 3, '16 24', 'sc-dash');
        o += line(195, 0, 195, H, C.white, 3, '16 24', 'sc-dash');
        o += '<g class="sc-drift-up">' + g(165, 140, 0, V.car()) + g(225, 76, 0, V.car('2')) + '</g>';
        o += g(277, 132, 0, V.you('l'));
        o += pill(277, 224, 'Shoulder');
        o += pill(316, 132, 'YOU');
        break;
      }

      case "oneway_amb": {
        hasMove = true;
        o += rect(0, 0, W, H, C.sidewalk);
        o += rect(85, 0, 180, H, 'url(#asph)');
        o += line(85, 0, 85, H, C.curb, 3) + line(265, 0, 265, H, C.curb, 3);
        o += line(145, 0, 145, H, C.white, 3, '16 24', 'sc-dash');
        o += line(205, 0, 205, H, C.white, 3, '16 24', 'sc-dash');
        o += dirArrow(115, 24, true) + dirArrow(175, 24, true) + dirArrow(235, 24, true);
        o += '<g class="sc-drift-up">' + g(175, 192, 0, V.amb()) + '</g>';
        if (rev) {
          var owaD = 'M 115 124 C 115 94 96 92 96 58';
          o += trailPath(owaD, true);
          o += pathMove(V.you('l'), owaD, { dur: 1100 });
        } else {
          o += g(115, 112, 0, V.you());
          o += pill(42, 112, 'YOU') + leader(60, 112, 98, 112);
        }
        o += pill(175, 224, 'One-way');
        break;
      }

      case "truck_wide": {
        hasMove = true;
        /* City 4-way intersection: sidewalks + curbs, ZERO grass! */
        o += rect(0, 0, W, H, C.sidewalk);
        o += rect(105, 0, 140, H, 'url(#asph)');
        o += rect(0, 48, W, 94, 'url(#asph)');
        /* Curbs around all 4 corners */
        o += line(105, 0, 105, 48, C.curb, 3) + line(245, 0, 245, 48, C.curb, 3);
        o += line(105, 142, 105, H, C.curb, 3) + line(245, 142, 245, H, C.curb, 3);
        o += line(0, 48, 105, 48, C.curb, 3) + line(245, 48, W, 48, C.curb, 3);
        o += line(0, 142, 105, 142, C.curb, 3) + line(245, 142, W, 142, C.curb, 3);
        /* Double yellow centre lines */
        o += line(173, 0, 173, 44, C.yel, 3) + line(177, 0, 177, 44, C.yel, 3);
        o += line(173, 148, 173, H, C.yel, 3) + line(177, 148, 177, H, C.yel, 3);
        o += line(0, 93, 98, 93, C.yel, 3) + line(0, 97, 98, 97, C.yel, 3);
        o += line(252, 93, W, 93, C.yel, 3) + line(252, 97, W, 97, C.yel, 3);
        /* Crosswalk & stop line */
        o += crosswalk(108, 140, 134, 12, true);
        o += line(178, 156, 243, 156, C.white, 4);
        /* Articulated big rig: separate trailer + cab with blinking RIGHT signal */
        var trailer = '<g filter="url(#vsh)">' +
          rect(-15, -34, 30, 62, '#DDE1E6', ' rx="3" stroke="#9AA1AA" stroke-width="1"') +
          rect(-12, 25, 5, 3, '#FF4D4D', ' rx="1"') + rect(7, 25, 5, 3, '#FF4D4D', ' rx="1"') +
          '<circle class="sc-blink" cx="16" cy="26" r="5" fill="#FFB020" opacity=".4"/><circle class="sc-blink" cx="16" cy="26" r="3" fill="#FFB020"/>' +
        '</g>';
        var cab = '<g filter="url(#vsh)">' +
          rect(-15, -13, 30, 24, '#C84B31', ' rx="5"') +
          '<polygon points="-12,-8 12,-8 10,0 -10,0" fill="#0D1726" opacity=".9"/>' +
          rect(-12, -13, 5, 3, '#FFF2C2', ' rx="1"') + rect(7, -13, 5, 3, '#FFF2C2', ' rx="1"') +
          '<circle class="sc-blink" cx="16" cy="-10" r="7" fill="#FFB020" opacity=".5"/><circle class="sc-blink" cx="16" cy="-10" r="3.8" fill="#FFB020"/>' +
        '</g>';
        if (rev) {
          /* Post-answer: trailer swings right across the trap gap while YOU stay well back */
          o += '<path d="M 212 132 Q 238 118 296 118" fill="none" stroke="#FF5A5F" stroke-width="3" stroke-dasharray="5 5" opacity=".85"/>';
          o += xmark(236, 142);
          o += '<g class="sc-truck-turn-tr">' + g(204, 120, -10, trailer) + '</g>';
          o += '<g class="sc-truck-turn-cb">' + g(192, 78, -24, cab) + '</g>';
          o += g(212, 206, 0, V.you());
          o += checkMark(212, 174);
        } else {
          /* Pre-answer: cab visibly swings wide LEFT with RIGHT blinker on, opening the right-side trap gap */
          o += '<g class="sc-truck-swing-tr">' + g(212, 124, 0, trailer) + '</g>';
          o += '<g class="sc-truck-swing-cb">' + g(212, 82, 0, cab) + '</g>';
          o += g(212, 206, 0, V.you());
          o += pill(298, 74, 'Right signal') + leader(264, 74, 228, 74);
          o += pill(296, 206, 'YOU') + leader(276, 206, 228, 206);
        }
        break;
      }

      case "bus_bay": {
        hasMove = true;
        /* City street with sidewalks + curbs BOTH sides (ZERO grass!) and indented bus-bay cutout on right */
        o += rect(0, 0, W, H, C.sidewalk);
        /* Main road asphalt x=75..225 (oncoming 75..150, your lane 150..225) */
        o += rect(75, 0, 150, H, 'url(#asph)');
        /* Indented bus bay cutout carved into right sidewalk: x=225..272, y=54..160 with smooth tapers */
        o += '<polygon points="225,38 272,58 272,156 225,176" fill="url(#asph)"/>';
        /* Curbs: left straight curb, right curb tracing around the indented bay */
        o += line(75, 0, 75, H, C.curb, 3);
        o += '<polyline points="225,0 225,38 272,58 272,156 225,176 225,240" fill="none" stroke="' + C.curb + '" stroke-width="3" stroke-linejoin="round"/>';
        /* Static white dashed bay-edge line (NOT scrolling!) */
        o += line(225, 42, 225, 172, C.white, 2.5, '10 10');
        /* Double yellow centre line */
        o += line(148, 0, 148, H, C.yel, 3) + line(152, 0, 152, H, C.yel, 3);
        /* Direction arrows */
        o += dirArrow(112, 26, false) + dirArrow(188, 26, true);
        if (rev) {
          /* Post-answer: YOU yields behind while bus pulls smoothly out of bay into right lane */
          var bbD = 'M 248 136 C 248 88 188 94 188 42';
          o += trailPath(bbD, true);
          o += pathMove(V.bus('l'), bbD, { dur: 1300 });
          o += g(188, 196, 0, V.you());
          o += checkMark(188, 156);
        } else {
          /* Pre-answer: bus sits STOPPED inside indented bay with left blinker flashing; YOU approaches in right lane */
          o += g(248, 108, 0, V.bus('l'));
          o += g(188, 196, 0, V.you());
          o += pill(311, 108, 'Bus bay') + leader(284, 108, 272, 108);
          o += pill(112, 196, 'YOU') + leader(132, 196, 170, 196);
        }
        break;
      }

      case "cyclist_pass": {
        hasMove = true;
        /* City street with sidewalks + curbs, ZERO grass */
        o += rect(0, 0, W, H, C.sidewalk);
        o += rect(85, 0, 180, H, 'url(#asph)');
        o += line(85, 0, 85, H, C.curb, 3) + line(265, 0, 265, H, C.curb, 3);
        o += line(173, 0, 173, H, C.yel, 3, '16 24', 'sc-dash');
        /* Cyclist pedalling smoothly up right side of lane */
        o += '<g class="sc-bike-ride">' + g(244, 106, 0, V.bike()) + '</g>';
        if (rev) {
          var cpD = 'M 218 194 C 218 164 186 164 186 112 C 186 68 218 68 218 34';
          o += trailPath(cpD, true);
          o += pathMove(V.you('l'), cpD, { dur: 1400 });
          o += distMark(204, 106, 238, 106, '1 m');
        } else {
          o += g(218, 194, 0, V.you());
          o += pill(306, 106, 'Cyclist') + leader(280, 106, 252, 106);
          o += pill(132, 194, 'YOU') + leader(152, 194, 200, 194);
        }
        break;
      }

      case "cyclist_hand": {
        hasMove = true;
        /* City street approaching right turn */
        o += rect(0, 0, W, H, C.sidewalk);
        o += rect(95, 0, 150, H, 'url(#asph)');
        o += rect(245, 42, 105, 86, 'url(#asph)');
        o += line(95, 0, 95, H, C.curb, 3);
        o += line(245, 0, 245, 42, C.curb, 3) + line(245, 128, 245, H, C.curb, 3);
        o += line(245, 42, W, 42, C.curb, 3) + line(245, 128, W, 128, C.curb, 3);
        o += line(168, 0, 168, H, C.yel, 3) + line(172, 0, 172, H, C.yel, 3);
        o += g(208, 196, 0, V.you());
        if (rev) {
          var chD = 'M 222 132 Q 222 86 296 86';
          o += trailPath(chD, true);
          o += pathMove(V.bike(), chD, { dur: 1200 });
        } else {
          o += '<g class="sc-bike-ride">' + g(222, 126, 0, V.bike()) + '<circle class="sc-blink" cx="222" cy="126" r="13" fill="none" stroke="#FFB020" stroke-width="2.5"/></g>';
          o += pill(296, 152, 'Turning right') + leader(264, 144, 234, 130);
          o += pill(132, 196, 'YOU') + leader(152, 196, 190, 196);
        }
        break;
      }

      case "cyclist_swing": {
        hasMove = true;
        /* City street with storm grate hazard on right edge; cyclist swings out around it */
        o += rect(0, 0, W, H, C.sidewalk);
        o += rect(85, 0, 180, H, 'url(#asph)');
        o += line(85, 0, 85, H, C.curb, 3) + line(265, 0, 265, H, C.curb, 3);
        o += line(173, 0, 173, H, C.yel, 3) + line(177, 0, 177, H, C.yel, 3);
        /* Storm grate / rough pavement hazard near right curb */
        o += rect(244, 78, 18, 28, '#1E222A', ' rx="2" stroke="#9AA1AA" stroke-width="1.2"');
        o += line(247, 82, 247, 102, '#6B7380', 1.5) + line(252, 82, 252, 102, '#6B7380', 1.5) + line(257, 82, 257, 102, '#6B7380', 1.5);
        /* Cyclist swinging smoothly left around storm grate */
        var csD = 'M 246 156 C 246 124 212 124 212 86';
        if (rev) {
          o += trailPath(csD, true);
          o += pathMove(V.bike(), csD, { dur: 1200 });
        } else {
          o += pathMove(V.bike(), csD, { dur: 2100, loop: true });
        }
        o += g(218, 198, 0, V.you());
        if (rev) {
          o += checkMark(218, 162);
          o += pill(306, 92, 'Hazard') + leader(282, 92, 264, 92);
        } else {
          o += pill(306, 92, 'Grate') + leader(284, 92, 264, 92);
          o += pill(132, 198, 'YOU') + leader(152, 198, 200, 198);
        }
        break;
      }

      case "door_parked": {
        hasMove = true;
        /* YOU are the blue PARKED car along the right city curb; cyclist riding up beside your left door */
        o += rect(0, 0, W, H, C.sidewalk);
        o += rect(65, 0, 220, H, 'url(#asph)');
        o += line(65, 0, 65, H, C.curb, 3) + line(285, 0, 285, H, C.curb, 3);
        o += line(173, 0, 173, H, C.yel, 3) + line(177, 0, 177, H, C.yel, 3);
        /* Parked cars ahead and behind YOU along right curb */
        o += g(262, 46, 0, V.car('2')) + g(262, 196, 0, V.car('2'));
        /* Subtle left (driver-side) door zone highlight beside YOU */
        o += rect(224, 96, 26, 46, 'rgba(255,90,95,.14)', ' rx="6" stroke="rgba(255,90,95,.45)" stroke-width="1.2" stroke-dasharray="4 4"');
        /* YOU parked along right curb */
        o += g(262, 120, 0, V.you());
        if (rev) {
          /* Cyclist clears safely past you, then your left door opens cleanly */
          o += trailPath('M 222 178 L 222 44', true);
          o += '<g class="sc-bike-pass">' + g(222, 136, 0, V.bike()) + '</g>';
          o += '<g class="sc-door-safe" style="transform-origin:249px 110px">' +
            '<line x1="249" y1="110" x2="233" y2="123" stroke="#2FBF71" stroke-width="4" stroke-linecap="round"/>' +
          '</g>';
          o += checkMark(236, 102);
          o += pill(116, 120, 'Shoulder check') + leader(164, 120, 224, 120);
        } else {
          /* Cyclist riding UP from behind into your left door zone */
          o += '<g class="sc-bike-approach">' + g(222, 140, 0, V.bike()) + '</g>';
          o += pill(118, 146, 'Cyclist') + leader(146, 146, 210, 142);
          o += pill(316, 120, 'YOU parked') + leader(286, 120, 276, 120);
        }
        break;
      }

      case "door_zone":
      case "door_passing": {
        hasMove = true;
        /* YOU are DRIVING UP past parked cars lined along the right city curb */
        o += rect(0, 0, W, H, C.sidewalk);
        o += rect(65, 0, 220, H, 'url(#asph)');
        o += line(65, 0, 65, H, C.curb, 3) + line(285, 0, 285, H, C.curb, 3);
        o += line(173, 0, 173, H, C.yel, 3) + line(177, 0, 177, H, C.yel, 3);
        /* Parked cars on right curb */
        o += g(262, 50, 0, V.car('2')) + g(262, 190, 0, V.car('2'));
        o += g(262, 120, 0, V.car());
        o += '<g class="sc-door-open" style="transform-origin:249px 110px">' +
          '<line x1="249" y1="110" x2="230" y2="122" stroke="#FF5A5F" stroke-width="4" stroke-linecap="round"/>' +
        '</g>';
        if (rev) {
          o += xmark(236, 120);
          var dpD = 'M 212 192 C 212 162 194 156 194 118 L 194 52';
          o += trailPath(dpD, true);
          o += pathMove(V.you('l'), dpD, { dur: 1250 });
          o += checkMark(198, 50);
        } else {
          o += g(212, 192, 0, V.you());
          o += pill(314, 120, 'Door zone') + leader(280, 120, 246, 120);
          o += pill(120, 192, 'YOU') + leader(140, 192, 194, 192);
        }
        break;
      }

      case "ped_crosswalk": {
        hasMove = true;
        /* City 4-lane street with white crosswalk bars, stopped car in next lane, pedestrian walking across */
        o += rect(0, 0, W, H, C.sidewalk);
        o += rect(55, 0, 240, H, 'url(#asph)');
        o += line(55, 0, 55, H, C.curb, 3) + line(295, 0, 295, H, C.curb, 3);
        o += line(173, 0, 173, 62, C.yel, 3) + line(177, 0, 177, 62, C.yel, 3);
        o += line(173, 108, 173, H, C.yel, 3) + line(177, 108, 177, H, C.yel, 3);
        o += line(115, 0, 115, 62, C.white, 3, '16 24') + line(115, 108, 115, H, C.white, 3, '16 24');
        o += line(235, 0, 235, 62, C.white, 3, '16 24') + line(235, 108, 235, H, C.white, 3, '16 24');
        /* Crosswalk bars + stop line */
        o += crosswalk(60, 74, 230, 22, true);
        o += line(178, 106, 293, 106, C.white, 5);
        /* Car in adjacent lane STOPPED at crosswalk */
        o += g(205, 140, 0, V.car());
        /* Pedestrian walking across crosswalk */
        o += '<g class="sc-ped-walk">' + g(150, 85, 0, V.ped()) + '</g>';
        if (rev) {
          o += xmark(265, 92);
          o += pathMove(V.you(), 'M 265 196 L 265 144', { dur: 1000 });
          o += checkMark(265, 118);
        } else {
          o += g(265, 196, 0, V.you());
          o += pill(85, 140, 'Stopped') + leader(114, 140, 190, 140);
          o += pill(318, 196, 'YOU') + leader(298, 196, 280, 196);
        }
        break;
      }

      case "crossing_guard": {
        hasMove = true;
        /* School zone city street with crossing guard holding red STOP paddle + kids crossing */
        o += rect(0, 0, W, H, C.sidewalk);
        o += rect(75, 0, 200, H, 'url(#asph)');
        o += line(75, 0, 75, H, C.curb, 3) + line(275, 0, 275, H, C.curb, 3);
        o += line(173, 0, 173, 62, C.yel, 3) + line(177, 0, 177, 62, C.yel, 3);
        o += line(173, 112, 173, H, C.yel, 3) + line(177, 112, 177, H, C.yel, 3);
        o += crosswalk(80, 74, 190, 24, true);
        o += line(178, 108, 273, 108, C.white, 5);
        /* Crossing guard in hi-vis vest holding red octagon STOP sign */
        o += g(175, 86, 0, '<circle cx="0" cy="0" r="8" fill="#2FBF71" stroke="#F4F5F7" stroke-width="1.5"/>' +
          '<g class="sc-paddle-wave"><polygon points="10,-10 18,-10 22,-6 22,2 18,6 10,6 6,2 6,-6" fill="#DA291C" stroke="#F4F5F7" stroke-width="1.4"/>' +
          '<text x="14" y="0" font-size="5" font-weight="800" fill="#fff" text-anchor="middle" font-family="system-ui">STOP</text></g>');
        /* Children crossing */
        o += '<g class="sc-ped-walk">' + g(126, 86, 0, V.ped()) + g(142, 86, 0, V.ped()) + '</g>';
        o += g(225, 194, 0, V.you());
        if (rev) {
          o += checkMark(225, 134);
        } else {
          o += pill(40, 86, 'Guard') + leader(62, 86, 162, 86);
          o += pill(310, 194, 'YOU') + leader(290, 194, 240, 194);
        }
        break;
      }

      case "tram_stop": {
        hasMove = true;
        /* City street with TTC streetcar STOPPED, doors open, passengers stepping to right curb */
        o += rect(0, 0, W, H, C.sidewalk);
        o += rect(55, 0, 240, H, 'url(#asph)');
        o += line(55, 0, 55, H, C.curb, 3) + line(295, 0, 295, H, C.curb, 3);
        o += line(173, 0, 173, H, C.yel, 3) + line(177, 0, 177, H, C.yel, 3);
        o += line(115, 0, 115, H, C.white, 3, '16 24') + line(235, 0, 235, H, C.white, 3, '16 24');
        o += line(141, 0, 141, H, C.rail, 2) + line(149, 0, 149, H, C.rail, 2);
        o += line(201, 0, 201, H, C.rail, 2) + line(209, 0, 209, H, C.rail, 2);
        /* Stopped streetcar */
        o += g(205, 86, 0, V.street());
        /* Passengers exiting right doors toward curb */
        o += '<g class="sc-pass-exit">' + g(228, 76, 0, V.ped()) + g(228, 108, 0, V.ped()) + '</g>';
        o += g(265, 196, 0, V.you());
        if (rev) {
          o += distMark(245, 116, 245, 172, '2 m');
          o += checkMark(265, 158);
        } else {
          o += pill(115, 86, 'Doors open') + leader(152, 86, 186, 86);
          o += pill(320, 196, 'YOU') + leader(300, 196, 280, 196);
        }
        break;
      }

      case "snow_skid": {
        hasMove = true;
        /* Snowy/icy two-lane road: car rear end fishtailing right in a loop */
        o += rect(0, 0, W, H, '#2A3540');
        o += rect(95, 0, 10, H, C.gravel) + rect(245, 0, 10, H, C.gravel);
        o += rect(105, 0, 140, H, '#3A424D');
        o += line(105, 0, 105, H, C.white, 3) + line(245, 0, 245, H, C.white, 3);
        o += line(175, 0, 175, H, C.yel, 3, '16 24', 'sc-dash');
        /* Icy patch */
        o += '<ellipse cx="210" cy="148" rx="34" ry="26" fill="#93C5FD" opacity=".24"/>';
        o += weather(['snow']);
        if (rev) {
          var skD = 'M 210 158 Q 220 112 210 58';
          o += trailPath(skD, true);
          o += pathMove(V.you(), skD, { dur: 1150 });
        } else {
          o += '<g class="sc-skid-loop" style="transform-origin:210px 140px">' + g(210, 154, 0, V.you()) + '</g>';
          o += pill(138, 154, 'Rear sliding') + leader(174, 154, 194, 154);
        }
        break;
      }

      case "pass_yield": {
        hasMove = true;
        /* Two-lane rural road: silver car behind pulls left to pass you */
        o += rect(0, 0, W, H, C.verge);
        o += rect(95, 0, 10, H, C.gravel) + rect(245, 0, 10, H, C.gravel);
        o += rect(105, 0, 140, H, 'url(#asph)');
        o += line(105, 0, 105, H, C.white, 3) + line(245, 0, 245, H, C.white, 3);
        o += line(175, 0, 175, H, C.yel, 3, '16 24', 'sc-dash');
        if (rev) {
          var pyPassD = 'M 210 202 C 210 166 140 166 140 116 L 140 42';
          var pyYouD = 'M 210 124 C 210 98 228 96 228 66';
          o += trailPath(pyYouD, true);
          o += pathMove(V.car('l'), pyPassD, { dur: 1350 });
          o += pathMove(V.you('r'), pyYouD, { dur: 1100 });
        } else {
          o += pathMove(V.car('l'), 'M 210 202 C 210 166 140 166 140 116 L 140 36', { dur: 2400, loop: true });
          o += g(210, 118, 0, V.you());
          o += pill(296, 118, 'YOU') + leader(276, 118, 226, 118);
          o += pill(54, 178, 'Passing') + leader(84, 178, 134, 166);
        }
        break;
      }

      case "lane_change": {
        hasMove = true;
        /* 3-lane highway with car riding in your left blind spot */
        o += rect(0, 0, W, H, C.verge);
        o += rect(75, 0, 10, H, C.gravel) + rect(265, 0, 10, H, C.gravel);
        o += rect(85, 0, 180, H, 'url(#asph)');
        o += line(85, 0, 85, H, C.white, 3) + line(265, 0, 265, H, C.white, 3);
        o += line(145, 0, 145, H, C.white, 3, '16 24', 'sc-dash');
        o += line(205, 0, 205, H, C.white, 3, '16 24', 'sc-dash');
        /* Blind spot wedge on left rear of YOU */
        o += '<polygon class="sc-blind-pulse" points="162,134 102,118 102,188 162,162" fill="#FF5A5F" opacity=".26"/>';
        o += g(115, 156, 0, V.car());
        if (rev) {
          var lcD = 'M 175 134 L 175 64';
          o += trailPath(lcD, true);
          o += pathMove(V.you('l'), lcD, { dur: 1050 });
          o += checkMark(175, 42);
        } else {
          o += g(175, 134, 0, V.you('l'));
          o += pill(44, 156, 'Blind spot') + leader(80, 156, 100, 156);
          o += pill(306, 134, 'YOU') + leader(286, 134, 192, 134);
        }
        break;
      }

      case "tailgate": {
        hasMove = true;
        /* Road with close tailgater creeping up behind */
        o += rect(0, 0, W, H, C.verge);
        o += rect(85, 0, 10, H, C.gravel) + rect(255, 0, 10, H, C.gravel);
        o += rect(95, 0, 160, H, 'url(#asph)');
        o += line(95, 0, 95, H, C.white, 3) + line(255, 0, 255, H, C.white, 3);
        o += line(175, 0, 175, H, C.white, 3, '16 24', 'sc-dash');
        o += g(215, 76, 0, V.car());
        if (rev) {
          o += pathMove(V.you(), 'M 215 134 L 215 178', { dur: 1050, orient: 'fixed:0' });
          o += distMark(192, 102, 192, 154, '2 sec');
          o += checkMark(215, 128);
        } else {
          o += '<g class="sc-tail-creep">' + g(215, 136, 0, V.you()) + '</g>';
          o += pill(302, 136, 'Too close') + leader(268, 136, 232, 136);
        }
        break;
      }

      case "truck_pass_back": {
        hasMove = true;
        /* 3-lane highway: YOU ahead of transport truck in left lane, need extra room before returning right */
        o += rect(0, 0, W, H, C.verge);
        o += rect(75, 0, 10, H, C.gravel) + rect(265, 0, 10, H, C.gravel);
        o += rect(85, 0, 180, H, 'url(#asph)');
        o += line(85, 0, 85, H, C.white, 3) + line(265, 0, 265, H, C.white, 3);
        o += line(145, 0, 145, H, C.white, 3, '16 24', 'sc-dash');
        o += line(205, 0, 205, H, C.white, 3, '16 24', 'sc-dash');
        o += g(235, 176, 0, V.truck());
        if (rev) {
          var tpbD = 'M 175 128 L 175 74 C 175 46 235 50 235 28';
          o += trailPath(tpbD, true);
          o += pathMove(V.you('r'), tpbD, { dur: 1300 });
          o += distMark(210, 66, 210, 132, 'Extra room');
        } else {
          o += g(175, 118, 0, V.you('r'));
          o += pill(115, 118, 'YOU') + leader(134, 118, 158, 118);
        }
        break;
      }

      case "follow_cyclist": {
        hasMove = true;
        /* City street: YOU driving behind a cyclist (no brake lights on bikes) */
        o += rect(0, 0, W, H, C.sidewalk);
        o += rect(85, 0, 180, H, 'url(#asph)');
        o += line(85, 0, 85, H, C.curb, 3) + line(265, 0, 265, H, C.curb, 3);
        o += line(173, 0, 173, H, C.yel, 3) + line(177, 0, 177, H, C.yel, 3);
        o += '<g class="sc-bike-ride">' + g(222, 86, 0, V.bike()) + '</g>';
        if (rev) {
          o += pathMove(V.you(), 'M 222 146 L 222 190', { dur: 1050, orient: 'fixed:0' });
          o += distMark(194, 102, 194, 166, 'Extra room');
          o += checkMark(222, 144);
        } else {
          o += '<g class="sc-tail-creep">' + g(222, 148, 0, V.you()) + '</g>';
          o += pill(306, 86, 'Cyclist') + leader(278, 86, 234, 86);
          o += pill(306, 148, 'YOU') + leader(286, 148, 238, 148);
        }
        break;
      }

      case "being_tailgated": {
        hasMove = true;
        /* City street: YOU are the FRONT car, silver car behind tailgates and honks */
        o += rect(0, 0, W, H, C.sidewalk);
        o += rect(55, 0, 240, H, 'url(#asph)');
        o += line(55, 0, 55, H, C.curb, 3) + line(295, 0, 295, H, C.curb, 3);
        o += line(173, 0, 173, H, C.yel, 3) + line(177, 0, 177, H, C.yel, 3);
        o += line(115, 0, 115, H, C.white, 3, '16 24', 'sc-dash') + line(235, 0, 235, H, C.white, 3, '16 24', 'sc-dash');
        o += '<g class="sc-tail-creep">' + g(205, 166, 0, V.car()) +
          '<path class="sc-horn-pulse" d="M 193 136 Q 205 126 217 136" fill="none" stroke="#FF5A5F" stroke-width="2.2" stroke-linecap="round"/>' +
        '</g>';
        if (rev) {
          var btD = 'M 205 114 C 205 84 265 84 265 50';
          o += trailPath(btD, true);
          o += pathMove(V.you('r'), btD, { dur: 1150 });
          o += checkMark(265, 36);
        } else {
          o += g(205, 104, 0, V.you());
          o += pill(115, 104, 'YOU') + leader(136, 104, 188, 104);
          o += pill(105, 166, 'Tailgater') + leader(142, 166, 188, 166);
        }
        break;
      }

      case "unmarked_crosswalk": {
        hasMove = true;
        /* Quiet Glebe corner with NO painted lines at all; pedestrian at corner */
        o += rect(0, 0, W, H, C.sidewalk);
        o += rect(105, 0, 140, H, 'url(#asph)');
        o += rect(0, 56, W, 112, 'url(#asph)');
        o += line(105, 0, 105, 56, C.curb, 3) + line(245, 0, 245, 56, C.curb, 3);
        o += line(105, 168, 105, H, C.curb, 3) + line(245, 168, 245, H, C.curb, 3);
        o += line(0, 56, 105, 56, C.curb, 3) + line(245, 56, W, 56, C.curb, 3);
        o += line(0, 168, 105, 168, C.curb, 3) + line(245, 168, W, 168, C.curb, 3);
        o += line(173, 0, 173, 52, C.yel, 3) + line(177, 0, 177, 52, C.yel, 3);
        o += line(173, 172, 173, H, C.yel, 3) + line(177, 172, 177, H, C.yel, 3);
        o += '<g class="sc-ped-walk">' + g(158, 162, 0, V.ped()) + '</g>';
        o += g(210, 206, 0, V.you());
        if (rev) {
          o += rect(108, 152, 134, 18, 'rgba(47,191,113,.18)', ' rx="3" stroke="#2FBF71" stroke-width="1.8" stroke-dasharray="5 4"');
          o += checkMark(210, 176);
          o += pill(58, 160, 'Crosswalk') + leader(94, 160, 108, 160);
        } else {
          o += pill(56, 160, 'No lines') + leader(86, 160, 128, 160);
          o += pill(296, 206, 'YOU') + leader(276, 206, 226, 206);
        }
        break;
      }

      case "city_plow": {
        hasMove = true;
        /* Bank St snow plow: roof beacon neutral before answering so it does not spoil Blue */
        o += rect(0, 0, W, H, '#4B525C');
        o += rect(85, 0, 180, H, '#3A424D');
        o += line(85, 0, 85, H, C.curb, 3) + line(265, 0, 265, H, C.curb, 3);
        o += line(173, 0, 173, H, C.yel, 3) + line(177, 0, 177, H, C.yel, 3);
        o += weather(['snow']);
        var plowBody = '<g filter="url(#vsh)">' +
          rect(-15, -24, 30, 48, '#E07A16', ' rx="5"') +
          '<polygon points="-22,-24 22,-31 22,-25 -22,-18" fill="#9AA1AA"/>' +
          (rev ? '<rect class="sc-em2" x="-8" y="-6" width="16" height="5" rx="1.5" fill="#2F7BFF"/>' : '<rect x="-8" y="-6" width="16" height="5" rx="1.5" fill="#2A2F38" stroke="#F4F5F7" stroke-width="1"/>') +
        '</g>';
        o += g(218, 92, 0, plowBody);
        o += g(218, 188, 0, V.you());
        if (rev) {
          o += pill(308, 88, 'Blue light') + leader(274, 88, 232, 88);
          o += checkMark(218, 144);
        } else {
          o += pill(308, 92, 'Snow plow') + leader(272, 92, 236, 92);
          o += pill(306, 188, 'YOU') + leader(286, 188, 234, 188);
        }
        break;
      }

      case "high_beam_oncoming": {
        hasMove = true;
        /* Night two-lane rural road: oncoming car driving DOWN, bright glare cones */
        o += rect(0, 0, W, H, C.vergeN);
        o += rect(95, 0, 10, H, '#323840') + rect(245, 0, 10, H, '#323840');
        o += rect(105, 0, 140, H, '#232830');
        o += line(105, 0, 105, H, C.white, 3) + line(245, 0, 245, H, C.white, 3);
        o += line(175, 0, 175, H, C.yel, 3, '16 24', 'sc-dash');
        if (rev) {
          o += line(245, 0, 245, H, '#2FBF71', 4);
          o += '<polygon points="200,154 220,154 234,116 186,116" fill="#FFF2C2" opacity=".22"/>';
          o += g(140, 68, 180, V.car());
          o += g(210, 176, 0, V.you());
          o += checkMark(210, 130);
          o += pill(298, 118, 'Low beams') + leader(264, 118, 230, 128);
        } else {
          o += '<g class="sc-drift-down-slow">' +
            '<polygon class="sc-beam-pulse" points="130,86 150,86 176,184 106,184" fill="#FFF2C2" opacity=".34"/>' +
            g(140, 64, 180, V.car()) +
          '</g>';
          o += '<polygon class="sc-beam-pulse" points="200,154 220,154 248,38 172,38" fill="#FFF2C2" opacity=".34"/>';
          o += g(210, 176, 0, V.you());
          o += pill(52, 68, 'Oncoming') + leader(86, 68, 124, 68);
          o += pill(300, 176, 'YOU') + leader(280, 176, 226, 176);
        }
        break;
      }

      case "high_beam_follow": {
        hasMove = true;
        /* Night two-lane road: YOU following another car with high beams hitting its mirrors */
        o += rect(0, 0, W, H, C.vergeN);
        o += rect(95, 0, 10, H, '#323840') + rect(245, 0, 10, H, '#323840');
        o += rect(105, 0, 140, H, '#232830');
        o += line(105, 0, 105, H, C.white, 3) + line(245, 0, 245, H, C.white, 3);
        o += line(175, 0, 175, H, C.yel, 3, '16 24', 'sc-dash');
        o += g(210, 74, 0, V.car());
        if (rev) {
          o += '<polygon points="200,162 220,162 232,126 188,126" fill="#FFF2C2" opacity=".22"/>';
          o += g(210, 184, 0, V.you());
          o += distMark(152, 96, 152, 162, '60 m');
          o += checkMark(210, 138);
        } else {
          o += '<polygon class="sc-beam-pulse" points="200,162 220,162 246,48 174,48" fill="#FFF2C2" opacity=".38"/>';
          o += g(210, 184, 0, V.you());
          o += pill(298, 74, 'Ahead') + leader(274, 74, 226, 74);
          o += pill(298, 184, 'YOU') + leader(278, 184, 226, 184);
        }
        break;
      }

      case "left_turn_yield": {
        hasMove = true;
        /* City 4-way intersection: YOU waiting to turn left, wheels straight, oncoming traffic moving DOWN */
        o += rect(0, 0, W, H, C.sidewalk);
        o += rect(115, 0, 120, H, 'url(#asph)');
        o += rect(0, 62, W, 116, 'url(#asph)');
        o += line(115, 0, 115, 62, C.curb, 3) + line(235, 0, 235, 62, C.curb, 3);
        o += line(115, 178, 115, H, C.curb, 3) + line(235, 178, 235, H, C.curb, 3);
        o += line(0, 62, 115, 62, C.curb, 3) + line(235, 62, W, 62, C.curb, 3);
        o += line(0, 178, 115, 178, C.curb, 3) + line(235, 178, W, 178, C.curb, 3);
        o += line(173, 0, 173, 56, C.yel, 3) + line(177, 0, 177, 56, C.yel, 3);
        o += line(173, 184, 173, H, C.yel, 3) + line(177, 184, 177, H, C.yel, 3);
        o += line(0, 118, 108, 118, C.yel, 3) + line(0, 122, 108, 122, C.yel, 3);
        o += line(242, 118, W, 118, C.yel, 3) + line(242, 122, W, 122, C.yel, 3);
        o += crosswalk(118, 164, 114, 12, true) + crosswalk(118, 48, 114, 12, true);
        if (rev) {
          var ltyD = 'M 205 142 Q 202 90 142 90 L 42 90';
          o += trailPath(ltyD, true);
          o += pathMove(V.you('l'), ltyD, { dur: 1250 });
          o += checkMark(140, 90);
        } else {
          o += '<g class="sc-drift-down-slow">' + g(145, 52, 180, V.car()) + '</g>';
          o += g(205, 142, 0, V.you('l'));
          o += pill(56, 36, 'Oncoming') + leader(90, 36, 130, 48);
          o += pill(296, 142, 'YOU') + leader(276, 142, 222, 142);
        }
        break;
      }

      case "moto_left_behind": {
        hasMove = true;
        /* v43 dedicated R097 scene: motorcycle ahead turning left, YOU stay behind in the lane and turn after it clears */
        o += rect(0, 0, W, H, C.sidewalk);
        o += rect(115, 0, 120, H, 'url(#asph)');
        o += rect(0, 62, W, 116, 'url(#asph)');
        o += line(115, 0, 115, 62, C.curb, 3) + line(235, 0, 235, 62, C.curb, 3);
        o += line(115, 178, 115, H, C.curb, 3) + line(235, 178, 235, H, C.curb, 3);
        o += line(0, 62, 115, 62, C.curb, 3) + line(235, 62, W, 62, C.curb, 3);
        o += line(0, 178, 115, 178, C.curb, 3) + line(235, 178, W, 178, C.curb, 3);
        o += line(173, 0, 173, 56, C.yel, 3) + line(177, 0, 177, 56, C.yel, 3);
        o += line(173, 184, 173, H, C.yel, 3) + line(177, 184, 177, H, C.yel, 3);
        o += line(0, 118, 108, 118, C.yel, 3) + line(0, 122, 108, 122, C.yel, 3);
        o += line(242, 118, W, 118, C.yel, 3) + line(242, 122, W, 122, C.yel, 3);
        o += crosswalk(118, 164, 114, 12, true) + crosswalk(118, 48, 114, 12, true);
        if (rev) {
          var mD = 'M 205 134 Q 202 90 142 90 L 26 90';
          var yD = 'M 205 198 L 205 134 Q 202 90 142 90 L 84 90';
          o += trailPath(yD, true);
          o += pathMove(V.moto('s'), mD, { dur: 1100, delay: 0 });
          o += pathMove(V.you('l'), yD, { dur: 1350, delay: 500 });
          o += checkMark(148, 90);
        } else {
          o += g(205, 134, 0, V.moto('s'));
          o += g(205, 198, 0, V.you('l'));
          o += pill(296, 134, 'Motorcycle') + leader(260, 134, 218, 134);
          o += pill(296, 198, 'YOU') + leader(276, 198, 222, 198);
        }
        break;
      }

      case "right_on_red": {
        hasMove = true;
        /* City 4-way intersection: RED light, stop line, crosswalk, cross traffic */
        o += rect(0, 0, W, H, C.sidewalk);
        o += rect(115, 0, 120, H, 'url(#asph)');
        o += rect(0, 56, W, 116, 'url(#asph)');
        o += line(115, 0, 115, 56, C.curb, 3) + line(235, 0, 235, 56, C.curb, 3);
        o += line(115, 172, 115, H, C.curb, 3) + line(235, 172, 235, H, C.curb, 3);
        o += line(0, 56, 115, 56, C.curb, 3) + line(235, 56, W, 56, C.curb, 3);
        o += line(0, 172, 115, 172, C.curb, 3) + line(235, 172, W, 172, C.curb, 3);
        o += line(173, 0, 173, 52, C.yel, 3) + line(177, 0, 177, 52, C.yel, 3);
        o += line(173, 176, 173, H, C.yel, 3) + line(177, 176, 177, H, C.yel, 3);
        o += line(0, 112, 108, 112, C.yel, 3) + line(0, 116, 108, 116, C.yel, 3);
        o += line(242, 112, W, 112, C.yel, 3) + line(242, 116, W, 116, C.yel, 3);
        o += crosswalk(118, 156, 114, 12, true);
        o += line(178, 176, 233, 176, C.white, 5);
        o += light(262, 34, 'r');
        if (rev) {
          var rorD = 'M 205 204 L 205 176 Q 205 142 252 142 L 316 142';
          o += trailPath(rorD, true);
          o += pathMove(V.you('r'), rorD, { dur: 1350 });
          o += checkMark(205, 176);
        } else {
          o += '<g class="sc-cross-right">' + g(142, 142, 90, V.car()) + '</g>';
          o += g(205, 204, 0, V.you('r'));
          o += pill(56, 142, 'Cross traffic') + leader(96, 142, 118, 142);
          o += pill(296, 204, 'YOU') + leader(276, 204, 222, 204);
        }
        break;
      }

      case "two_way_left": {
        hasMove = true;
        /* 5-lane city street with double dashed/solid yellow TWO-WAY CENTRE LEFT-TURN LANE */
        o += rect(0, 0, W, H, C.sidewalk);
        o += rect(25, 0, 300, H, 'url(#asph)');
        o += line(25, 0, 25, H, C.curb, 3) + line(325, 0, 325, H, C.curb, 3);
        o += line(85, 0, 85, H, C.white, 2.5, '16 24', 'sc-dash');
        o += line(265, 0, 265, H, C.white, 2.5, '16 24', 'sc-dash');
        o += line(143, 0, 143, H, C.yel, 2.5) + line(148, 0, 148, H, C.yel, 2.5, '12 12');
        o += line(202, 0, 202, H, C.yel, 2.5, '12 12') + line(207, 0, 207, H, C.yel, 2.5);
        o += '<path d="M 175 182 L 175 162 L 163 162" fill="none" stroke="#F4F5F7" stroke-width="2.2" opacity=".65"/><polygon points="158,162 165,158 165,166" fill="#F4F5F7" opacity=".65"/>';
        o += '<path d="M 175 56 L 175 76 L 187 76" fill="none" stroke="#F4F5F7" stroke-width="2.2" opacity=".65"/><polygon points="192,76 185,72 185,80" fill="#F4F5F7" opacity=".65"/>';
        o += g(235, 92, 0, V.car('2'));
        o += '<g class="sc-center-turn">' + g(115, 44, 180, V.car('l')) + '</g>';
        o += g(235, 178, 0, V.you());
        if (rev) {
          o += xmark(175, 126);
          o += checkMark(235, 134);
          o += pill(175, 224, 'Turn only');
        } else {
          o += pill(175, 224, 'Turn lane');
          o += pill(296, 178, 'YOU') + leader(276, 178, 252, 178);
        }
        break;
      }

      case "move_over": {
        hasMove = true;
        /* Multi-lane 417 highway: tow/emergency vehicle STOPPED on right paved shoulder */
        o += rect(0, 0, W, H, C.verge);
        o += rect(65, 0, 10, H, C.gravel);
        o += rect(75, 0, 160, H, 'url(#asph)');
        o += rect(235, 0, 54, H, '#3E434B');
        o += rect(289, 0, 10, H, C.gravel);
        o += line(75, 0, 75, H, C.white, 3) + line(235, 0, 235, H, C.white, 3);
        o += line(155, 0, 155, H, C.white, 3, '16 24', 'sc-dash');
        o += g(262, 92, 0, V.tow());
        o += g(262, 34, 0, V.car('2'));
        if (rev) {
          var moD = 'M 195 190 C 195 152 115 154 115 118 L 115 56';
          o += trailPath(moD, true);
          o += pathMove(V.you('l'), moD, { dur: 1300 });
          o += checkMark(115, 34);
        } else {
          o += g(195, 190, 0, V.you());
          o += pill(314, 92, 'Flashing') + leader(286, 92, 276, 92);
          o += pill(115, 190, 'YOU') + leader(136, 190, 178, 190);
        }
        break;
      }

      case "hill_down": {
        hasMove = true;
        /* Downhill parking with curb: front wheels straight pre-answer, turned RIGHT into curb post-answer */
        o += rect(0, 0, W, H, C.sidewalk);
        o += rect(75, 0, 180, H, 'url(#asph)');
        o += line(75, 0, 75, H, C.curb, 4) + line(255, 0, 255, H, C.curb, 4);
        o += line(163, 0, 163, H, C.yel, 3) + line(167, 0, 167, H, C.yel, 3);
        o += dirArrow(120, 62, true) + dirArrow(120, 112, true) + dirArrow(120, 162, true);
        if (rev) {
          o += g(228, 128, 0, wheelCar(C.you, true, 36));
          o += '<path class="sc-roll-arrow" d="M 244 114 Q 252 104 252 94" fill="none" stroke="#2FBF71" stroke-width="2.6" stroke-linecap="round"/>';
          o += checkMark(228, 66);
          o += pill(304, 100, 'Curb stops') + leader(268, 100, 255, 104);
        } else {
          o += g(228, 128, 0, wheelCar(C.you, true, 0));
          o += pill(302, 128, 'Curb') + leader(282, 128, 258, 128);
        }
        o += pill(118, 216, 'Downhill ↑');
        break;
      }

      case "hill_up_curb": {
        hasMove = true;
        /* Uphill parking with curb: front wheels turned LEFT toward road post-answer */
        o += rect(0, 0, W, H, C.sidewalk);
        o += rect(75, 0, 180, H, 'url(#asph)');
        o += line(75, 0, 75, H, C.curb, 4) + line(255, 0, 255, H, C.curb, 4);
        o += line(163, 0, 163, H, C.yel, 3) + line(167, 0, 167, H, C.yel, 3);
        o += dirArrow(120, 62, false) + dirArrow(120, 112, false) + dirArrow(120, 162, false);
        if (rev) {
          o += g(228, 122, 0, wheelCar(C.you, true, -36));
          o += '<path class="sc-roll-arrow" d="M 244 120 Q 252 132 252 146" fill="none" stroke="#2FBF71" stroke-width="2.6" stroke-linecap="round"/>';
          o += checkMark(228, 66);
          o += pill(304, 134, 'Tire catches') + leader(266, 134, 255, 134);
        } else {
          o += g(228, 122, 0, wheelCar(C.you, true, 0));
          o += pill(302, 122, 'Curb') + leader(282, 122, 258, 122);
        }
        o += pill(118, 216, 'Uphill ↓');
        break;
      }

      case "hill_up_nocurb": {
        hasMove = true;
        /* Uphill parking with NO curb: front wheels sharply RIGHT so car rolls off road */
        o += rect(0, 0, W, H, C.verge);
        o += rect(65, 0, 16, H, C.gravel) + rect(245, 0, 32, H, C.gravel);
        o += rect(81, 0, 164, H, 'url(#asph)');
        o += line(81, 0, 81, H, C.white, 3) + line(245, 0, 245, H, C.white, 3);
        o += line(163, 0, 163, H, C.yel, 3, '16 24');
        o += dirArrow(122, 62, false) + dirArrow(122, 112, false) + dirArrow(122, 162, false);
        if (rev) {
          o += g(222, 122, 0, wheelCar(C.you, true, 40));
          o += '<path class="sc-roll-arrow" d="M 234 152 Q 256 172 272 194" fill="none" stroke="#2FBF71" stroke-width="2.6" stroke-dasharray="4 4"/>';
          o += checkMark(222, 66);
          o += pill(304, 184, 'Off road') + leader(278, 184, 266, 184);
        } else {
          o += g(222, 122, 0, wheelCar(C.you, true, 0));
          o += pill(302, 122, 'No curb') + leader(278, 122, 256, 122);
        }
        o += pill(120, 216, 'Uphill ↓');
        break;
      }

      case "follow_2sec": {
        hasMove = true;
        /* Highway following distance with scrolling roadside marker post */
        o += rect(0, 0, W, H, C.verge);
        o += rect(85, 0, 10, H, C.gravel) + rect(255, 0, 10, H, C.gravel);
        o += rect(95, 0, 160, H, 'url(#asph)');
        o += line(95, 0, 95, H, C.white, 3) + line(255, 0, 255, H, C.white, 3);
        o += line(175, 0, 175, H, C.white, 3, '16 24', 'sc-dash');
        o += '<g class="sc-post-pass">' + rect(272, 60, 10, 10, '#F4F5F7', ' rx="5" stroke="#0B0D10" stroke-width="1.5"') + '</g>';
        o += g(215, 62, 0, V.car());
        o += g(215, 184, 0, V.you());
        if (rev) {
          o += distMark(168, 84, 168, 162, '2+ sec');
          o += checkMark(215, 126);
        } else {
          o += pill(310, 62, 'Ahead') + leader(286, 62, 232, 62);
          o += pill(310, 184, 'YOU') + leader(290, 184, 232, 184);
        }
        break;
      }

      case "bike_right_turn": {
        hasMove = true;
        /* City intersection with painted right-side bike lane; cyclist riding UP beside YOU */
        o += rect(0, 0, W, H, C.sidewalk);
        o += rect(75, 0, 190, H, 'url(#asph)');
        o += rect(265, 42, 85, 86, 'url(#asph)');
        o += line(75, 0, 75, H, C.curb, 3);
        o += line(265, 0, 265, 42, C.curb, 3) + line(265, 128, 265, H, C.curb, 3);
        o += line(265, 42, W, 42, C.curb, 3) + line(265, 128, W, 128, C.curb, 3);
        o += line(143, 0, 143, H, C.yel, 3) + line(147, 0, 147, H, C.yel, 3);
        o += line(228, 128, 228, 176, C.white, 2.5, '8 8') + line(228, 176, 228, H, C.white, 3);
        o += rect(229, 130, 35, 110, 'rgba(47,191,113,.12)');
        if (rev) {
          var brBikeD = 'M 246 172 L 246 48';
          var brYouD = 'M 192 186 C 192 152 246 154 246 118 Q 246 84 310 84';
          o += trailPath(brYouD, true);
          o += pathMove(V.bike(), brBikeD, { dur: 850, delay: 0 });
          o += pathMove(V.you('r'), brYouD, { dur: 1350, delay: 420 });
          o += checkMark(246, 144);
        } else {
          o += '<g class="sc-bike-approach">' + g(246, 152, 0, V.bike()) + '</g>';
          o += g(192, 186, 0, V.you('r'));
          o += pill(306, 166, 'Bike lane') + leader(274, 166, 258, 166);
          o += pill(108, 186, 'YOU') + leader(128, 186, 174, 186);
        }
        break;
      }

      case "bike_box": {
        hasMove = true;
        /* City intersection with GREEN PAINTED BIKE BOX ahead of white stop line at RED light */
        o += rect(0, 0, W, H, C.sidewalk);
        o += rect(95, 0, 160, H, 'url(#asph)');
        o += rect(0, 40, W, 80, 'url(#asph)');
        o += line(95, 0, 95, 40, C.curb, 3) + line(255, 0, 255, 40, C.curb, 3);
        o += line(95, 120, 95, H, C.curb, 3) + line(255, 120, 255, H, C.curb, 3);
        o += line(0, 40, 95, 40, C.curb, 3) + line(255, 40, W, 40, C.curb, 3);
        o += line(0, 120, 95, 120, C.curb, 3) + line(255, 120, W, 120, C.curb, 3);
        o += line(173, 122, 173, H, C.yel, 3) + line(177, 122, 177, H, C.yel, 3);
        o += crosswalk(98, 118, 154, 12, true);
        o += rect(180, 134, 72, 32, 'rgba(47,191,113,.38)', ' stroke="#2FBF71" stroke-width="2"');
        o += line(178, 170, 253, 170, C.white, 5);
        o += g(216, 150, 0, V.bike());
        o += light(278, 28, 'r');
        o += g(216, 206, 0, V.you());
        if (rev) {
          o += checkMark(216, 172);
          o += pill(304, 172, 'Stop here') + leader(272, 172, 250, 172);
        } else {
          o += pill(304, 150, 'Bike box') + leader(274, 150, 254, 150);
          o += pill(132, 206, 'YOU') + leader(152, 206, 198, 206);
        }
        break;
      }

      case "off_ramp_miss": {
        hasMove = true;
        /* Queensway highway with right off-ramp diverging upper right; YOU just past the gore point */
        o += rect(0, 0, W, H, C.verge);
        o += rect(55, 0, 10, H, C.gravel);
        o += rect(65, 0, 160, H, 'url(#asph)');
        o += '<polygon points="225,148 310,0 350,0 350,62 245,196 225,196" fill="url(#asph)"/>';
        o += '<polygon points="225,148 272,66 225,66" fill="#24382B" stroke="#F4F5F7" stroke-width="2.5"/>';
        o += line(65, 0, 65, H, C.white, 3) + line(225, 0, 225, 66, C.white, 3) + line(225, 148, 225, H, C.white, 3);
        o += line(145, 0, 145, H, C.white, 3, '16 24', 'sc-dash');
        o += '<g class="sc-drift-up">' + g(105, 140, 0, V.car()) + '</g>';
        if (rev) {
          o += xmark(250, 108);
          var ormD = 'M 185 118 L 185 36';
          o += trailPath(ormD, true);
          o += pathMove(V.you(), ormD, { dur: 1050 });
          o += checkMark(185, 32);
        } else {
          o += g(185, 112, 0, V.you());
          o += pill(304, 46, 'Missed exit') + leader(276, 56, 266, 72);
          o += pill(105, 112, 'YOU') + leader(126, 112, 168, 112);
        }
        break;
      }

      case "uturn_sight": {
        hasMove = true;
        /* Two-lane rural road with oncoming car cresting from top; YOU considering U-turn */
        o += rect(0, 0, W, H, C.verge);
        o += rect(95, 0, 10, H, C.gravel) + rect(245, 0, 10, H, C.gravel);
        o += rect(105, 0, 140, H, 'url(#asph)');
        o += line(105, 0, 105, H, C.white, 3) + line(245, 0, 245, H, C.white, 3);
        o += line(175, 0, 175, H, C.yel, 3, '16 24');
        o += '<g class="sc-drift-down-slow">' + g(140, 44, 180, V.car()) + '</g>';
        o += g(210, 166, 0, V.you('l'));
        if (rev) {
          o += distMark(140, 32, 140, 146, '150 m clear');
          o += checkMark(210, 122);
        } else {
          o += '<path d="M 210 140 C 210 104 140 104 140 144" fill="none" stroke="#A3ABB8" stroke-width="2" stroke-dasharray="5 5"/>';
          o += pill(52, 44, 'Oncoming') + leader(86, 44, 124, 44);
          o += pill(298, 166, 'YOU') + leader(278, 166, 226, 166);
        }
        break;
      }

      case "truck_blind_spot": {
        hasMove = true;
        /* 3-lane highway: big transport truck with pulsing red side/rear blind spot zones */
        o += rect(0, 0, W, H, C.verge);
        o += rect(75, 0, 10, H, C.gravel) + rect(265, 0, 10, H, C.gravel);
        o += rect(85, 0, 180, H, 'url(#asph)');
        o += line(85, 0, 85, H, C.white, 3) + line(265, 0, 265, H, C.white, 3);
        o += line(145, 0, 145, H, C.white, 3, '16 24', 'sc-dash');
        o += line(205, 0, 205, H, C.white, 3, '16 24', 'sc-dash');
        o += '<rect class="sc-blind-pulse" x="156" y="132" width="38" height="58" rx="6" fill="#FF5A5F" opacity=".28"/>';
        o += '<polygon class="sc-blind-pulse" points="190,62 254,84 254,154 190,132" fill="#FF5A5F" opacity=".24"/>';
        o += g(175, 86, 0, V.truck());
        if (rev) {
          o += pathMove(V.you(), 'M 175 168 L 175 202', { dur: 1000, orient: 'fixed:0' });
          o += checkMark(175, 152);
          o += pill(306, 168, 'See mirrors') + leader(266, 168, 198, 186);
        } else {
          o += g(175, 168, 0, V.you());
          o += pill(44, 152, 'Blind zone') + leader(82, 152, 154, 152);
          o += pill(306, 168, 'YOU') + leader(286, 168, 192, 168);
        }
        break;
      }

      case "work_zone": {
        hasMove = true;
        /* City construction zone: orange cones closing right lane, hi-vis worker ahead */
        o += rect(0, 0, W, H, C.sidewalk);
        o += rect(65, 0, 220, H, 'url(#asph)');
        o += line(65, 0, 65, H, C.curb, 3) + line(285, 0, 285, H, C.curb, 3);
        o += line(173, 0, 173, H, C.yel, 3) + line(177, 0, 177, H, C.yel, 3);
        o += line(230, 0, 230, H, C.white, 2.5, '16 24');
        o += rect(232, 24, 50, 96, 'rgba(255,106,0,.18)', ' rx="4"');
        o += '<circle cx="234" cy="118" r="5" fill="#FF6A00" stroke="#F4F5F7" stroke-width="1.2"/>' +
             '<circle cx="246" cy="104" r="5" fill="#FF6A00" stroke="#F4F5F7" stroke-width="1.2"/>' +
             '<circle cx="234" cy="84" r="5" fill="#FF6A00" stroke="#F4F5F7" stroke-width="1.2"/>' +
             '<circle cx="234" cy="54" r="5" fill="#FF6A00" stroke="#F4F5F7" stroke-width="1.2"/>';
        o += '<circle cx="262" cy="68" r="7" fill="#2FBF71" stroke="#F4F5F7" stroke-width="1.5"/>';
        if (rev) {
          var wzD = 'M 256 196 C 256 160 202 160 202 124 L 202 52';
          o += trailPath(wzD, true);
          o += pathMove(V.you('l'), wzD, { dur: 1300 });
          o += checkMark(202, 46);
        } else {
          o += g(256, 196, 0, V.you('l'));
          o += pill(314, 68, 'Worker') + leader(290, 68, 272, 68);
          o += pill(120, 196, 'YOU') + leader(140, 196, 238, 196);
        }
        break;
      }


      case "headlights_out": {
        hasMove = true;
        /* Pitch-dark night two-lane road: YOU driving UP, your own headlights flickering and cutting out */
        o += rect(0, 0, W, H, '#0C120E');
        o += rect(95, 0, 10, H, '#242930') + rect(245, 0, 10, H, '#242930');
        o += rect(105, 0, 140, H, '#161A20');
        o += line(105, 0, 105, H, '#7C8592', 2.5) + line(245, 0, 245, H, '#7C8592', 2.5);
        o += line(175, 0, 175, H, '#9B7D12', 3, '16 24', 'sc-dash');
        if (rev) {
          /* Post-answer: headlights restored after checking switch */
          o += '<polygon points="200,151 220,151 248,18 172,18" fill="#FFF2C2" opacity=".32"/>';
          o += '<polygon points="204,151 216,151 232,58 188,58" fill="#FFF2C2" opacity=".24"/>';
          o += g(210, 174, 0, V.you());
          o += checkMark(210, 118);
          o += pill(296, 118, 'Switch on') + leader(262, 118, 224, 118);
          o += pill(296, 174, 'YOU') + leader(278, 174, 226, 174);
        } else {
          /* Pre-answer: headlight beams right in front of YOUR bumper flicker & go dark; dark road ahead */
          o += '<g class="sc-headlight-fail">' +
            '<polygon points="200,151 210,151 196,42 168,42" fill="#FFF2C2"/>' +
            '<polygon points="210,151 220,151 252,42 224,42" fill="#FFF2C2"/>' +
          '</g>';
          /* Subtle dark veil across upper road so it reads as pitch dark ahead */
          o += rect(105, 0, 140, 128, '#080A0D', ' opacity=".42"');
          /* YOU car with dim/failing headlight lenses */
          o += g(210, 174, 0, V.you());
          o += rect(199, 150, 6, 4, '#2A2F38', ' rx="1"') + rect(215, 150, 6, 4, '#2A2F38', ' rx="1"');
          o += pill(296, 174, 'YOU') + leader(278, 174, 226, 174);
        }
        break;
      }

      case "police_direct": {
        hasMove = true;
        /* City intersection: red traffic light, police officer in centre waving YOU through */
        o += rect(0, 0, W, H, C.sidewalk);
        o += rect(115, 0, 120, H, 'url(#asph)') + rect(0, 62, W, 116, 'url(#asph)');
        o += line(115, 0, 115, 62, C.curb, 3) + line(235, 0, 235, 62, C.curb, 3);
        o += line(115, 178, 115, H, C.curb, 3) + line(235, 178, 235, H, C.curb, 3);
        o += line(0, 62, 115, 62, C.curb, 3) + line(235, 62, W, 62, C.curb, 3);
        o += line(0, 178, 115, 178, C.curb, 3) + line(235, 178, W, 178, C.curb, 3);
        o += line(173, 0, 173, 56, C.yel, 3) + line(177, 0, 177, 56, C.yel, 3);
        o += line(173, 184, 173, H, C.yel, 3) + line(177, 184, 177, H, C.yel, 3);
        o += line(175, 184, 233, 184, C.white, 5);
        /* Red traffic light on far-right corner */
        o += light(254, 42, 'r');
        /* Police officer standing in intersection waving straight UP */
        o += '<g transform="translate(175 116)">' +
          '<circle cx="0" cy="0" r="14" fill="rgba(76,141,255,.18)"/>' +
          '<circle cx="0" cy="0" r="8" fill="#1D4ED8" stroke="#F4F5F7" stroke-width="1.5"/>' +
          '<rect x="-6" y="-4" width="12" height="8" rx="2" fill="#2FBF71" opacity=".85"/>' +
          '<line x1="8" y1="-2" x2="18" y2="-12" stroke="#F4F5F7" stroke-width="3" stroke-linecap="round" class="sc-blink"/>' +
          '<polygon points="18,-17 13,-9 22,-10" fill="#F4F5F7" class="sc-blink"/>' +
        '</g>';
        if (rev) {
          var pdD = 'M 206 206 L 206 44';
          o += trailPath(pdD, true);
          o += pathMove(V.you(), pdD, { dur: 1200 });
          o += checkMark(206, 120);
        } else {
          o += g(206, 206, 0, V.you());
          o += pill(296, 42, 'Red light') + leader(268, 42, 260, 42);
          o += pill(88, 116, 'Officer: Go') + leader(126, 116, 161, 116);
          o += pill(296, 206, 'YOU') + leader(278, 206, 222, 206);
        }
        break;
      }

      case "sharrow": {
        hasMove = true;
        /* City street with painted white sharrow (2 chevrons + bicycle) in right lane */
        o += rect(0, 0, W, H, C.sidewalk);
        o += rect(95, 0, 160, H, 'url(#asph)');
        o += line(95, 0, 95, H, C.curb, 3) + line(255, 0, 255, H, C.curb, 3);
        o += line(175, 0, 175, H, C.yel, 3, '16 24', 'sc-dash');
        /* Painted sharrow marking directly on right-lane asphalt */
        o += '<g stroke="#F4F5F7" stroke-width="2.6" fill="none" opacity=".92" stroke-linecap="round" stroke-linejoin="round">' +
          '<polyline points="201,126 215,114 229,126"/>' +
          '<polyline points="201,137 215,125 229,137"/>' +
          '<circle cx="206" cy="151" r="5" stroke-width="2"/>' +
          '<circle cx="224" cy="151" r="5" stroke-width="2"/>' +
          '<polyline points="206,151 213,144 221,144 224,151" stroke-width="1.8"/>' +
          '<line x1="215" y1="144" x2="215" y2="151" stroke-width="1.8"/>' +
        '</g>';
        o += g(215, 62, 0, V.bike());
        o += g(215, 198, 0, V.you());
        if (rev) {
          o += rect(178, 18, 74, 204, '#2FBF71', ' opacity=".14" rx="6"');
          o += checkMark(215, 96);
          o += pill(298, 132, 'Shared lane') + leader(262, 132, 234, 132);
        } else {
          o += pill(298, 134, 'Sharrow') + leader(270, 134, 233, 134);
          o += pill(298, 198, 'YOU') + leader(280, 198, 231, 198);
        }
        break;
      }

      case "school_bus_stop_arm": {
        hasMove = true;
        /* Two-lane road: yellow school bus stopped ahead with flashing red lights + extended STOP arm */
        o += rect(0, 0, W, H, C.verge);
        o += rect(95, 0, 10, H, C.gravel) + rect(245, 0, 10, H, C.gravel);
        o += rect(105, 0, 140, H, 'url(#asph)');
        o += line(105, 0, 105, H, C.white, 3) + line(245, 0, 245, H, C.white, 3);
        o += line(175, 0, 175, H, C.yel, 3, '16 24');
        if (rev) {
          /* Bus lights off, moving forward -> safe to proceed */
          var sbBusD = 'M 210 68 L 210 24';
          var sbYouD = 'M 210 186 L 210 116';
          o += trailPath(sbYouD, true);
          o += pathMove(V.sbus(''), sbBusD, { dur: 900, delay: 0 });
          o += pathMove(V.you(), sbYouD, { dur: 1000, delay: 450 });
          o += checkMark(210, 130);
          o += pill(298, 46, 'Lights off') + leader(264, 46, 228, 46);
        } else {
          o += g(210, 68, 0, V.sbus('r'));
          /* Clearly drawn octagonal red STOP arm sticking out left of bus */
          o += '<polygon class="sc-blink" points="182,48 190,48 194,52 194,60 190,64 182,64 178,60 178,52" fill="#FF3B30" stroke="#F4F5F7" stroke-width="1.4"/>';
          o += '<text x="186" y="58.5" font-size="5.5" font-weight="800" fill="#F4F5F7" text-anchor="middle" font-family="system-ui">STOP</text>';
          o += g(210, 186, 0, V.you());
          o += pill(62, 56, 'STOP arm') + leader(96, 56, 175, 56);
          o += pill(298, 186, 'YOU') + leader(280, 186, 226, 186);
        }
        break;
      }

      case "stale_green": {
        hasMove = true;
        /* City intersection: green light that has been green a while */
        o += rect(0, 0, W, H, C.sidewalk);
        o += rect(115, 0, 120, H, 'url(#asph)') + rect(0, 62, W, 116, 'url(#asph)');
        o += line(115, 0, 115, 62, C.curb, 3) + line(235, 0, 235, 62, C.curb, 3);
        o += line(115, 178, 115, H, C.curb, 3) + line(235, 178, 235, H, C.curb, 3);
        o += line(0, 62, 115, 62, C.curb, 3) + line(235, 62, W, 62, C.curb, 3);
        o += line(0, 178, 115, 178, C.curb, 3) + line(235, 178, W, 178, C.curb, 3);
        o += line(175, 184, 233, 184, C.white, 5);
        o += crosswalk(118, 176, 114, 14, true);
        o += line(175, 188, 175, H, C.yel, 3, '12 16', 'sc-dash');
        if (rev) {
          o += light(254, 42, 'y');
          o += g(206, 206, 0, V.you());
          o += checkMark(206, 162);
          o += pill(298, 42, 'Ready to stop') + leader(260, 42, 260, 42);
        } else {
          o += light(254, 42, 'g');
          o += '<circle class="sc-pulse" cx="254" cy="54" r="10" fill="none" stroke="#2FBF71" stroke-width="2" opacity=".6"/>';
          o += g(206, 206, 0, V.you());
          o += pill(298, 42, 'Stale green') + leader(266, 42, 260, 42);
          o += pill(298, 206, 'YOU') + leader(280, 206, 222, 206);
        }
        break;
      }

      case "stop_no_line": {
        hasMove = false;
        /* City intersection with STOP sign on right corner and NO painted stop line or crosswalk lines */
        o += rect(0, 0, W, H, C.sidewalk);
        o += rect(115, 0, 120, H, 'url(#asph)') + rect(0, 62, W, 116, 'url(#asph)');
        o += line(115, 0, 115, 62, C.curb, 3) + line(235, 0, 235, 62, C.curb, 3);
        o += line(115, 178, 115, H, C.curb, 3) + line(235, 178, 235, H, C.curb, 3);
        o += line(0, 62, 115, 62, C.curb, 3) + line(235, 62, W, 62, C.curb, 3);
        o += line(0, 178, 115, 178, C.curb, 3) + line(235, 178, W, 178, C.curb, 3);
        o += line(173, 0, 173, 56, C.yel, 3) + line(177, 0, 177, 56, C.yel, 3);
        o += line(173, 184, 173, H, C.yel, 3) + line(177, 184, 177, H, C.yel, 3);
        /* STOP sign on near-right sidewalk */
        o += stopSign(256, 192);
        if (rev) {
          /* Highlight unmarked crosswalk zone (sidewalk-to-sidewalk) and YOU stopped right before it */
          o += rect(118, 178, 114, 16, '#2FBF71', ' opacity=".24"');
          o += line(175, 194, 233, 194, '#2FBF71', 3, '6 4');
          o += g(206, 214, 0, V.you());
          o += checkMark(206, 186);
          o += pill(62, 186, 'Crosswalk') + leader(96, 186, 118, 186);
        } else {
          o += g(206, 212, 0, V.you());
          o += pill(300, 192, 'STOP') + leader(280, 192, 266, 192);
          o += pill(298, 222, 'YOU') + leader(280, 222, 222, 216);
        }
        break;
      }

      case "rail_gate_rising": {
        hasMove = true;
        /* Railway crossing with red-white barrier gate angled half-up and red lights flashing */
        o += rect(0, 0, W, H, C.verge);
        o += rect(115, 0, 120, H, 'url(#asph)');
        o += line(115, 0, 115, H, C.white, 3) + line(235, 0, 235, H, C.white, 3);
        o += line(175, 0, 175, H, C.yel, 3, '16 24');
        /* Railway ballast + wooden ties + steel rails */
        o += rect(0, 66, W, 32, '#4A433B');
        for (var tx = 8; tx < W; tx += 18) o += rect(tx, 68, 6, 28, '#342D26');
        o += line(0, 74, W, 74, C.rail, 3.5) + line(0, 90, W, 90, C.rail, 3.5);
        /* Signal post on right */
        o += rect(248, 102, 6, 22, '#9AA1AA');
        if (rev) {
          /* Gate fully vertical (open), lights off, safe to cross */
          o += line(251, 108, 251, 56, '#F4F5F7', 5) + line(251, 108, 251, 56, '#FF3B30', 5, '8 8');
          var rgD = 'M 205 186 L 205 44';
          o += trailPath(rgD, true);
          o += pathMove(V.you(), rgD, { dur: 1150, delay: 150 });
          o += checkMark(205, 126);
          o += pill(298, 76, 'Fully up') + leader(270, 76, 254, 76);
        } else {
          /* Flashing red lights + half-raised barrier arm across right lane */
          o += '<circle class="sc-em1" cx="244" cy="112" r="5" fill="#FF3B30"/>' +
               '<circle class="sc-em2" cx="258" cy="112" r="5" fill="#FF3B30"/>';
          o += '<g class="sc-gate-rise">' +
            line(250, 118, 152, 118, '#F4F5F7', 6) +
            line(250, 118, 152, 118, '#FF3B30', 6, '10 10') +
          '</g>';
          o += g(205, 186, 0, V.you());
          o += pill(66, 118, 'Gate rising') + leader(104, 118, 150, 118);
          o += pill(298, 186, 'YOU') + leader(280, 186, 221, 186);
        }
        break;
      }

      case "rail_all_stop": {
        hasMove = false;
        /* Open railway crossing (gates UP, lights OFF) — spoiler-free pre-answer */
        o += rect(0, 0, W, H, C.verge);
        o += rect(115, 0, 120, H, 'url(#asph)');
        o += line(115, 0, 115, H, C.white, 3) + line(235, 0, 235, H, C.white, 3);
        o += line(175, 0, 175, H, C.yel, 3, '16 24');
        o += rect(0, 66, W, 32, '#4A433B');
        for (var tx2 = 8; tx2 < W; tx2 += 18) o += rect(tx2, 68, 6, 28, '#342D26');
        o += line(0, 74, W, 74, C.rail, 3.5) + line(0, 90, W, 90, C.rail, 3.5);
        /* Open gate post + crossbuck */
        o += rect(248, 102, 6, 22, '#9AA1AA');
        o += line(251, 108, 251, 56, '#F4F5F7', 5) + line(251, 108, 251, 56, '#FF3B30', 5, '8 8');
        o += '<circle cx="244" cy="112" r="4" fill="#3B4048"/><circle cx="258" cy="112" r="4" fill="#3B4048"/>';
        if (rev) {
          o += g(205, 166, 0, V.sbus(''));
          o += checkMark(205, 112);
          o += pill(298, 166, 'School bus') + leader(260, 166, 224, 166);
        } else {
          o += line(178, 118, 232, 118, C.white, 4);
          o += pill(298, 76, 'Gates up') + leader(268, 76, 254, 76);
        }
        break;
      }

      case "pass_speeds_up": {
        hasMove = true;
        /* Two-lane highway: YOU passing in left lane, silver car in right lane accelerates */
        o += rect(0, 0, W, H, C.verge);
        o += rect(95, 0, 10, H, C.gravel) + rect(245, 0, 10, H, C.gravel);
        o += rect(105, 0, 140, H, 'url(#asph)');
        o += line(105, 0, 105, H, C.white, 3) + line(245, 0, 245, H, C.white, 3);
        o += line(175, 0, 175, H, C.yel, 3, '16 24', 'sc-dash');
        if (rev) {
          o += g(210, 80, 0, V.car());
          var psuD = 'M 140 128 C 140 162 210 160 210 188';
          o += trailPath(psuD, true);
          o += pathMove(V.you('r'), psuD, { dur: 1200, orient: 'back-right' });
          o += checkMark(210, 184);
          o += pill(296, 184, 'Pull back in') + leader(258, 184, 226, 184);
        } else {
          o += '<g class="sc-drift-up">' + g(210, 126, 0, V.car()) + '</g>';
          /* Speed lines behind accelerating silver car */
          o += line(202, 158, 202, 176, '#A3ABB8', 1.5, '4 4') + line(218, 158, 218, 176, '#A3ABB8', 1.5, '4 4');
          o += g(140, 128, 0, V.you());
          o += pill(52, 128, 'YOU') + leader(70, 128, 124, 128);
          o += pill(298, 126, 'Speeds up') + leader(264, 126, 226, 126);
        }
        break;
      }

      case "park_entrance": {
        hasMove = false;
        /* City street with building marquee entrance on right sidewalk + distance bracket to YOU */
        o += rect(0, 0, W, H, C.sidewalk);
        o += rect(85, 0, 160, H, 'url(#asph)');
        o += line(85, 0, 85, H, C.curb, 3) + line(245, 0, 245, H, C.curb, 3);
        o += line(165, 0, 165, H, C.yel, 3, '16 24');
        /* Building facade + public entrance awning on right sidewalk */
        o += rect(274, 26, 70, 96, '#232832', ' rx="4" stroke="#4A515E" stroke-width="1.5"');
        o += rect(256, 54, 18, 40, '#C84B31', ' rx="3" stroke="#F4F5F7" stroke-width="1.2"');
        o += '<text x="309" y="70" font-size="8.5" font-weight="800" fill="#F2F4F7" text-anchor="middle" font-family="system-ui">PUBLIC</text>';
        o += '<text x="309" y="82" font-size="8.5" font-weight="800" fill="#A3ABB8" text-anchor="middle" font-family="system-ui">ENTRANCE</text>';
        o += g(218, 178, 0, V.you());
        o += distMark(242, 94, 242, 154, rev ? '6 m' : '?');
        if (rev) {
          o += checkMark(218, 126);
        } else {
          o += pill(146, 178, 'YOU') + leader(164, 178, 202, 178);
        }
        break;
      }

      case "being_followed": {
        hasMove = true;
        /* Night/dusk street: dark car tailing closely behind YOU */
        o += rect(0, 0, W, H, '#182028');
        o += rect(95, 0, 160, H, '#252A32');
        o += line(95, 0, 95, H, C.curb, 3) + line(255, 0, 255, H, C.curb, 3);
        o += line(175, 0, 175, H, C.yel, 3, '16 24', 'sc-dash');
        if (rev) {
          /* Police / busy lit pull-in on right */
          o += rect(258, 26, 84, 72, '#1E2A3A', ' rx="8" stroke="#4C8DFF" stroke-width="2"');
          o += '<text x="300" y="58" font-size="10" font-weight="800" fill="#F2F4F7" text-anchor="middle" font-family="system-ui">POLICE /</text>';
          o += '<text x="300" y="72" font-size="10" font-weight="700" fill="#4C8DFF" text-anchor="middle" font-family="system-ui">BUSY PLACE</text>';
          var bfD = 'M 215 120 Q 215 64 268 62';
          o += trailPath(bfD, true);
          o += pathMove(V.you('r'), bfD, { dur: 1150 });
          o += g(215, 188, 0, V.car('2'));
          o += checkMark(246, 66);
        } else {
          o += '<polygon class="sc-beam-pulse" points="205,164 225,164 235,126 195,126" fill="#FFF2C2" opacity=".32"/>';
          o += g(215, 102, 0, V.you());
          o += g(215, 184, 0, V.car('2'));
          o += pill(298, 102, 'YOU') + leader(280, 102, 231, 102);
          o += pill(298, 184, 'Following') + leader(264, 184, 231, 184);
        }
        break;
      }

      case "flashing_green": {
        hasMove = true;
        /* Two-lane road: volunteer firefighter's car behind YOU with flashing GREEN beacon */
        o += rect(0, 0, W, H, C.verge);
        o += rect(95, 0, 10, H, C.gravel) + rect(245, 0, 10, H, C.gravel);
        o += rect(105, 0, 140, H, 'url(#asph)');
        o += line(105, 0, 105, H, C.white, 3) + line(245, 0, 245, H, C.white, 3);
        o += line(175, 0, 175, H, C.yel, 3, '16 24', 'sc-dash');
        if (rev) {
          var fgD = 'M 210 116 C 210 88 242 88 242 58';
          o += trailPath(fgD, true);
          o += pathMove(V.you('r'), fgD, { dur: 1150 });
          o += g(204, 168, 0, V.car());
          o += '<circle class="sc-blink" cx="204" cy="158" r="10" fill="#2FBF71" opacity=".35"/><circle class="sc-blink" cx="204" cy="158" r="4.5" fill="#2FBF71"/>';
          o += checkMark(242, 62);
          o += pill(298, 62, 'Pull right') + leader(266, 62, 254, 62);
        } else {
          o += g(210, 96, 0, V.you());
          o += g(210, 184, 0, V.car());
          /* Bright flashing green light on roof/dash of volunteer firefighter's car */
          o += '<circle class="sc-blink" cx="210" cy="174" r="14" fill="#2FBF71" opacity=".32"/>' +
               '<circle class="sc-blink" cx="210" cy="174" r="5" fill="#2FBF71" stroke="#F4F5F7" stroke-width="1.2"/>';
          o += pill(298, 96, 'YOU') + leader(280, 96, 226, 96);
          o += pill(58, 174, 'Green light') + leader(96, 174, 198, 174);
        }
        break;
      }

      case "fog_patches": {
        hasMove = true;
        /* Two-lane road: lighter fog near YOU, thick dense fog bank ahead */
        o += rect(0, 0, W, H, C.verge);
        o += rect(95, 0, 10, H, C.gravel) + rect(245, 0, 10, H, C.gravel);
        o += rect(105, 0, 140, H, 'url(#asph)');
        o += line(105, 0, 105, H, C.white, 3) + line(245, 0, 245, H, C.white, 3);
        o += line(175, 0, 175, H, C.yel, 3, '16 24', 'sc-dash');
        /* Thick fog bank looming across top half of road */
        o += '<ellipse cx="175" cy="40" rx="185" ry="52" fill="#D5DFE9" opacity=".72"/>';
        o += '<ellipse cx="130" cy="64" rx="110" ry="30" fill="#CBD6E2" opacity=".55"/>';
        o += '<ellipse cx="230" cy="70" rx="110" ry="28" fill="#CBD6E2" opacity=".50"/>';
        /* Low beams on YOU */
        o += '<polygon points="200,152 220,152 234,116 186,116" fill="#FFF2C2" opacity=".24"/>';
        o += g(210, 176, 0, V.you());
        if (rev) {
          o += checkMark(210, 128);
          o += pill(298, 128, 'Stay slow') + leader(266, 128, 224, 128);
        } else {
          o += pill(62, 54, 'Thick fog') + leader(96, 54, 130, 54);
          o += pill(298, 176, 'YOU') + leader(280, 176, 226, 176);
        }
        break;
      }

      case "black_ice": {
        hasMove = true;
        /* Cold winter two-lane road with glossy, dark reflective black ice patch right ahead of YOU */
        o += rect(0, 0, W, H, '#28323D');
        /* Snowbanks along verges */
        o += rect(0, 0, 96, H, '#CBD5E1', ' opacity=".22"') + rect(254, 0, 96, H, '#CBD5E1', ' opacity=".22"');
        o += rect(105, 0, 140, H, '#262B33');
        o += line(105, 0, 105, H, C.white, 3) + line(245, 0, 245, H, C.white, 3);
        o += line(175, 0, 175, H, C.yel, 3, '16 24', 'sc-dash');
        /* Dark glossy black ice sheen + crisp specular reflection streaks */
        o += '<ellipse cx="195" cy="92" rx="46" ry="38" fill="#0B111A" opacity=".82"/>';
        o += '<line x1="168" y1="86" x2="196" y2="68" stroke="#E2EEFF" stroke-width="2.2" opacity=".6" stroke-linecap="round"/>';
        o += '<line x1="176" y1="102" x2="214" y2="78" stroke="#E2EEFF" stroke-width="1.6" opacity=".45" stroke-linecap="round"/>';
        o += '<line x1="194" y1="112" x2="224" y2="92" stroke="#E2EEFF" stroke-width="1.4" opacity=".4" stroke-linecap="round"/>';
        o += g(210, 180, 0, V.you());
        if (rev) {
          o += '<ellipse cx="195" cy="92" rx="48" ry="40" fill="none" stroke="#2FBF71" stroke-width="2.5" stroke-dasharray="6 4"/>';
          o += checkMark(210, 134);
          o += pill(62, 92, 'Black ice') + leader(96, 92, 148, 92);
        } else {
          o += pill(298, 180, 'YOU') + leader(280, 180, 226, 180);
        }
        break;
      }

      case "winter_stranded": {
        hasMove = false;
        /* Heavy winter storm: YOU stopped on right snow-covered shoulder with 4-way hazards blinking */
        o += rect(0, 0, W, H, '#323D4A');
        o += rect(0, 0, 96, H, '#E2E8F0', ' opacity=".35"') + rect(254, 0, 96, H, '#E2E8F0', ' opacity=".35"');
        o += rect(105, 0, 140, H, '#3E4752');
        o += line(105, 0, 105, H, '#CBD5E1', 2.5) + line(245, 0, 245, H, '#CBD5E1', 2.5);
        o += line(175, 0, 175, H, C.yel, 2.5, '16 24');
        /* YOU pulled onto right shoulder with all 4 hazard corners blinking */
        o += g(250, 146, 0, V.you());
        o += '<circle class="sc-blink" cx="237" cy="126" r="3.5" fill="#FFB020"/><circle class="sc-blink" cx="263" cy="126" r="3.5" fill="#FFB020"/>' +
             '<circle class="sc-blink" cx="237" cy="166" r="3.5" fill="#FFB020"/><circle class="sc-blink" cx="263" cy="166" r="3.5" fill="#FFB020"/>';
        /* Heavy blowing snow dots */
        o += '<g fill="#F4F5F7" opacity=".7">';
        for (var sx = 16; sx < W; sx += 26) for (var sy = 12; sy < H; sy += 28) o += '<circle cx="' + ((sx + sy * 3) % W) + '" cy="' + sy + '" r="2.1"/>';
        o += '</g>';
        if (rev) {
          o += '<circle cx="250" cy="146" r="34" fill="none" stroke="#2FBF71" stroke-width="2.5"/>';
          o += checkMark(250, 96);
          o += pill(146, 146, 'Stay inside') + leader(182, 146, 216, 146);
        } else {
          o += pill(164, 146, 'YOU (hazards)') + leader(210, 146, 234, 146);
        }
        break;
      }

    }
    return '<svg class="sc-svg' + (rev ? ' sc-post' : ' sc-pre') + '" viewBox="0 0 350 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Road diagram"' + (hasMove ? ' data-has-move="1"' : '') + '>' + o + '</svg>';
  }

  /* ---------- Verticalized Generic Backgrounds (350x240, driving UP) ---------- */
  function genericBg(name, night) {
    var vg = night ? C.vergeN : C.verge;
    var asp = night ? '#1B2028' : asp;
    var o = defs();
    switch (name) {
      case "road2":
        return o + rect(0, 0, W, H, vg) + rect(105, 0, 10, H, C.gravel) + rect(235, 0, 10, H, C.gravel) +
          rect(115, 0, 120, H, asp) +
          line(115, 0, 115, H, C.white, 3) + line(235, 0, 235, H, C.white, 3) +
          line(175, 0, 175, H, C.yel, 3, '16 24');
      case "road2s":
        return o + rect(0, 0, W, H, vg) + rect(105, 0, 10, H, C.gravel) + rect(235, 0, 10, H, C.gravel) +
          rect(115, 0, 120, H, asp) +
          line(115, 0, 115, H, C.white, 3) + line(235, 0, 235, H, C.white, 3) +
          line(173, 0, 173, H, C.yel, 3) + line(177, 0, 177, H, C.yel, 3);
      case "road4":
        return o + rect(0, 0, W, H, vg) + rect(45, 0, 10, H, C.gravel) + rect(295, 0, 10, H, C.gravel) +
          rect(55, 0, 240, H, asp) +
          line(55, 0, 55, H, C.white, 3) + line(295, 0, 295, H, C.white, 3) +
          line(173, 0, 173, H, C.yel, 3) + line(177, 0, 177, H, C.yel, 3) +
          line(115, 0, 115, H, C.white, 3, '16 24') + line(235, 0, 235, H, C.white, 3, '16 24');
      case "oneway":
        return o + rect(0, 0, W, H, C.sidewalk) + rect(85, 0, 180, H, asp) +
          line(85, 0, 85, H, C.curb, 3) + line(265, 0, 265, H, C.curb, 3) +
          line(145, 0, 145, H, C.white, 3, '16 24') + line(205, 0, 205, H, C.white, 3, '16 24');
      case "tram":
        return o + rect(0, 0, W, H, C.sidewalk) + rect(55, 0, 240, H, asp) +
          line(55, 0, 55, H, C.curb, 3) + line(295, 0, 295, H, C.curb, 3) +
          line(173, 0, 173, H, C.yel, 3) + line(177, 0, 177, H, C.yel, 3) +
          line(115, 0, 115, H, C.white, 3, '16 24') + line(235, 0, 235, H, C.white, 3, '16 24') +
          line(141, 0, 141, H, C.rail, 2) + line(149, 0, 149, H, C.rail, 2) +
          line(201, 0, 201, H, C.rail, 2) + line(209, 0, 209, H, C.rail, 2);
      case "median":
        return o + rect(0, 0, W, H, vg) + rect(55, 0, 108, H, asp) + rect(163, 0, 24, H, vg) + rect(187, 0, 108, H, asp) +
          line(109, 0, 109, H, C.white, 3, '16 24') + line(241, 0, 241, H, C.white, 3, '16 24');
      case "freeway":
        return o + rect(0, 0, W, H, vg) + rect(75, 0, 10, H, C.gravel) + rect(265, 0, 10, H, C.gravel) +
          rect(85, 0, 180, H, asp) +
          line(85, 0, 85, H, C.white, 3) + line(265, 0, 265, H, C.white, 3) +
          line(145, 0, 145, H, C.white, 3, '16 24') + line(205, 0, 205, H, C.white, 3, '16 24');
      case "curb":
        return o + rect(0, 0, W, H, C.sidewalk) + rect(95, 0, 160, H, asp) +
          line(95, 0, 95, H, C.curb, 3) + line(255, 0, 255, H, C.curb, 3) +
          line(175, 0, 175, H, C.yel, 3, '16 24');
      case "bridge":
        return o + rect(0, 0, W, H, '#1D3E5E') + rect(0, 180, W, 60, vg) +
          rect(115, 0, 120, H, asp) +
          line(113, 0, 113, 180, C.curb, 5) + line(237, 0, 237, 180, C.curb, 5) +
          line(173, 0, 173, H, C.yel, 3) + line(177, 0, 177, H, C.yel, 3);
      case "rail":
        return o + rect(0, 0, W, H, vg) + rect(115, 0, 120, H, asp) +
          line(175, 0, 175, H, C.yel, 3, '16 24') +
          rect(0, 68, W, 28, '#4A433B') + line(0, 74, W, 74, C.rail, 3) + line(0, 90, W, 90, C.rail, 3);
      case "work":
        return genericBg("road2", night) +
          '<g fill="#FF6A00" stroke="#F4F5F7" stroke-width="1">' +
          '<polygon points="196,74 204,74 200,64"/><polygon points="196,104 204,104 200,94"/><polygon points="196,134 204,134 200,124"/>' +
          '</g>';
      case "tunnel":
        return o + rect(0, 0, W, H, '#253240') + rect(115, 0, 120, H, asp) +
          '<path d="M105 90 Q175 18 245 90 L245 0 L105 0 Z" fill="#181C22"/>' +
          '<path d="M115 90 Q175 30 235 90 L235 0 L115 0 Z" fill="#0B0D10"/>' +
          line(175, 90, 175, H, C.yel, 3, '16 24');
      case "inter":
      case "interx": {
        var ix = o + rect(0, 0, W, H, C.sidewalk) +
          rect(115, 0, 120, H, asp) + rect(0, 62, W, 116, asp) +
          line(115, 0, 115, 62, C.curb, 3) + line(235, 0, 235, 62, C.curb, 3) +
          line(115, 178, 115, H, C.curb, 3) + line(235, 178, 235, H, C.curb, 3) +
          line(0, 62, 115, 62, C.curb, 3) + line(235, 62, W, 62, C.curb, 3) +
          line(0, 178, 115, 178, C.curb, 3) + line(235, 178, W, 178, C.curb, 3) +
          line(173, 0, 173, 56, C.yel, 3) + line(177, 0, 177, 56, C.yel, 3) +
          line(173, 184, 173, H, C.yel, 3) + line(177, 184, 177, H, C.yel, 3) +
          line(0, 118, 108, 118, C.yel, 3) + line(0, 122, 108, 122, C.yel, 3) +
          line(242, 118, W, 118, C.yel, 3) + line(242, 122, W, 122, C.yel, 3) +
          line(175, 184, 233, 184, C.white, 5);
        if (name === "interx") {
          ix += crosswalk(118, 176, 114, 14, true) + crosswalk(118, 50, 114, 14, true) +
                crosswalk(100, 66, 14, 108, false) + crosswalk(236, 66, 14, 108, false);
        }
        return ix;
      }
      case "round":
        return o + rect(0, 0, W, H, C.sidewalk) +
          rect(140, 0, 70, H, asp) + rect(0, 85, W, 70, asp) +
          '<circle cx="175" cy="120" r="76" fill="url(#asph)" stroke="' + C.curb + '" stroke-width="3"/>' +
          '<circle cx="175" cy="120" r="32" fill="' + C.verge + '" stroke="' + C.curb + '" stroke-width="3"/>';
      case "lot":
        return o + rect(0, 0, W, H, C.sidewalk) + rect(85, 0, 180, H, asp) +
          line(175, 0, 175, H, C.white, 3, '16 24');
      default:
        return o + rect(0, 0, W, H, '#15181D');
    }
  }

  function weather(mods) {
    var o = '';
    if (mods.indexOf('rain') >= 0) {
      o += '<g stroke="#8BB8FF" stroke-width="1.4" opacity=".45">';
      for (var i = 15; i < W; i += 28) for (var j = 10; j < H; j += 40) o += line(i, j, i - 6, j + 12, '#8BB8FF', 1.4);
      o += '</g>';
    }
    if (mods.indexOf('snow') >= 0) {
      o += '<g fill="#F4F5F7" opacity=".65">';
      for (var s = 18; s < W; s += 30) for (var t = 14; t < H; t += 36) o += '<circle cx="' + ((s + t) % W) + '" cy="' + t + '" r="2.2"/>';
      o += '</g>';
    }
    if (mods.indexOf('fog') >= 0) {
      o += rect(0, 0, W, H, '#C8D4E3', ' opacity=".22"');
    }
    if (mods.indexOf('ice') >= 0) {
      o += '<ellipse cx="175" cy="120" rx="52" ry="26" fill="#93C5FD" opacity=".22"/>';
    }
    return o;
  }

  /* Icon / stat cards (ic;type;label;sub) — upgraded to Saul dark tokens (NO yellow UI!) */
  function iconCard(parts, num, rev) {
    var kind = parts[1] || '', lbl = (parts[2] || '').replace('#', rev && num ? num : '?'), sub = parts[3] || '';
    var ic = '';
    switch (kind) {
      case "hov": ic = '<polygon points="175,46 211,98 175,150 139,98" fill="none" stroke="#4C8DFF" stroke-width="5"/><text x="175" y="106" font-size="22" font-weight="800" fill="#F2F4F7" text-anchor="middle" font-family="system-ui">HOV</text>'; break;
      case "gplate": ic = rect(112, 62, 126, 72, '#15181D', ' rx="10" stroke="#2FBF71" stroke-width="3"') + '<text x="175" y="106" font-size="22" font-weight="800" fill="#2FBF71" text-anchor="middle" font-family="system-ui">GV · EV</text>'; break;
      case "belt": ic = '<circle cx="175" cy="96" r="44" fill="#1E222A" stroke="#2A2F38" stroke-width="2"/><line x1="145" y1="68" x2="205" y2="124" stroke="#4C8DFF" stroke-width="10" stroke-linecap="round"/><rect x="167" y="88" width="16" height="16" rx="3" fill="#F2F4F7"/>'; break;
      case "child": ic = '<circle cx="175" cy="76" r="18" fill="#4C8DFF"/><path d="M148 134 Q175 102 202 134" fill="#4C8DFF"/>'; break;
      case "phone": ic = rect(151, 52, 48, 86, '#1E222A', ' rx="10" stroke="#FF5A5F" stroke-width="3"') + line(140, 62, 210, 128, '#FF5A5F', 4); break;
      case "bac": ic = '<circle cx="175" cy="96" r="44" fill="#1E222A" stroke="#FF5A5F" stroke-width="3"/><text x="175" y="104" font-size="24" font-weight="800" fill="#F2F4F7" text-anchor="middle" font-family="system-ui">BAC</text>'; break;
      case "pts": ic = '<circle cx="175" cy="96" r="44" fill="#1E222A" stroke="#4C8DFF" stroke-width="3"/><text x="175" y="105" font-size="26" font-weight="800" fill="#F2F4F7" text-anchor="middle" font-family="system-ui">PTS</text>'; break;
      case "clock": ic = '<circle cx="175" cy="96" r="42" fill="#1E222A" stroke="#4C8DFF" stroke-width="3"/><line x1="175" y1="96" x2="175" y2="70" stroke="#F2F4F7" stroke-width="4" stroke-linecap="round"/><line x1="175" y1="96" x2="196" y2="104" stroke="#4C8DFF" stroke-width="4" stroke-linecap="round"/>'; break;
      case "g1": ic = '<circle cx="175" cy="96" r="40" fill="#1E222A" stroke="#4C8DFF" stroke-width="3"/><text x="175" y="104" font-size="22" font-weight="800" fill="#F2F4F7" text-anchor="middle" font-family="system-ui">G1</text>'; break;
      case "lic": ic = rect(108, 52, 134, 88, '#1E222A', ' rx="10" stroke="#4C8DFF" stroke-width="3"') + '<circle cx="140" cy="86" r="14" fill="#4C8DFF"/>' + '<path d="M122 122 Q140 100 158 122" fill="#4C8DFF"/>' + rect(168, 74, 58, 7, '#F2F4F7', ' rx="3"') + rect(168, 90, 46, 6, '#9AA1AA', ' rx="3"') + rect(168, 104, 52, 6, '#9AA1AA', ' rx="3"'); break;
      case "sun": ic = '<circle cx="175" cy="96" r="26" fill="#FFB020"/>' + '<g stroke="#FFB020" stroke-width="5" stroke-linecap="round"><line x1="175" y1="48" x2="175" y2="60"/><line x1="175" y1="132" x2="175" y2="144"/><line x1="127" y1="96" x2="139" y2="96"/><line x1="211" y1="96" x2="223" y2="96"/><line x1="141" y1="62" x2="149" y2="70"/><line x1="201" y1="122" x2="209" y2="130"/><line x1="141" y1="130" x2="149" y2="122"/><line x1="201" y1="70" x2="209" y2="62"/></g>'; break;
      case "mirror": ic = rect(118, 62, 114, 52, '#1E222A', ' rx="16" stroke="#4C8DFF" stroke-width="4"') + rect(166, 114, 18, 22, '#4C8DFF', ' rx="3"') + '<path d="M136 80 L168 74" stroke="#F2F4F7" stroke-width="3" stroke-linecap="round" opacity=".7"/>'; break;
      case "wheel": ic = '<circle cx="175" cy="96" r="42" fill="none" stroke="#4C8DFF" stroke-width="8"/><circle cx="175" cy="96" r="12" fill="#F2F4F7"/><line x1="175" y1="108" x2="175" y2="136" stroke="#4C8DFF" stroke-width="7" stroke-linecap="round"/><line x1="164" y1="90" x2="138" y2="78" stroke="#4C8DFF" stroke-width="7" stroke-linecap="round"/><line x1="186" y1="90" x2="212" y2="78" stroke="#4C8DFF" stroke-width="7" stroke-linecap="round"/>'; break;
      case "speed": ic = '<path d="M128 118 A48 48 0 1 1 222 118" fill="none" stroke="#4C8DFF" stroke-width="8" stroke-linecap="round"/><line x1="175" y1="112" x2="206" y2="78" stroke="#F2F4F7" stroke-width="5" stroke-linecap="round"/><circle cx="175" cy="112" r="7" fill="#FF5A5F"/>'; break;
      case "cruise": ic = '<circle cx="175" cy="96" r="40" fill="#1E222A" stroke="#4C8DFF" stroke-width="4"/><circle cx="175" cy="96" r="16" fill="none" stroke="#F2F4F7" stroke-width="4"/><line x1="175" y1="56" x2="175" y2="70" stroke="#F2F4F7" stroke-width="4"/><line x1="175" y1="122" x2="175" y2="136" stroke="#F2F4F7" stroke-width="4"/>'; break;
      case "radar": ic = rect(132, 70, 86, 52, '#1E222A', ' rx="8" stroke="#FF5A5F" stroke-width="3"') + '<circle cx="158" cy="96" r="8" fill="#FF5A5F"/>' + rect(176, 88, 30, 6, '#F2F4F7', ' rx="2"') + rect(176, 100, 22, 6, '#9AA1AA', ' rx="2"') + line(128, 64, 222, 130, '#FF5A5F', 5); break;
      case "police": ic = '<path d="M175 48 L214 64 L214 98 Q214 130 175 146 Q136 130 136 98 L136 64 Z" fill="#1E222A" stroke="#4C8DFF" stroke-width="4"/><polygon points="175,72 182,90 201,90 186,101 192,120 175,109 158,120 164,101 149,90 168,90" fill="#F2F4F7"/>'; break;
      case "ev": ic = '<g transform="translate(150 102)">' +
        '<path d="M-46 8 L-40 -6 Q-34 -22 -16 -24 L18 -24 Q34 -22 42 -6 L50 8 Q54 8 54 14 L54 20 Q54 24 48 24 L-46 24 Q-52 24 -52 18 L-52 14 Q-52 8 -46 8 Z" fill="#4C8DFF"/>' +
        '<path d="M-28 -6 Q-24 -18 -12 -18 L14 -18 Q26 -16 32 -6 Z" fill="#0D1726"/>' +
        '<circle cx="-30" cy="24" r="8" fill="#0B0D10" stroke="#F2F4F7" stroke-width="2.5"/>' +
        '<circle cx="32" cy="24" r="8" fill="#0B0D10" stroke="#F2F4F7" stroke-width="2.5"/>' +
        '<path d="M4 -12 L-4 0 L3 0 L-2 12 L12 -4 L4 -4 Z" fill="#F2F4F7"/>' +
        '</g>' +
        '<path d="M214 80 Q228 98 214 116" fill="none" stroke="#9AA1AA" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M224 70 Q244 98 224 126" fill="none" stroke="#9AA1AA" stroke-width="4" stroke-linecap="round" opacity=".6"/>' +
        line(206, 62, 246, 132, '#FF5A5F', 5); break;
      case "people": ic = '<circle cx="168" cy="62" r="12" fill="#4C8DFF"/><path d="M168 78 L168 108 L196 108" fill="none" stroke="#4C8DFF" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="176" cy="124" r="20" fill="none" stroke="#F2F4F7" stroke-width="5"/><circle cx="176" cy="124" r="5" fill="#F2F4F7"/><line x1="196" y1="108" x2="210" y2="122" stroke="#4C8DFF" stroke-width="6" stroke-linecap="round"/>'; break;
      case "horn": ic = '<path d="M132 86 L168 86 L206 62 L206 130 L168 106 L132 106 Z" fill="#4C8DFF"/><rect x="122" y="88" width="14" height="16" rx="3" fill="#F2F4F7"/><path d="M218 78 Q232 96 218 114" fill="none" stroke="#FFB020" stroke-width="4" stroke-linecap="round"/><path d="M228 68 Q248 96 228 124" fill="none" stroke="#FFB020" stroke-width="4" stroke-linecap="round"/>'; break;
      case "pedal": ic = rect(128, 58, 36, 78, '#1E222A', ' rx="8" stroke="#4C8DFF" stroke-width="3"') + rect(186, 70, 36, 66, '#1E222A', ' rx="8" stroke="#F2F4F7" stroke-width="3"') + '<text x="146" y="104" font-size="13" font-weight="800" fill="#4C8DFF" text-anchor="middle" font-family="system-ui">B</text>' + '<text x="204" y="110" font-size="13" font-weight="800" fill="#F2F4F7" text-anchor="middle" font-family="system-ui">G</text>'; break;
      case "hill": ic = '<path d="M112 140 L168 62 L206 104 L238 140 Z" fill="#24382B" stroke="#2FBF71" stroke-width="3"/><path d="M150 118 L176 86" stroke="#F2F4F7" stroke-width="4" stroke-linecap="round"/>'; break;
      case "gear": ic = '<g transform="translate(168 100)"><rect x="-46" y="-16" width="78" height="30" rx="6" fill="#C9CED6"/><rect x="20" y="-28" width="28" height="42" rx="5" fill="#9AA1AA"/><rect x="-38" y="-8" width="16" height="12" rx="2" fill="#1E222A"/><rect x="-16" y="-8" width="16" height="12" rx="2" fill="#1E222A"/><rect x="6" y="-8" width="12" height="12" rx="2" fill="#1E222A"/><circle cx="-30" cy="20" r="7" fill="#0B0D10" stroke="#F2F4F7" stroke-width="2"/><circle cx="4" cy="20" r="7" fill="#0B0D10" stroke="#F2F4F7" stroke-width="2"/><circle cx="32" cy="20" r="7" fill="#0B0D10" stroke="#F2F4F7" stroke-width="2"/></g>'; break;
      case "key": ic = '<circle cx="150" cy="96" r="20" fill="none" stroke="#FFB020" stroke-width="7"/><rect x="166" y="90" width="62" height="12" rx="3" fill="#FFB020"/><rect x="206" y="102" width="8" height="16" rx="2" fill="#FFB020"/><rect x="220" y="102" width="8" height="12" rx="2" fill="#FFB020"/>'; break;
      case "lock": ic = '<rect x="140" y="90" width="70" height="52" rx="8" fill="#1E222A" stroke="#FFB020" stroke-width="4"/><path d="M154 90 L154 74 Q175 50 196 74 L196 90" fill="none" stroke="#FFB020" stroke-width="6"/><circle cx="175" cy="114" r="6" fill="#F2F4F7"/>'; break;
      case "zzz": ic = '<text x="150" y="118" font-size="54" font-weight="800" fill="#4C8DFF" font-family="system-ui">Z</text><text x="188" y="86" font-size="34" font-weight="800" fill="#7BB0FF" font-family="system-ui">z</text><text x="214" y="64" font-size="22" font-weight="800" fill="#9AA1AA" font-family="system-ui">z</text>'; break;
      case "eye": ic = '<path d="M112 96 Q175 48 238 96 Q175 144 112 96 Z" fill="#1E222A" stroke="#4C8DFF" stroke-width="4"/><circle cx="175" cy="96" r="18" fill="#4C8DFF"/><circle cx="175" cy="96" r="8" fill="#0B0D10"/>'; break;
      case "gas": ic = rect(132, 58, 62, 84, '#1E222A', ' rx="8" stroke="#4C8DFF" stroke-width="3"') + rect(142, 70, 42, 24, '#4C8DFF', ' rx="3"') + '<path d="M194 78 L214 78 L214 118 Q214 130 224 130" fill="none" stroke="#F2F4F7" stroke-width="5" stroke-linecap="round"/><rect x="218" y="112" width="12" height="22" rx="3" fill="#F2F4F7"/>'; break;
      case "abs": ic = '<circle cx="175" cy="96" r="40" fill="none" stroke="#4C8DFF" stroke-width="8"/><circle cx="175" cy="96" r="16" fill="#1E222A" stroke="#F2F4F7" stroke-width="3"/><text x="175" y="102" font-size="14" font-weight="800" fill="#F2F4F7" text-anchor="middle" font-family="system-ui">ABS</text>'; break;
      case "tire": ic = '<circle cx="175" cy="96" r="44" fill="#0B0D10" stroke="#C9CED6" stroke-width="8"/><circle cx="175" cy="96" r="20" fill="#1E222A" stroke="#9AA1AA" stroke-width="4"/><circle cx="175" cy="96" r="6" fill="#F2F4F7"/>'; break;
      case "money": ic = rect(112, 64, 126, 66, '#1E3A2A', ' rx="8" stroke="#2FBF71" stroke-width="3"') + '<circle cx="175" cy="97" r="18" fill="none" stroke="#2FBF71" stroke-width="3"/><text x="175" y="105" font-size="22" font-weight="800" fill="#F2F4F7" text-anchor="middle" font-family="system-ui">$</text>'; break;
      case "first": ic = rect(132, 58, 86, 78, '#F2F4F7', ' rx="10"') + rect(166, 72, 18, 50, '#FF5A5F', ' rx="2"') + rect(150, 88, 50, 18, '#FF5A5F', ' rx="2"'); break;
      case "doc": ic = rect(132, 48, 86, 100, '#F2F4F7', ' rx="6"') + rect(146, 68, 58, 6, '#4C8DFF', ' rx="2"') + rect(146, 84, 58, 6, '#9AA1AA', ' rx="2"') + rect(146, 100, 44, 6, '#9AA1AA', ' rx="2"') + rect(146, 116, 52, 6, '#9AA1AA', ' rx="2"'); break;
      case "blanket": ic = '<path d="M120 78 Q175 52 230 78 L222 136 Q175 152 128 136 Z" fill="#4C8DFF"/><path d="M132 92 Q175 76 218 92" fill="none" stroke="#F2F4F7" stroke-width="4"/>'; break;
      case "crash": ic = '<g transform="translate(146 100)"><rect x="-26" y="-14" width="40" height="26" rx="6" fill="#4C8DFF"/></g><g transform="translate(206 100)"><rect x="-14" y="-14" width="40" height="26" rx="6" fill="#D9534F"/></g><path d="M172 78 L180 96 L170 96 L182 118" fill="none" stroke="#FFB020" stroke-width="4" stroke-linejoin="round"/>'; break;
      case "engine": ic = rect(128, 74, 94, 50, '#1E222A', ' rx="8" stroke="#4C8DFF" stroke-width="3"') + rect(146, 58, 28, 18, '#4C8DFF', ' rx="3"') + rect(186, 62, 22, 14, '#9AA1AA', ' rx="3"') + '<circle cx="175" cy="100" r="12" fill="none" stroke="#F2F4F7" stroke-width="4"/>'; break;
      case "cal": ic = rect(124, 58, 102, 86, '#1E222A', ' rx="8" stroke="#4C8DFF" stroke-width="3"') + rect(124, 58, 102, 22, '#4C8DFF', ' rx="8"') + rect(142, 48, 8, 18, '#F2F4F7', ' rx="2"') + rect(200, 48, 8, 18, '#F2F4F7', ' rx="2"') + '<g fill="#F2F4F7"><circle cx="146" cy="100" r="4"/><circle cx="175" cy="100" r="4"/><circle cx="204" cy="100" r="4"/><circle cx="146" cy="120" r="4"/><circle cx="175" cy="120" r="4"/><circle cx="204" cy="120" r="4"/></g>'; break;
      case "seat": ic = '<path d="M146 58 L146 112 Q146 128 162 128 L206 128 L206 112 L166 112 L166 58 Z" fill="#4C8DFF"/><rect x="158" y="128" width="56" height="12" rx="4" fill="#7BB0FF"/>'; break;
      case "exhaust": ic = rect(120, 100, 70, 16, '#9AA1AA', ' rx="6"') + '<path d="M190 108 Q214 108 214 90" fill="none" stroke="#9AA1AA" stroke-width="8" stroke-linecap="round"/><g fill="#C9CED6" opacity=".8"><circle cx="226" cy="78" r="8"/><circle cx="240" cy="66" r="6"/><circle cx="214" cy="64" r="5"/></g>'; break;
      case "angry": ic = '<circle cx="175" cy="96" r="42" fill="#1E222A" stroke="#FF5A5F" stroke-width="4"/><line x1="150" y1="78" x2="166" y2="86" stroke="#FF5A5F" stroke-width="4" stroke-linecap="round"/><line x1="200" y1="78" x2="184" y2="86" stroke="#FF5A5F" stroke-width="4" stroke-linecap="round"/><circle cx="158" cy="94" r="4" fill="#F2F4F7"/><circle cx="192" cy="94" r="4" fill="#F2F4F7"/><path d="M156 122 Q175 108 194 122" fill="none" stroke="#F2F4F7" stroke-width="4" stroke-linecap="round"/>'; break;
      case "plate": ic = rect(108, 68, 134, 58, '#F2F4F7', ' rx="8" stroke="#4C8DFF" stroke-width="3"') + '<text x="175" y="106" font-size="22" font-weight="800" fill="#1E222A" text-anchor="middle" font-family="system-ui">PLATE</text>'; break;
      case "weight": ic = '<g transform="translate(150 104)"><rect x="-34" y="-16" width="52" height="28" rx="5" fill="#C9CED6"/><circle cx="-20" cy="18" r="7" fill="#0B0D10" stroke="#F2F4F7" stroke-width="2"/><circle cx="8" cy="18" r="7" fill="#0B0D10" stroke="#F2F4F7" stroke-width="2"/></g><rect x="196" y="70" width="28" height="54" rx="4" fill="#4C8DFF"/><text x="210" y="104" font-size="16" font-weight="800" fill="#F2F4F7" text-anchor="middle" font-family="system-ui">kg</text>'; break;
      case "hazard": ic = '<polygon points="175,50 226,140 124,140" fill="#1E222A" stroke="#FFB020" stroke-width="5"/><rect x="170" y="78" width="10" height="34" rx="3" fill="#FFB020"/><circle cx="175" cy="124" r="5" fill="#FFB020"/>'; break;
      case "test": ic = rect(132, 52, 86, 96, '#F2F4F7', ' rx="6"') + rect(154, 42, 42, 16, '#4C8DFF', ' rx="4"') + '<path d="M148 86 L158 96 L176 76" fill="none" stroke="#2FBF71" stroke-width="5" stroke-linecap="round"/><rect x="184" y="84" width="22" height="6" rx="2" fill="#9AA1AA"/><path d="M148 114 L158 124 L176 104" fill="none" stroke="#2FBF71" stroke-width="5" stroke-linecap="round"/><rect x="184" y="112" width="22" height="6" rx="2" fill="#9AA1AA"/>'; break;
      case "snowcar": ic = '<g transform="translate(175 104)"><rect x="-36" y="-14" width="72" height="28" rx="8" fill="#4C8DFF"/><rect x="-18" y="-30" width="36" height="18" rx="5" fill="#7BB0FF"/><circle cx="-20" cy="18" r="7" fill="#0B0D10" stroke="#F2F4F7" stroke-width="2"/><circle cx="20" cy="18" r="7" fill="#0B0D10" stroke="#F2F4F7" stroke-width="2"/></g><g fill="#F2F4F7"><circle cx="122" cy="62" r="3"/><circle cx="150" cy="52" r="2.5"/><circle cx="200" cy="56" r="3"/><circle cx="228" cy="70" r="2.5"/><circle cx="136" cy="150" r="2.5"/><circle cx="214" cy="148" r="3"/></g>'; break;
      case "g2": ic = rect(108, 52, 134, 88, '#1E222A', ' rx="10" stroke="#2FBF71" stroke-width="3"') + '<circle cx="140" cy="86" r="14" fill="#2FBF71"/>' + '<path d="M122 122 Q140 100 158 122" fill="#2FBF71"/>' + '<text x="198" y="106" font-size="26" font-weight="800" fill="#F2F4F7" text-anchor="middle" font-family="system-ui">G2</text>'; break;
      default: ic = '<circle cx="175" cy="96" r="40" fill="#1E222A" stroke="#4C8DFF" stroke-width="3"/><path d="M175 70 L175 104" stroke="#F2F4F7" stroke-width="6" stroke-linecap="round"/><circle cx="175" cy="118" r="4" fill="#F2F4F7"/>'; break;
    }
    var out = rect(0, 0, W, H, '#15181D') + ic;
    if (lbl) out += '<text x="175" y="186" font-size="20" font-weight="700" fill="#F2F4F7" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif">' + lbl + '</text>';
    if (sub) out += '<text x="175" y="210" font-size="13" font-weight="600" fill="#A3ABB8" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif">' + sub + '</text>';
    return '<svg class="sc-svg sc-ic" viewBox="0 0 350 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Rule graphic">' + out + '</svg>';
  }

  /* Transform old horizontal 320x160 coordinates to vertical 350x240 driving UP */
  function mapH(x, y) {
    /* old x: 0..320 (left->right travel) => new y: 220..20 (bottom->top travel) */
    /* old y: 0..160 (top=left, bot=right) => new x: 55..295 (left->right) */
    return [55 + (y / 160) * 240, 224 - (x / 320) * 204];
  }
  /* Transform old intersection 320x160 coordinates to 350x240 (already facing UP) */
  function mapI(x, y) {
    return [175 + (x - 160) * 1.15, 120 + (y - 80) * 1.45];
  }

  function render(spec, num, rev) {
    if (!spec) return '';
    if (spec.indexOf('v:') === 0) return bespoke(spec.slice(2), rev);
    var parts = spec.split(';');
    if (parts[0] === 'ic') return iconCard(parts, num, rev);
    var bgSpec = parts[0].split('+'), bgName = bgSpec[0], mods = bgSpec.slice(1);
    var night = mods.indexOf('night') >= 0;
    var isInter = bgName === 'inter' || bgName === 'interx' || bgName === 'round';
    var pt = isInter ? mapI : mapH;
    var o = genericBg(bgName, night);
    var labelCount = 0;

    for (var i = 1; i < parts.length; i++) {
      var seg = parts[i];
      if (!seg) continue;
      var at = seg.indexOf('@');
      if (at < 0) continue;
      var k = seg.slice(0, at), a = seg.slice(at + 1).split(',');
      if (V[k]) {
        var p = pt(+a[0], +a[1]);
        var rawRot = +a[2] || 0;
        var rot = isInter ? (rawRot + 90) : rawRot;
        o += g(p[0], p[1], rot, V[k](a[3]));
        if (k === 'you' && labelCount < 3) {
          var lx = p[0] + 44 < W - 26 ? p[0] + 44 : p[0] - 44;
          o += pill(lx, p[1], 'YOU');
          labelCount++;
        }
      } else if (k === 'light') {
        var lp = pt(+a[0], +a[1]);
        o += light(lp[0], lp[1], a[2] || 'r');
      } else if (k === 'stop') {
        var sp = pt(+a[0], +a[1]);
        o += stopSign(sp[0], sp[1]);
      } else if (k === 'hyd') {
        var hp = pt(+a[0], +a[1]);
        o += hyd(hp[0], hp[1]);
      } else if (k === 'x') {
        if (rev) { var xp = pt(+a[0], +a[1]); o += xmark(xp[0], xp[1]); }
      } else if (k === 'ok') {
        if (rev) { var okp = pt(+a[0], +a[1]); o += checkMark(okp[0], okp[1]); }
      } else if (k === 'go' || k === 'arrow') {
        /* NEVER show correct-move arrow before answer! Only show dotted #2FBF71 trail after answer */
        if (rev) {
          var p1 = pt(+a[0], +a[1]), p2 = pt(+a[2], +a[3]);
          var d;
          if (a[5] != null && a[6] != null) {
            var pc = pt(+a[5], +a[6]);
            d = 'M ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + ' Q ' + pc[0].toFixed(1) + ' ' + pc[1].toFixed(1) + ' ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
          } else {
            d = 'M ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + ' L ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
          }
          o += trailPath(d, true);
        }
      } else if (k === 'dist') {
        var d1 = pt(+a[0], +a[1]), d2 = pt(+a[2], +a[3]);
        var dlbl = (a[4] || '').replace('#', rev && num ? num : '?');
        o += distMark(d1[0], d1[1], d2[0], d2[1], dlbl);
      } else if (k === 't' && labelCount < 3) {
        var tp = pt(+a[0], +a[1]);
        var ttxt = (a[2] || '').replace('#', rev && num ? num : '?');
        if (ttxt) { o += pill(tp[0], tp[1], ttxt); labelCount++; }
      } else if (k === 'rect') {
        var r1 = pt(+a[0], +a[1]);
        o += rect(r1[0] - 18, r1[1] - 10, 36, 20, a[4] || '#2FBF71', ' rx="4" opacity=".6"');
      }
    }
    o += weather(mods);
    return '<svg class="sc-svg' + (rev ? ' sc-post' : ' sc-pre') + '" viewBox="0 0 350 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Road diagram">' + o + '</svg>';
  }

  function shape(kind, col, sym, sub) {
    var bg = col || '#4C8DFF';
    var s = '';
    if (kind === 'oct') s = '<polygon points="150,48 200,48 235,83 235,133 200,168 150,168 115,133 115,83" fill="' + bg + '" stroke="#F4F5F7" stroke-width="4"/>';
    else if (kind === 'tri') s = '<polygon points="118,58 232,58 175,166" fill="#F4F5F7" stroke="#DA291C" stroke-width="8" stroke-linejoin="round"/>';
    else if (kind === 'dia') s = '<polygon points="175,44 238,107 175,170 112,107" fill="' + bg + '" stroke="#0B0D10" stroke-width="3"/>';
    else s = rect(122, 48, 106, 120, bg, ' rx="10" stroke="#F4F5F7" stroke-width="3"');
    var out = rect(0, 0, W, H, '#15181D') + s;
    if (sym) out += '<text x="175" y="116" font-size="22" font-weight="800" fill="#F4F5F7" text-anchor="middle" font-family="system-ui">' + sym + '</text>';
    if (sub) out += '<text x="175" y="210" font-size="13" font-weight="600" fill="#A3ABB8" text-anchor="middle" font-family="system-ui">' + sub + '</text>';
    return '<svg class="sc-svg" viewBox="0 0 350 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Sign shape">' + out + '</svg>';
  }

    /* Helper for anim.js: horizontal vehicle shapes (front = RIGHT / +X) using Saul dark-mode V shapes */
  function obj(kind, x, y, rot, a) {
    var fn = V[kind];
    if (!fn) {
      if (kind === 'stop') return stopSign(x || 0, y || 0);
      return '';
    }
    var r = (rot || 0) + 90;
    return '<g transform="translate(' + (x || 0) + ' ' + (y || 0) + ') rotate(' + r + ') scale(0.78)">' + fn(a) + '</g>';
  }
  /* Dark-mode Saul horizontal backgrounds (320x160 coords inside 350x240 canvas) for anim.js */
  function animBg(name) {
    var o = defs();
    if (name === 'inter') {
      return o + rect(-15, -40, W, H, C.sidewalk) +
        rect(118, -40, 84, H, 'url(#asph)') + rect(-15, 38, W, 84, 'url(#asph)') +
        line(118, -40, 118, 38, C.curb, 3) + line(202, -40, 202, 38, C.curb, 3) +
        line(118, 122, 118, 200, C.curb, 3) + line(202, 122, 202, 200, C.curb, 3) +
        line(-15, 38, 118, 38, C.curb, 3) + line(202, 38, 335, 38, C.curb, 3) +
        line(-15, 122, 118, 122, C.curb, 3) + line(202, 122, 335, 122, C.curb, 3) +
        line(160, -40, 160, 34, C.yel, 2.5) + line(160, 126, 160, 200, C.yel, 2.5) +
        line(-15, 80, 114, 80, C.yel, 2.5) + line(206, 80, 335, 80, C.yel, 2.5);
    }
    if (name === 'round') {
      return o + rect(-15, -40, W, H, C.sidewalk) +
        rect(134, -40, 52, H, 'url(#asph)') + rect(-15, 54, W, 52, 'url(#asph)') +
        '<circle cx="160" cy="80" r="62" fill="url(#asph)" stroke="' + C.curb + '" stroke-width="3"/>' +
        '<circle cx="160" cy="80" r="24" fill="' + C.verge + '" stroke="' + C.curb + '" stroke-width="3"/>';
    }
    if (name === 'rail') {
      return o + rect(-15, -40, W, H, C.verge) +
        rect(-15, 42, W, 76, 'url(#asph)') +
        line(-15, 42, 335, 42, C.white, 2.5) + line(-15, 118, 335, 118, C.white, 2.5) +
        line(-15, 80, 335, 80, C.yel, 2.5, '12 12') +
        rect(200, -40, 26, H, '#4A4F55') +
        line(206, -40, 206, 200, C.rail, 3) + line(220, -40, 220, 200, C.rail, 3);
    }
    if (name === 'median') {
      return o + rect(-15, -40, W, H, C.verge) +
        rect(-15, 22, W, 46, 'url(#asph)') + rect(-15, 68, W, 24, C.verge) + rect(-15, 92, W, 46, 'url(#asph)') +
        line(-15, 22, 335, 22, C.white, 2.5) + line(-15, 138, 335, 138, C.white, 2.5) +
        line(-15, 45, 335, 45, C.white, 2, '12 14') + line(-15, 115, 335, 115, C.white, 2, '12 14');
    }
    if (name === 'freeway' || name === 'merge') {
      return o + rect(-15, -40, W, H, C.verge) +
        rect(-15, 26, W, 108, 'url(#asph)') +
        line(-15, 26, 335, 26, C.white, 2.5) + line(-15, 134, 335, 134, C.white, 2.5) +
        line(-15, 62, 335, 62, C.white, 2, '14 18') + line(-15, 98, 335, 98, C.white, 2, '14 18');
    }
    if (name === 'oneway') {
      return o + rect(-15, -40, W, H, C.sidewalk) +
        rect(-15, 26, W, 108, 'url(#asph)') +
        line(-15, 26, 335, 26, C.curb, 3) + line(-15, 134, 335, 134, C.curb, 3) +
        line(-15, 62, 335, 62, C.white, 2, '14 18') + line(-15, 98, 335, 98, C.white, 2, '14 18');
    }
    /* road2 / default */
    return o + rect(-15, -40, W, H, C.verge) +
      rect(-15, 42, W, 76, 'url(#asph)') +
      line(-15, 42, 335, 42, C.white, 2.5) + line(-15, 118, 335, 118, C.white, 2.5) +
      line(-15, 80, 335, 80, C.yel, 2.5, '12 12');
  }


  /* ---------- v43: iOS Safari + Chromium rAF SVG Path-Follower Engine ---------- */
  var _loops = [];
  function _reduced() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  }
  function _ease(u) {
    return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  }
  function _ensurePaths(svg) {
    if (svg._scActors) return svg._scActors;
    var nodes = svg.querySelectorAll('.sc-path-actor');
    if (!nodes.length) return null;
    var ns = 'http://www.w3.org/2000/svg';
    var holder = svg.querySelector('.sc-mpaths');
    if (!holder) {
      holder = document.createElementNS(ns, 'g');
      holder.setAttribute('class', 'sc-mpaths');
      holder.setAttribute('opacity', '0');
      holder.setAttribute('pointer-events', 'none');
      svg.appendChild(holder);
    }
    var actors = [];
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var d = el.getAttribute('data-path') || '';
      var p = document.createElementNS(ns, 'path');
      p.setAttribute('d', d);
      p.setAttribute('fill', 'none');
      p.setAttribute('stroke', 'none');
      holder.appendChild(p);
      var total = 0;
      try { total = p.getTotalLength(); } catch (e) { total = 0; }
      actors.push({
        el: el,
        path: p,
        total: total,
        dur: Math.max(100, parseFloat(el.getAttribute('data-dur')) || 1150),
        delay: Math.max(0, parseFloat(el.getAttribute('data-delay')) || 0),
        orient: el.getAttribute('data-orient') || 'auto',
        loop: el.getAttribute('data-loop') === '1'
      });
    }
    svg._scActors = actors;
    return actors;
  }
  function _applyActor(a, u, op) {
    if (!a.total || !isFinite(a.total)) return;
    var uu = Math.max(0, Math.min(1, u));
    var len = uu * a.total;
    var pt = a.path.getPointAtLength(len);
    var deg = 0;
    if (a.orient === 'auto') {
      var eps = Math.min(2.5, Math.max(0.5, a.total * 0.015));
      var l1 = Math.max(0, len - eps);
      var l2 = Math.min(a.total, len + eps);
      if (l2 - l1 > 0.01) {
        var p1 = a.path.getPointAtLength(l1);
        var p2 = a.path.getPointAtLength(l2);
        deg = Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180 / Math.PI + 90;
      }
    } else if (a.orient.indexOf('fixed:') === 0) {
      deg = parseFloat(a.orient.slice(6)) || 0;
    } else if (a.orient === 'back-right') {
      deg = 18 * Math.sin(uu * Math.PI);
    }
    if (!isFinite(pt.x) || !isFinite(pt.y) || !isFinite(deg)) return;
    a.el.setAttribute('transform', 'translate(' + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1) + ') rotate(' + deg.toFixed(1) + ')');
    if (op != null) a.el.setAttribute('opacity', op.toFixed(2));
  }
  function _stopSvg(svg) {
    if (svg && svg._scRaf) {
      cancelAnimationFrame(svg._scRaf);
      svg._scRaf = 0;
    }
  }
  function _startSvg(svg) {
    _stopSvg(svg);
    var actors = _ensurePaths(svg);
    if (!actors || !actors.length) return;
    if (_reduced()) {
      for (var r = 0; r < actors.length; r++) _applyActor(actors[r], actors[r].loop ? 0 : 1, 1);
      return;
    }
    var t0 = performance.now();
    var pauseMs = 650;
    function tick(now) {
      if (!svg.isConnected) { svg._scRaf = 0; return; }
      var elapsed = now - t0;
      var keepGoing = false;
      for (var i = 0; i < actors.length; i++) {
        var a = actors[i];
        if (a.loop) {
          keepGoing = true;
          var cycle = a.dur + pauseMs;
          var loc = ((elapsed - a.delay) % cycle + cycle) % cycle;
          if (loc <= a.dur) {
            var rawL = loc / a.dur;
            var op = rawL < 0.08 ? rawL / 0.08 : (rawL > 0.92 ? (1 - rawL) / 0.08 : 1);
            _applyActor(a, _ease(rawL), Math.max(0.15, op));
          } else {
            _applyActor(a, 1, 0.15);
          }
        } else {
          var raw = (elapsed - a.delay) / a.dur;
          if (raw < 0) {
            _applyActor(a, 0, 1);
            keepGoing = true;
          } else if (raw < 1) {
            _applyActor(a, _ease(raw), 1);
            keepGoing = true;
          } else {
            _applyActor(a, 1, 1);
          }
        }
      }
      if (keepGoing) svg._scRaf = requestAnimationFrame(tick);
      else svg._scRaf = 0;
    }
    svg._scRaf = requestAnimationFrame(tick);
    _loops.push(svg);
  }
  function mountScenes(root) {
    _loops = _loops.filter(function (s) {
      if (!s.isConnected) { _stopSvg(s); return false; }
      return true;
    });
    var svgs = (root || document).querySelectorAll('svg.sc-svg');
    for (var i = 0; i < svgs.length; i++) {
      if (svgs[i].querySelector('.sc-path-actor')) _startSvg(svgs[i]);
    }
  }
  function replayScene(svg) {
    if (!svg) return;
    if (svg.querySelector('.sc-path-actor')) _startSvg(svg);
    var cssActors = svg.querySelectorAll('.sc-move, .sc-truck-turn-cb, .sc-truck-turn-tr, .sc-bike-pass, .sc-door-safe');
    for (var i = 0; i < cssActors.length; i++) {
      cssActors[i].style.animation = 'none';
      void cssActors[i].getBoundingClientRect();
      cssActors[i].style.animation = '';
    }
  }
  function atScene(svg, frac) {
    _stopSvg(svg);
    var actors = _ensurePaths(svg);
    if (!actors || !actors.length) return;
    var maxEnd = 0;
    for (var i = 0; i < actors.length; i++) {
      var e = actors[i].delay + actors[i].dur;
      if (e > maxEnd) maxEnd = e;
    }
    var t = Math.max(0, Math.min(1, frac)) * maxEnd;
    for (var j = 0; j < actors.length; j++) {
      var a = actors[j];
      var raw = Math.max(0, Math.min(1, (t - a.delay) / a.dur));
      _applyActor(a, _ease(raw), 1);
    }
  }

  window.G1_SCENE = { render: render, shape: shape, obj: obj, animBg: animBg, mount: mountScenes, replay: replayScene, at: atScene };
})();

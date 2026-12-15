/* شطرنج — تحليل مباريات chess.com وتمارين. كل حاجة على المتصفح. */
(function () {
  'use strict';

  var $ = function (s) { return document.querySelector(s); };

  /* القطع بترسم SVG مش بخط يونيكود: جليف البيدق \u265F على الآيفون بيتحول لإيموجي أسود
     وبيتجاهل لون الـCSS، فكانت كل البيادق بتبان سودة. */
  var PIECE_SVG = {
    p: '<circle class="s" cx="50" cy="29" r="11"/>' +
       '<path class="s" d="M44 40h12c0 6 3 11 6 16 3 5 6 9 8 12H30c2-3 5-7 8-12 3-5 6-10 6-16z"/>' +
       '<path class="s" d="M27 76h46c3 0 6 2 6 6s-3 6-6 6H27c-3 0-6-2-6-6s3-6 6-6z"/>',
    r: '<path class="s" d="M27 20h10v8h9v-8h8v8h9v-8h10v18l-4 6v24h5v10H26V70h5V46l-4-6z"/>' +
       '<path class="d" d="M31 62h38"/>',
    n: '<path class="s" d="M31 88V64c0-9 4-17 10-22-6-1-11-4-13-9-1-5 3-9 9-9l7-8 9 12c9 7 13 19 13 32v30z"/>' +
       '<circle class="s" cx="41" cy="30" r="3"/>',
    b: '<circle class="s" cx="50" cy="16" r="6"/>' +
       '<path class="s" d="M50 24c9 10 18 20 18 30 0 9-8 15-18 15s-18-6-18-15c0-10 9-20 18-30z"/>' +
       '<path class="d" d="M58 38l10 8"/>' +
       '<path class="s" d="M28 78h44c3 0 5 2 5 5s-2 5-5 5H28c-3 0-5-2-5-5s2-5 5-5z"/>',
    q: '<circle class="s" cx="24" cy="26" r="5.5"/><circle class="s" cx="37" cy="17" r="5.5"/>' +
       '<circle class="s" cx="50" cy="13" r="5.5"/><circle class="s" cx="63" cy="17" r="5.5"/>' +
       '<circle class="s" cx="76" cy="26" r="5.5"/>' +
       '<path class="s" d="M22 33l6-5 5 13 5-20 5 20 6-26 6 26 5-20 5 20 5-13 6 5-6 30H28z"/>' +
       '<path class="s" d="M27 66h46c3 0 6 2 6 6s-3 6-6 6H27c-3 0-6-2-6-6s3-6 6-6z"/>' +
       '<path class="s" d="M24 78h52c3 0 5 2 5 5s-2 5-5 5H24c-3 0-5-2-5-5s2-5 5-5z"/>',
    k: '<path class="s" d="M45 7h10v9h9v9H55v9H45v-9H36v-9h9z"/>' +
       '<path class="s" d="M50 36c13 0 21 7 21 15l-3 18H32l-3-18c0-8 8-15 21-15z"/>' +
       '<path class="s" d="M27 70h46c3 0 6 2 6 6s-3 6-6 6H27c-3 0-6-2-6-6s3-6 6-6z"/>' +
       '<path class="s" d="M24 82h52c3 0 5 2 5 5s-2 5-5 5H24c-3 0-5-2-5-5s2-5 5-5z"/>'
  };

  function pieceHTML(t, c) {
    var body = PIECE_SVG[t];
    if (!body) return '';
    return '<svg class="pc ' + c + '" viewBox="0 0 100 100" aria-hidden="true">' + body + '</svg>';
  }
  var PIECE_AR = { k: 'ملك', q: 'وزير', r: 'رخ', b: 'فيل', n: 'حصان', p: 'بيدق' };

  function fenBoard(fen) {
    var rows = fen.split(' ')[0].split('/'), out = [];
    for (var r = 0; r < 8; r++) {
      var line = rows[r] || '8', row = [];
      for (var i = 0; i < line.length; i++) {
        var c = line[i];
        if (c >= '1' && c <= '8') { for (var k = 0; k < +c; k++) row.push(null); }
        else row.push({ t: c.toLowerCase(), c: (c === c.toUpperCase() ? 'w' : 'b') });
      }
      while (row.length < 8) row.push(null);
      out.push(row);
    }
    return out;
  }

  function sqName(r, f) { return 'abcdefgh'[f] + (8 - r); }

  /* ---------------- board ---------------- */
  function BoardView(el, opts) {
    this.el = el; this.opts = opts || {}; this.flip = !!this.opts.flip;
    this.fen = null; this.marks = {}; this.sel = null; this.legal = [];
    this.onTap = null;
    var self = this;
    el.addEventListener('click', function (e) {
      var sq = e.target.closest ? e.target.closest('.sq') : null;
      if (!sq) return;
      if (self.onTap) self.onTap(sq.getAttribute('data-sq'));
    });
  }
  BoardView.prototype.set = function (fen, marks) {
    this.fen = fen; this.marks = marks || {}; this.sel = null; this.legal = []; this.render();
  };
  BoardView.prototype.setSel = function (sq) { this.sel = sq || null; this.render(); };
  BoardView.prototype.setLegal = function (list) { this.legal = list || []; this.render(); };
  BoardView.prototype.render = function () {
    if (!this.fen) return;
    var b = fenBoard(this.fen), html = '', self = this;
    var checkSq = null;
    try {
      var g = new Chess(this.fen);
      if (g.in_check()) {
        var turn = g.turn(), bd = g.board();
        for (var r = 0; r < 8; r++) for (var f = 0; f < 8; f++) {
          var p = bd[r][f];
          if (p && p.type === 'k' && p.color === turn) checkSq = sqName(r, f);
        }
      }
    } catch (e) { /* ignore */ }

    for (var r = 0; r < 8; r++) {
      for (var f = 0; f < 8; f++) {
        var rr = this.flip ? 7 - r : r, ff = this.flip ? 7 - f : f;
        var sq = sqName(rr, ff);
        var p = b[rr][ff];
        var cls = 'sq ' + (((rr + ff) % 2 === 0) ? 'l' : 'd');
        var mk = this.marks[sq] || '';
        if (mk) cls += ' ' + mk;
        if (this.sel === sq) cls += ' sel';
        if (this.legal.indexOf(sq) >= 0) cls += (p ? ' cap' : ' mv');
        if (checkSq === sq) cls += ' chk';
        if (this.onTap) cls += ' pick';
        html += '<div class="' + cls + '" data-sq="' + sq + '">';
        if (p) html += pieceHTML(p.t, p.c);
        html += '</div>';
      }
    }
    this.el.innerHTML = html;
  };

  /* tap-to-move controller */
  function makeInput(board, getGame, onMove) {
    var sel = null;
    board.onTap = function (sq) {
      var g = getGame();
      if (!g) return;
      if (sel) {
        var cands = g.moves({ square: sel, verbose: true }).filter(function (m) { return m.to === sq; });
        if (cands.length) {
          var from = sel;
          if (cands.some(function (m) { return !!m.promotion; })) {
            askPromo(board.el, function (pc) {
              sel = null; board.setLegal([]); board.setSel(null);
              onMove(from, sq, pc);
            });
            return;
          }
          sel = null; board.setLegal([]); board.setSel(null);
          onMove(from, sq, null);
          return;
        }
      }
      var piece = null;
      try {
        var bd = g.board();
        var r = 8 - (+sq[1]), f = 'abcdefgh'.indexOf(sq[0]);
        piece = bd[r] && bd[r][f];
      } catch (e) { piece = null; }
      if (piece && piece.color === g.turn()) {
        sel = sq;
        board.setSel(sq);
        board.setLegal(g.moves({ square: sq, verbose: true }).map(function (m) { return m.to; }));
      } else {
        sel = null; board.setSel(null); board.setLegal([]);
      }
    };
  }

  function askPromo(boardEl, cb) {
    var wrap = boardEl.parentNode;
    var old = wrap.querySelector('.promo');
    if (old) old.remove();
    var d = document.createElement('div');
    d.className = 'promo';
    ['q', 'r', 'b', 'n'].forEach(function (t) {
      var b = document.createElement('button');
      b.innerHTML = pieceHTML(t, 'w');
      b.onclick = function () { d.remove(); cb(t); };
      d.appendChild(b);
    });
    wrap.appendChild(d);
  }

  /* ---------------- engine ---------------- */
  function Engine() { this.w = null; this.ls = []; this.chain = Promise.resolve(); this.readyP = null; this.broken = false; }

  Engine.prototype.once = function (pred, ms) {
    var self = this;
    return new Promise(function (resolve, reject) {
      var t = setTimeout(function () {
        self.ls = self.ls.filter(function (f) { return f !== fn; });
        reject(new Error('engine timeout'));
      }, ms || 20000);
      var fn = function (line) {
        if (pred(line)) { clearTimeout(t); self.ls = self.ls.filter(function (f) { return f !== fn; }); resolve(line); }
      };
      self.ls.push(fn);
    });
  };

  var ENGINE_MIRRORS = [
    'https://cdn.jsdelivr.net/npm/stockfish.js@10.0.2/',
    'https://fastly.jsdelivr.net/npm/stockfish.js@10.0.2/',
    'https://unpkg.com/stockfish.js@10.0.2/'
  ];

  function engineLine(ev) {
    var d = ev.data;
    return (typeof d === 'string') ? d : (d && typeof d.data === 'string' ? d.data : '');
  }

  function handshake(w) {
    return new Promise(function (resolve, reject) {
      var done = false;
      var t = setTimeout(function () {
        if (done) return;
        done = true;
        try { w.terminate(); } catch (e) {}
        reject(new Error('engine timeout'));
      }, 20000);
      w.onmessage = function (ev) {
        var line = engineLine(ev);
        if (line.indexOf('uciok') >= 0) w.postMessage('isready');
        if (line.indexOf('readyok') >= 0 && !done) {
          done = true; clearTimeout(t); resolve(w);
        }
      };
      w.onerror = function () {
        if (done) return;
        done = true; clearTimeout(t);
        try { w.terminate(); } catch (e) {}
        reject(new Error('worker error'));
      };
      w.postMessage('uci');
    });
  }

  Engine.prototype.init = function () {
    var self = this;
    if (this.readyP) return this.readyP;
    this.readyP = new Promise(function (resolve, reject) {
      var i = 0;
      function attempt() {
        if (i >= ENGINE_MIRRORS.length) { self.broken = true; reject(new Error('engine download failed')); return; }
        var base = ENGINE_MIRRORS[i++];
        fetch(base + 'stockfish.wasm.js').then(function (r) {
          if (!r.ok) throw new Error('http ' + r.status);
          return r.text();
        }).then(function (src) {
          var patched = src.replace('"stockfish.wasm"', '"' + base + 'stockfish.wasm"');
          var w = new Worker(URL.createObjectURL(new Blob([patched], { type: 'text/javascript' })));
          return handshake(w);
        }).then(function (w) {
          self.w = w;
          w.onmessage = function (ev) {
            var line = engineLine(ev);
            var ls = self.ls.slice();
            for (var k = 0; k < ls.length; k++) ls[k](line);
          };
          w.onerror = function () { self.broken = true; };
          resolve(true);
        }).catch(function () { attempt(); });
      }
      attempt();
    });
    return this.readyP;
  };

  Engine.prototype.search = function (fen, o) {
    var self = this;
    o = o || {};
    var depth = o.depth || 12, movetime = o.movetime || 500;
    this.chain = this.chain.then(function () {
      return self.init().then(function () {
        return new Promise(function (resolve) {
          var last = null;
          var done = false;
          var timer = setTimeout(function () { try { self.w.postMessage('stop'); } catch (e) {} }, movetime + 20000);
          var killer = setTimeout(function () {
            if (done) return;
            done = true;
            clearTimeout(timer);
            self.ls = self.ls.filter(function (f) { return f !== listener; });
            resolve({ error: 'search timeout', best: null, cp: null, mate: null, pv: [] });
          }, movetime + 30000);
          var listener = function (line) {
            if (line.indexOf('info') === 0 && line.indexOf(' pv ') >= 0) last = line;
            if (line.indexOf('bestmove') === 0 && !done) {
              done = true;
              clearTimeout(timer); clearTimeout(killer);
              self.ls = self.ls.filter(function (f) { return f !== listener; });
              resolve(parseSearch(last, line));
            }
          };
          self.ls.push(listener);
          self.w.postMessage('position fen ' + fen);
          self.w.postMessage('go depth ' + depth + ' movetime ' + movetime);
        });
      });
    }).catch(function (e) { return { error: String(e), best: null, cp: null, mate: null, pv: [] }; });
    return this.chain;
  };

  function parseSearch(info, bestline) {
    var out = { best: null, cp: null, mate: null, pv: [], depth: 0 };
    if (info) {
      var m = info.match(/\bdepth (\d+)/); if (m) out.depth = +m[1];
      var s = info.match(/score (cp|mate) (-?\d+)/);
      if (s) { if (s[1] === 'cp') out.cp = +s[2]; else out.mate = +s[2]; }
      var p = info.match(/ pv (.+)$/); if (p) out.pv = p[1].trim().split(/\s+/);
    }
    var bm = bestline ? bestline.split(/\s+/)[1] : null;
    if (bm && bm !== '(none)') out.best = bm;
    return out;
  }

  function evalWhite(res, fen) {
    var turn = (fen.split(' ')[1] || 'w');
    var v;
    if (res && res.mate !== null && res.mate !== undefined) {
      v = (res.mate > 0) ? (10000 - res.mate * 10) : (-10000 - res.mate * 10);
    } else {
      v = (res && res.cp !== null && res.cp !== undefined) ? res.cp : 0;
    }
    return turn === 'w' ? v : -v;
  }

  function sanOf(fen, uci) {
    if (!uci) return null;
    try {
      var g = new Chess(fen);
      var mv = g.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci.length > 4 ? uci[4] : undefined });
      return mv ? mv.san : uci;
    } catch (e) { return uci; }
  }

  function fmtEval(hisCp) {
    if (hisCp >= 9000) return 'مات لصالحك';
    if (hisCp <= -9000) return 'مات عليك';
    var v = hisCp / 100;
    return (v > 0 ? '+' : '') + v.toFixed(1);
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  var engine = new Engine();

  /* exports for later chunks */
  window.__chessapp = {
    $: $, pieceHTML: pieceHTML, PIECE_AR: PIECE_AR, fenBoard: fenBoard, sqName: sqName,
    BoardView: BoardView, makeInput: makeInput, askPromo: askPromo,
    Engine: Engine, engine: engine, parseSearch: parseSearch, evalWhite: evalWhite,
    sanOf: sanOf, fmtEval: fmtEval, pad: pad
  };
})();

/* ================= تحليل مباريات chess.com ================= */
(function () {
  'use strict';
  var A = window.__chessapp, $ = A.$, engine = A.engine;

  var QDEPTH = 15, QMS = 5000;     /* المسح السريع: عمق ثابت عشان التقييم يبقى ثابت */
  var RDEPTH = 17, RMS = 2500;     /* تدقيق أكبر الأخطاء */
  var THRESH = 120;                /* أقل خسارة تتحسب غلطة (سنتي بيدق) */

  var games = [], me = '', stopFlag = false;

  function err(msg) {
    var e = $('#gamesErr');
    if (!msg) { e.hidden = true; e.textContent = ''; return; }
    e.hidden = false; e.textContent = msg;
  }

  function setStatus(text, pct, show) {
    var card = $('#statusCard');
    card.hidden = !show;
    if (!show) return;
    $('#statusText').textContent = text;
    $('#statusBar').style.width = Math.max(0, Math.min(100, pct || 0)) + '%';
  }

  function timeClassAr(t) {
    return ({ rapid: 'سريع', blitz: 'بليتز', bullet: 'رصاصة', daily: 'يومي', classical: 'كلاسيك' })[t] || (t || '');
  }

  async function loadGames() {
    var user = ($('#uname').value || '').trim();
    if (!user) { err('اكتب اسمك على chess.com الأول'); return; }
    err('');
    var btn = $('#loadGames'); btn.disabled = true; btn.textContent = '…';
    try {
      var r = await fetch('https://api.chess.com/pub/player/' + encodeURIComponent(user) + '/games/archives');
      if (r.status === 404) throw new Error('مفيش حساب بالاسم ده على chess.com');
      if (!r.ok) throw new Error('chess.com رجّع خطأ ' + r.status);
      var j = await r.json();
      var arch = (j.archives || []).slice(-2).reverse();
      if (!arch.length) throw new Error('الحساب ده ملوش مباريات محفوظة');
      var all = [];
      for (var i = 0; i < arch.length && all.length < 12; i++) {
        var rr = await fetch(arch[i]);
        if (!rr.ok) continue;
        var jj = await rr.json();
        all = all.concat((jj.games || []).filter(function (g) { return !g.rules || g.rules === 'chess'; }));
      }
      all.sort(function (a, b) { return b.end_time - a.end_time; });
      me = user.toLowerCase();
      games = all.slice(0, 10);
      if (!games.length) throw new Error('ملقيتش مباريات في آخر شهرين');
      try { localStorage.setItem('chess_user', user); } catch (e) {}
      renderGames();
    } catch (e) {
      err(e && e.message ? e.message : 'مش عارف أجيب المباريات دلوقتي');
    } finally { btn.disabled = false; btn.textContent = 'هات'; }
  }

  function gameInfo(g) {
    var w = (g.white.username || '').toLowerCase();
    var my = (w === me) ? 'w' : 'b';
    var mine = my === 'w' ? g.white : g.black;
    var opp = my === 'w' ? g.black : g.white;
    var res = mine.result;
    var d = new Date(g.end_time * 1000);
    return {
      my: my, opp: opp.username, oppRating: opp.rating, rating: mine.rating,
      res: res, cls: res === 'win' ? 'win' : (res === 'draw' ? 'draw' : 'loss'),
      label: res === 'win' ? 'كسبت' : (res === 'draw' ? 'تعادل' : 'خسرت'),
      when: d.getDate() + '/' + (d.getMonth() + 1), tc: timeClassAr(g.time_class),
      url: g.url, pgn: g.pgn
    };
  }

  function renderGames() {
    var box = $('#gamesList');
    box.innerHTML = '';
    games.forEach(function (g, i) {
      var info = gameInfo(g);
      var row = document.createElement('div');
      row.className = 'game';
      row.innerHTML = '<div class="who"><b>ضد ' + info.opp + ' (' + info.oppRating + ')</b>' +
        '<small>' + info.tc + ' · ' + info.when + ' · انت ' + (info.my === 'w' ? 'أبيض' : 'أسود') + '</small></div>' +
        '<span class="res ' + info.cls + '">' + info.label + '</span>';
      row.onclick = function () { startAnalysis(info.pgn, info.my, info); };
      box.appendChild(row);
    });
    $('#gamesCard').hidden = false;
  }

  function positionsFromPgn(pgn) {
    var g = new Chess();
    if (!g.load_pgn(pgn)) throw new Error('مش قادر أقرا المباراة دي');
    var sans = g.history();
    var g2 = new Chess();
    var pos = [g2.fen()], moves = [];
    for (var i = 0; i < sans.length; i++) {
      var mv = g2.move(sans[i]);
      if (!mv) throw new Error('في نقلة مش مفهومة في المباراة');
      mv.color = (i % 2 === 0) ? 'w' : 'b';
      moves.push(mv);
      pos.push(g2.fen());
    }
    return { moves: moves, pos: pos };
  }

  function pvToSan(fen, pv, max) {
    var out = [];
    try {
      var g = new Chess(fen);
      for (var i = 0; i < pv.length && i < max; i++) {
        var u = pv[i];
        var mv = g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u.length > 4 ? u[4] : undefined });
        if (!mv) break;
        out.push(mv.san);
      }
    } catch (e) {}
    return out;
  }

  function klass(loss) {
    if (loss >= 300) return { t: 'غلطة كبيرة', c: 'b' };
    if (loss >= 150) return { t: 'غلطة', c: 'b' };
    if (loss >= 80) return { t: 'نقلة ضعيفة', c: 'm' };
    return { t: 'مش دقيقة', c: 'm' };
  }

  /* ---------------- تصنيف النقلات زي chess.com ---------------- */
  var CLASSES = {
    brilliant:  { sym: '!!', ar: 'عبقرية',     c: 'brilliant' },
    great:      { sym: '!',  ar: 'عظيمة',      c: 'great' },
    best:       { sym: '★',  ar: 'أحسن نقلة',  c: 'best' },
    excellent:  { sym: '',   ar: 'ممتازة',      c: 'excellent' },
    good:       { sym: '',   ar: 'كويسة',       c: 'good' },
    inaccuracy: { sym: '?!', ar: 'مش دقيقة',    c: 'inaccuracy' },
    mistake:    { sym: '?',  ar: 'غلطة',        c: 'mistake' },
    blunder:    { sym: '??', ar: 'غلطة كبيرة',  c: 'blunder' }
  };
  var CLS_ORDER = ['brilliant', 'great', 'best', 'excellent', 'good', 'inaccuracy', 'mistake', 'blunder'];
  var VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };

  /* نسبة كسب من التقييم (سنتي بيدق) — نفس منحنى chess.com */
  function winPct(cp) {
    if (cp === null || cp === undefined) return 50;
    if (cp >= 9000) return 100;
    if (cp <= -9000) return 0;
    return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
  }

  /* دقة النقلة: نسبة الفرص اللي فضلتلك بعد النقلة (تقريب لفكرة chess.com) */
  function moveAcc(wb, wa) {
    var avail = Math.max(3, wb);
    var lost = Math.max(0, wb - wa);
    return Math.max(0, Math.min(100, 100 * (1 - lost / avail)));
  }

  /* تقييم تبادل بسيط على مربع: قد إيه الخصم يكسب مادة لو خد القطعة دي */
  function seeRec(g, sq, depth) {
    if (depth > 3) return 0;
    var caps = g.moves({ verbose: true }).filter(function (m) { return m.to === sq; });
    if (!caps.length) return 0;
    caps.sort(function (a, b) { return (VAL[a.piece] || 0) - (VAL[b.piece] || 0); });
    var c = caps[0];
    var gain = VAL[c.captured] || 0;
    var g2 = new Chess(g.fen());
    try { g2.move({ from: c.from, to: c.to, promotion: c.promotion }); } catch (e) { return gain; }
    var back = seeRec(g2, sq, depth + 1);
    return Math.max(0, gain - back);
  }

  function seeOn(fen, sq) {
    try { return seeRec(new Chess(fen), sq, 0); } catch (e) { return 0; }
  }

  /* تضحية حقيقية: الخصم يكسب مادة لو خد القطعة */
  function looksLikeSac(fenAfter, mv) {
    if ((VAL[mv.piece] || 0) < 3 && !mv.promotion) return false;
    return seeOn(fenAfter, mv.to) >= 150;
  }

  function buildReview(data, evals, my) {
    var moves = data.moves, pos = data.pos, n = moves.length;
    var cls = [], i;
    for (i = 0; i < n; i++) {
      var mv = moves[i], e0 = evals[i], e1 = evals[i + 1];
      var white = (mv.color === 'w');
      if (!e0 || !e1) { cls.push({ name: 'good', sym: '', loss: 0, wb: 50, wa: 50, acc: 100 }); continue; }
      var before = white ? e0.w : -e0.w;
      var after = white ? e1.w : -e1.w;
      var loss = Math.max(0, before - after);
      var bestUci = e0.res && e0.res.best;
      var isBest = !!(bestUci && bestUci.slice(0, 4) === (mv.from + mv.to));
      var name;
      if (isBest) name = 'best';
      else if (loss <= 30) name = 'excellent';
      else if (loss <= 70) name = 'good';
      else if (loss <= 130) name = 'inaccuracy';
      else if (loss <= 250) name = 'mistake';
      else name = 'blunder';
      if (name === 'best' || name === 'excellent') {
        if (after >= 40 && looksLikeSac(pos[i + 1], mv)) name = 'brilliant';
        else if (!isBest && ((VAL[mv.captured] || 0) >= 3 || mv.promotion)) name = 'great';
      }
      var wb = winPct(before);
      var wa = winPct(after);
      cls.push({ name: name, sym: CLASSES[name].sym, loss: loss, wb: wb, wa: wa, acc: moveAcc(wb, wa) });
    }
    function accOf(side) {
      var sum = 0, wsum = 0, i2;
      for (i2 = 0; i2 < cls.length; i2++) {
        if (moves[i2].color !== side) continue;
        var w = 1 + (100 - cls[i2].acc) / 12;   /* الغلطات توزن أكتر */
        sum += cls[i2].acc * w; wsum += w;
      }
      return wsum ? (sum / wsum) : 100;
    }
    function countsOf(side) {
      var o = {}, i3;
      for (i3 = 0; i3 < cls.length; i3++) {
        if (moves[i3].color !== side) continue;
        o[cls[i3].name] = (o[cls[i3].name] || 0) + 1;
      }
      return o;
    }
    return {
      cls: cls, my: my,
      acc: { w: accOf('w'), b: accOf('b') },
      counts: { w: countsOf('w'), b: countsOf('b') },
      evals: evals
    };
  }

  function drawGraph(canvas, evals) {
    var w = canvas.clientWidth || 300, h = 62;
    var dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.height = h + 'px';
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = evals.length - 1;
    if (n < 1) return;
    ctx.fillStyle = '#eef1f6';
    ctx.fillRect(0, 0, w, h);
    var pts = [], i;
    for (i = 0; i <= n; i++) {
      var p = winPct(evals[i] ? evals[i].w : 0);
      pts.push([(i / n) * w, h - (p / 100) * h]);
    }
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (i = 0; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.lineTo(w, 0);
    ctx.closePath();
    ctx.fillStyle = '#2b3340';
    ctx.fill();
    ctx.beginPath();
    for (i = 0; i < pts.length; i++) { if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]); else ctx.lineTo(pts[i][0], pts[i][1]); }
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1; ctx.stroke();
  }

  /* وضع انتهت فيه المباراة (مات أو تعادل) — المحرك بيسكت عليه، فبنحسبه لوحدنا */
  function terminalEval(fen) {
    try {
      var g = new Chess(fen);
      if (g.moves().length) return null;
      if (g.in_checkmate()) return (g.turn() === 'w') ? -10000 : 10000;
      return 0;
    } catch (e) { return null; }
  }

  async function startAnalysis(pgn, my, info) {
    stopFlag = false;
    err('');
    $('#reviewOut').innerHTML = '';
    $('#gamesCard').hidden = true;
    var data;
    try { data = positionsFromPgn(pgn); }
    catch (e) { err(e.message); return; }
    var pos = data.pos, moves = data.moves, n = moves.length;
    if (!n) { err('المباراة فاضية'); return; }

    /* العارض الأول — يشتغل قبل ما التحليل يخلص */
    var out0 = $('#reviewOut');
    out0.innerHTML = '';
    out0.appendChild(buildViewer(data, my, info));
    var bodyEl = document.createElement('div');
    bodyEl.id = 'reviewBody';
    out0.appendChild(bodyEl);

    setStatus('بجهز المحرك…', 0, true);
    await engine.init();
    if (engine.broken) { setStatus('', 0, false); err('المحرك مشتغلش على المتصفح ده'); return; }

    var evals = new Array(n + 1).fill(null);
    for (var i = 0; i <= n; i++) {
      if (stopFlag) break;
      var term = terminalEval(pos[i]);
      if (term !== null) {
        evals[i] = { w: term, res: { best: null, cp: null, mate: null, pv: [] } };
      } else {
        var res = await engine.search(pos[i], { depth: QDEPTH, movetime: QMS });
        evals[i] = { w: A.evalWhite(res, pos[i]), res: res };
      }
      setStatus('بحلل النقلة ' + (i + 1) + ' من ' + (n + 1), ((i + 1) / (n + 1)) * 100, true);
    }

    var flags = [];
    for (var p = 0; p < n; p++) {
      var mv = moves[p];
      if (mv.color !== my) continue;
      var b = evals[p], af = evals[p + 1];
      if (!b || !af) continue;
      var loss = b.w - af.w;
      if (loss < THRESH) continue;
      flags.push({
        ply: p, loss: loss, san: mv.san, from: mv.from, to: mv.to,
        fenBefore: pos[p], fenAfter: pos[p + 1],
        beforeW: b.w, afterW: af.w,
        best: b.res.best, bestSan: A.sanOf(pos[p], b.res.best),
        punishSan: A.sanOf(pos[p + 1], af.res.best),
        punishLine: pvToSan(pos[p + 1], af.res.pv || [], 4),
        moveNo: Math.floor(p / 2) + 1
      });
    }
    flags.sort(function (x, y) { return y.loss - x.loss; });

    var best = null;
    for (var q = 0; q < n; q++) {
      if (moves[q].color !== my) continue;
      var bb = evals[q], aa = evals[q + 1];
      if (!bb || !aa) continue;
      var l = bb.w - aa.w;
      if (l < 0) l = 0;
      if (!best || l < best.loss) best = { ply: q, loss: l, san: moves[q].san, from: moves[q].from, to: moves[q].to, fen: pos[q], moveNo: Math.floor(q / 2) + 1 };
    }

    var top = flags.slice(0, 3);
    for (var t = 0; t < top.length; t++) {
      if (stopFlag) break;
      setStatus('بدقق في أكبر ' + (t + 1) + ' غلطة…', ((t + 1) / (top.length + 1)) * 100, true);
      var f = top[t];
      if (terminalEval(f.fenBefore) !== null || terminalEval(f.fenAfter) !== null) continue;
      var r1 = await engine.search(f.fenBefore, { depth: RDEPTH, movetime: RMS });
      var r2 = await engine.search(f.fenAfter, { depth: Math.round(RDEPTH * 0.75), movetime: Math.round(RMS * 0.6) });
      f.beforeW = A.evalWhite(r1, f.fenBefore);
      f.afterW = A.evalWhite(r2, f.fenAfter);
      f.loss = f.beforeW - f.afterW;
      f.best = r1.best;
      f.bestSan = A.sanOf(f.fenBefore, r1.best);
      f.punishSan = A.sanOf(f.fenAfter, r2.best);
      f.punishLine = pvToSan(f.fenAfter, r2.pv || [], 4);
      evals[f.ply] = { w: f.beforeW, res: r1 };
      evals[f.ply + 1] = { w: f.afterW, res: r2 };
    }
    setStatus('بدقق في التصنيف…', 96, true);
    var review = buildReview(data, evals, my);
    flags = flags.filter(function (f) { var c = review.cls[f.ply]; return c && c.loss >= 90; });
    setStatus('', 0, false);
    renderReview({ flags: flags, best: best, my: my, info: info, n: n, stopped: stopFlag, review: review });
  }


  /* ---------------- عارض المباراة الكاملة ---------------- */
  var V = null;

  function jumpToPly(p) {
    if (!V) return;
    V.set(p);
    try { V.card.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    catch (e) { V.card.scrollIntoView(); }
  }

  function buildViewer(data, my, info) {
    var pos = data.pos, moves = data.moves, n = moves.length;
    var sideA = (my === 'w') ? 'الأبيض' : 'الأسود';
    var card = document.createElement('div');
    card.className = 'card viewer';
    card.innerHTML =
      '<div class="vhead"><h2>المباراة كاملة</h2>' +
        '<button id="vBack" class="ghost small" type="button">كل المباريات</button></div>' +
      '<div class="sideBadge ' + my + '"><span class="dot"></span>انت لعبت ' + (my === 'w' ? 'بالأبيض' : 'بالأسود') + ' — والبورد من ناحيتك</div>' +
      (info ? '<div class="vsub">ضد ' + info.opp + (info.oppRating ? ' (' + info.oppRating + ')' : '') + ' · ' + info.tc + ' · ' + info.when + '</div>' : '') +
      '<div class="boardrow"><div class="evalbar"><i id="vEvalFill"></i></div><div class="board" id="vBoard"></div></div>' +
      '<div class="posline" id="vPos"></div>' +
      '<div class="evalline" id="vEval">التقييم: —</div>' +
      '<input id="vScrub" class="scrub" type="range" min="0" max="' + n + '" value="0" step="1" />' +
      '<div class="navrow">' +
        '<button id="vFirst" type="button">⏮ أول</button>' +
        '<button id="vPrev" type="button">◀ اللي قبل</button>' +
        '<button id="vNext" type="button">اللي بعد ▶</button>' +
        '<button id="vLast" type="button">آخر ⏭</button>' +
      '</div>' +
      '<div class="movelist" id="vList"></div>' +
      '<p class="hint" style="margin-top:8px">دوس على أي نقلة في اللستة تنقلك ليها.</p>';

    var board = new A.BoardView(card.querySelector('#vBoard'), { flip: my === 'b' });
    var listEl = card.querySelector('#vList');
    var posEl = card.querySelector('#vPos');
    var scrub = card.querySelector('#vScrub');
    var bFirst = card.querySelector('#vFirst'), bPrev = card.querySelector('#vPrev');
    var bNext = card.querySelector('#vNext'), bLast = card.querySelector('#vLast');
    var cells = [], flags = {}, idx = 0, p, cell;
    var evalFill = card.querySelector('#vEvalFill');
    var evalEl = card.querySelector('#vEval');
    var evalsRef = null;

    for (p = 0; p < n; p++) {
      if (p % 2 === 0) {
        var num = document.createElement('div');
        num.className = 'num' + ((p / 2) % 2 === 1 ? ' alt' : '');
        num.textContent = (p / 2 + 1) + '.';
        listEl.appendChild(num);
      }
      cell = document.createElement('div');
      cell.className = 'mv' + (p % 4 >= 2 ? ' alt' : '');
      cell.textContent = moves[p].san;
      cell.setAttribute('data-ply', String(p));
      cell.addEventListener('click', function () {
        setIdx((+this.getAttribute('data-ply')) + 1);
      });
      listEl.appendChild(cell);
      cells.push(cell);
    }

    function marksFor(i) {
      if (i <= 0) return {};
      var mv = moves[i - 1], m = {};
      m[mv.from] = 'last';
      if (mv.to !== mv.from) m[mv.to] = 'last';
      return m;
    }

    function paintEval(i) {
      if (!evalsRef) { evalFill.style.height = '50%'; evalEl.textContent = 'التقييم: —'; return; }
      var e = evalsRef[i];
      var w = e ? e.w : 0;
      var pct = winPct(w);
      evalFill.style.height = Math.max(3, Math.min(97, pct)) + '%';
      var t;
      if (w >= 9000) t = 'مات لصالح الأبيض';
      else if (w <= -9000) t = 'مات لصالح الأسود';
      else if (Math.abs(w) < 25) t = 'متعادل';
      else t = (w > 0 ? '+' : '') + (w / 100).toFixed(1) + (w > 0 ? ' للأبيض' : ' للأسود');
      evalEl.textContent = 'التقييم: ' + t;
    }

    function annotate(cls) {
      for (var k = 0; k < cells.length; k++) {
        var c = cls[k];
        if (!c) continue;
        cells[k].className = 'mv ' + c.name;
        var old = cells[k].querySelector('.mvsym');
        if (old) old.remove();
        if (c.sym) {
          var s = document.createElement('i');
          s.className = 'mvsym ' + c.name;
          s.textContent = c.sym;
          cells[k].insertBefore(s, cells[k].firstChild);
        }
      }
      paint();
    }

    function paint() {
      for (var k = 0; k < cells.length; k++) {
        cells[k].classList.toggle('cur', k === idx - 1);
        cells[k].classList.toggle('flag', !!flags[k]);
      }
      if (cells[idx - 1]) { try { cells[idx - 1].scrollIntoView({ block: 'nearest' }); } catch (e) {} }
    }

    function setIdx(i) {
      i = Math.max(0, Math.min(n, i));
      idx = i;
      board.set(pos[i], marksFor(i));
      scrub.value = String(i);
      var txt;
      if (i === 0) {
        txt = 'بداية المباراة · الدور على ' + ((pos[0].split(' ')[1] === 'w') ? 'الأبيض' : 'الأسود');
      } else {
        var mv = moves[i - 1];
        txt = 'النقلة ' + (Math.floor((i - 1) / 2) + 1) + ' · ' + mv.san + ' · (' + i + ' من ' + n + ')';
      }
      posEl.textContent = txt;
      paintEval(i);
      bFirst.disabled = bPrev.disabled = (i === 0);
      bNext.disabled = bLast.disabled = (i === n);
      paint();
    }

    card.querySelector('#vBack').onclick = function () {
      stopFlag = true;
      V = null;
      $('#reviewOut').innerHTML = '';
      $('#gamesCard').hidden = false;
      try { $('#gamesCard').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
    };

    bFirst.onclick = function () { setIdx(0); };
    bPrev.onclick = function () { setIdx(idx - 1); };
    bNext.onclick = function () { setIdx(idx + 1); };
    bLast.onclick = function () { setIdx(n); };
    scrub.oninput = function () { setIdx(+scrub.value); };

    V = {
      card: card, n: n, set: setIdx,
      current: function () { return idx; },
      flag: function (ply) { flags[ply] = 1; paint(); },
      setEvals: function (list) { evalsRef = list; paintEval(idx); },
      annotate: function (cls) { annotate(cls); }
    };
    setIdx(0);
    return card;
  }

  function markOf(uci) {
    if (!uci) return {};
    return { a: uci.slice(0, 2), b: uci.slice(2, 4) };
  }

  function mistakeCard(f, my, idx) {
    var k = klass(f.loss);
    var card = document.createElement('div');
    card.className = 'mist';
    var his = function (w) { return my === 'w' ? w : -w; };
    var before = his(f.beforeW), after = his(f.afterW);
    card.innerHTML =
      '<div class="top"><span class="n">النقلة ' + f.moveNo + '</span><span class="tag ' + k.c + '">' + k.t + '</span></div>' +
      '<div class="boardwrap"><div class="board" id="mb' + idx + '"></div></div>' +
      '<div class="lines">' +
        '<div><span class="k">لعبت</span><span class="v red">' + f.san + '</span></div>' +
        '<div><span class="k">الأحسن</span><span class="v green">' + (f.bestSan || '—') + '</span></div>' +
        '<div><span class="k">التقييم</span><span class="v">' + A.fmtEval(before) + ' ← ' + A.fmtEval(after) + '</span></div>' +
      '</div>' +
      '<div class="why">' +
        'خسرت حوالي ' + (Math.max(0, f.loss) / 100).toFixed(1) + ' بيدق من وضعك.' +
        (f.bestSan ? ' الأحسن كان <b>' + f.bestSan + '</b>.' : '') +
        (f.punishLine && f.punishLine.length ? ' أقوى رد للخصم: <b>' + f.punishLine.slice(0, 3).join(' ') + '</b>.' : '') +
      '</div>' +
      '<div class="jumphint">دوس هنا تشوف النقلة دي على بورد المباراة ▶</div>';
    var marks = {};
    var pl = markOf(f.from + f.to);
    marks[pl.a] = 'bad'; marks[pl.b] = 'bad';
    var bs = markOf(f.best);
    if (bs.a && bs.a !== pl.a) marks[bs.a] = 'best';
    if (bs.b && bs.b !== pl.b) marks[bs.b] = 'best';
    var bv = new A.BoardView(card.querySelector('#mb' + idx), { flip: my === 'b' });
    bv.set(f.fenBefore, marks);
    card.style.cursor = 'pointer';
    card.onclick = function () { jumpToPly(f.ply + 1); };
    return card;
  }

  function bestCard(b, my) {
    var card = document.createElement('div');
    card.className = 'mist';
    card.innerHTML =
      '<div class="top"><span class="n">أحسن نقلة لعبتها — النقلة ' + b.moveNo + '</span><span class="tag g" dir="ltr">' + b.san + '</span></div>' +
      '<div class="boardwrap"><div class="board" id="gbest"></div></div>';
    var marks = {};
    var m = markOf(b.from + b.to);
    marks[m.a] = 'best'; marks[m.b] = 'best';
    var bv = new A.BoardView(card.querySelector('#gbest'), { flip: my === 'b' });
    bv.set(b.fen, marks);
    card.style.cursor = 'pointer';
    card.onclick = function () { jumpToPly(b.ply + 1); };
    return card;
  }

  function renderReview(r) {
    if (!V) return;
    var out = $('#reviewBody') || $('#reviewOut');
    out.innerHTML = '';
    var rev = r.review || null;
    var mineW = r.my === 'w';

    var head = document.createElement('div');
    head.className = 'card rev';
    var html = '<h2>مراجعة المباراة</h2>' +
      (r.info ? '<div class="vsub">ضد ' + r.info.opp + ' · ' + r.info.tc + ' · ' + r.info.when + '</div>' : '');
    if (rev) {
      html += '<div class="accrow">' +
          '<div class="accbox' + (mineW ? ' mine' : '') + '"><b>' + rev.acc.w.toFixed(1) + '</b><small>دقة الأبيض' + (mineW ? ' — انت' : '') + '</small></div>' +
          '<div class="accbox' + (!mineW ? ' mine' : '') + '"><b>' + rev.acc.b.toFixed(1) + '</b><small>دقة الأسود' + (!mineW ? ' — انت' : '') + '</small></div>' +
        '</div>' +
        '<canvas id="evalGraph" class="evalgraph"></canvas>' +
        '<div class="clsg"><div class="chd"><span>الأبيض</span><span></span><span>الأسود</span></div>';
      CLS_ORDER.forEach(function (k) {
        var cw = rev.counts.w[k] || 0, cb = rev.counts.b[k] || 0;
        if (!cw && !cb) return;
        html += '<div class="crow"><span class="cnt">' + cw + '</span>' +
          '<span class="cname"><i class="mvsym ' + k + '">' + (CLASSES[k].sym || '·') + '</i>' + CLASSES[k].ar + '</span>' +
          '<span class="cnt">' + cb + '</span></div>';
      });
      html += '</div><div class="muted" style="text-align:center;margin-top:6px">' + r.n + ' نقلة · كل نقلة في اللستة تحت عليها رمزها</div>';
    } else {
      html += '<p class="muted">التحليل وقف قبل ما يخلص.</p>';
    }
    if (r.stopped) html += '<p class="hint">التحليل وقف قبل الآخر.</p>';
    head.innerHTML = html;
    out.appendChild(head);
    if (rev) {
      try { drawGraph(head.querySelector('#evalGraph'), rev.evals); } catch (e) {}
      V.setEvals(rev.evals);
      V.annotate(rev.cls);
    }

    if (V) { for (var z = 0; z < r.flags.length; z++) V.flag(r.flags[z].ply); }

    var shown = r.flags.slice(0, 3);
    if (shown.length) {
      var ttl = document.createElement('div');
      ttl.className = 'card';
      ttl.innerHTML = '<h2 style="margin:0">أكبر غلطاتك</h2>';
      out.appendChild(ttl);
      shown.forEach(function (f, i) { out.appendChild(mistakeCard(f, r.my, i)); });
    } else {
      var d = document.createElement('div');
      d.className = 'card';
      d.innerHTML = '<p class="muted">مفيش غلطات واضحة في لعبك في المباراة دي. تمام.</p>';
      out.appendChild(d);
    }
    if (r.best && r.best.san) out.appendChild(bestCard(r.best, r.my));
    if (r.info && r.info.url) {
      var a = document.createElement('a');
      a.href = r.info.url; a.target = '_blank'; a.rel = 'noopener';
      a.className = 'hint'; a.style.display = 'block'; a.style.textAlign = 'center';
      a.textContent = 'افتح المباراة على chess.com';
      out.appendChild(a);
    }
    try { V.card.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
  }

  $('#loadGames').onclick = loadGames;
  $('#uname').addEventListener('keydown', function (e) { if (e.key === 'Enter') loadGames(); });
  $('#togglePgn').onclick = function (e) {
    e.preventDefault();
    var box = $('#pgnBox'); box.hidden = !box.hidden;
  };
  $('#analyzePgn').onclick = function () {
    var pgn = $('#pgnInput').value.trim();
    if (!pgn) { err('الصق PGN الأول'); return; }
    var my = 'w';
    var mw = pgn.match(/\[White\s+"([^"]+)"\]/i), mb = pgn.match(/\[Black\s+"([^"]+)"\]/i);
    var u = ($('#uname').value || '').trim().toLowerCase();
    if (u && mb && mb[1].toLowerCase() === u && !(mw && mw[1].toLowerCase() === u)) my = 'b';
    startAnalysis(pgn, my, null);
  };
  $('#stopBtn').onclick = function () { stopFlag = true; setStatus('بوقف…', 100, true); };

  try { var saved = localStorage.getItem('chess_user'); if (saved) $('#uname').value = saved; } catch (e) {}

  A.startAnalysis = startAnalysis;
  A.loadGames = loadGames;
})();
/* بازلات احتياطية من lichess (CC0) */
var FALLBACK_PUZZLES = [{"id":"OXcuI","fen":"2b3k1/1p1p2pp/r3p3/p3Q3/4P3/2N1P1Pq/PPPR1r1P/2K4R b - - 1 1","solution":["f2d2","c1d2","h3g2","c3e2","g2h1"],"rating":1553,"themes":["middlegame"],"lastMove":"d1d2"},{"id":"hPRvf","fen":"3q4/3P2k1/5p2/3Q4/7p/6RP/PP2p3/7K b - - 0 1","solution":["h4g3","d5e6","d8a8"],"rating":1498,"themes":["short","crushing","endgame"],"lastMove":"g1g3"},{"id":"Sg9sS","fen":"8/1p1k4/4R3/3p2Np/p2P2nq/P3P3/1P4P1/2Q3K1 b - - 1 1","solution":["h4h2","g1f1","h2h1","f1e2","h1c1"],"rating":1337,"themes":["endgame","crushing","skewer","long"],"lastMove":"h1g1"},{"id":"MFvaB","fen":"8/8/p7/1p6/1P5p/P2k4/5KP1/8 w - - 1 1","solution":["f2f3","d3c2","f3g4","c2b2","g4h4","b2a3","g2g4"],"rating":1382,"themes":["veryLong","endgame","crushing","pawnEndgame"],"lastMove":"e4d3"},{"id":"LOEUA","fen":"2r2r1k/pb5p/1p4R1/8/3p1qP1/3Q4/PP5P/1B2R1K1 w - - 1 1","solution":["g6g8","f8g8","d3h7"],"rating":1481,"themes":["mateIn2","middlegame","short","sacrifice"],"lastMove":"g8h8"},{"id":"8gJeX","fen":"4rk2/p4prp/8/8/Q1p5/2P1BqPb/P4P1P/4R1K1 w - - 0 1","solution":["e3c5","e8e7","c5e7","f8g8","a4e8"],"rating":1396,"themes":["middlegame","long","mateIn3"],"lastMove":"a8e8"},{"id":"xivci","fen":"1k2r3/p1p5/1p4qb/2P5/1P1BN3/P2r1pP1/5Q1P/R3R1K1 b - - 1 1","solution":["e8e4","e1e4","g6e4"],"rating":1299,"themes":["advantage","short","middlegame"],"lastMove":"e5d4"},{"id":"v5lCb","fen":"4r1k1/p4p2/2p3q1/3p3R/6Q1/6P1/P4PK1/8 w - - 0 1","solution":["h5g5","g6g5","g4g5"],"rating":1410,"themes":["endgame","advantage","pin","short"],"lastMove":"c2g6"},{"id":"ZgTRG","fen":"r6r/ppk3pp/1q1bQ3/2p5/8/2N5/PPP3PP/R1BR2K1 b - - 0 1","solution":["d6h2","g1h2","b6e6"],"rating":1488,"themes":["short","advantage","discoveredAttack","master"],"lastMove":"e5e6"}];

/* ================= تمارين: بازلات ونهايات ================= */
(function () {
  'use strict';
  var A = window.__chessapp, $ = A.$, engine = A.engine;

  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem('chess_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('chess_' + k, JSON.stringify(v)); } catch (e) {} }
  };
  var stats = { solved: LS.get('solved', 0), streak: LS.get('streak', 0), lastDay: LS.get('lastDay', ''), drills: LS.get('drills', []) };
  if (!Array.isArray(stats.drills)) stats.drills = [];

  function ymd(d) { return d.getFullYear() + '-' + A.pad(d.getMonth() + 1) + '-' + A.pad(d.getDate()); }
  function today() { return ymd(new Date()); }
  function renderStats() {
    $('#statSolved').textContent = stats.solved;
    $('#statStreak').textContent = stats.streak;
    $('#statDrills').textContent = stats.drills.length;
  }
  function bumpStreak() {
    var t = today();
    if (stats.lastDay === t) return;
    var y = ymd(new Date(Date.now() - 86400000));
    stats.streak = (stats.lastDay === y) ? (stats.streak + 1) : 1;
    stats.lastDay = t; LS.set('streak', stats.streak); LS.set('lastDay', t);
  }

  var THEMES = {
    mateIn1: 'مات في نقلة', mateIn2: 'مات في نقلتين', mateIn3: 'مات في ٣',
    fork: 'شوكة', pin: 'تثبيت', skewer: 'خازوق', discoveredAttack: 'هجوم مكشوف',
    hangingPiece: 'قطعة معلقة', backRankMate: 'مات الصف الأخير', endgame: 'نهاية',
    promotion: 'ترقية', sacrifice: 'تضحية', deflection: 'تشتيب', attraction: 'جذب',
    doubleAttack: 'هجوم مزدوج', trappedPiece: 'قطعة محبوسة', clearance: 'تفريغ',
    middlegame: 'وسط المباراة', opening: 'افتتاح', crushing: 'سحق', advantage: 'أفضلية',
    defensiveMove: 'نقلة دفاعية', quietMove: 'نقلة هادية', interference: 'اعتراض',
    xRayAttack: 'أشعة', zugzwang: 'زوجزوانج', capturingDefender: 'شيل المدافع'
  };
  function themeAr(t) { return THEMES[t] || t; }
  function sideAr(c) { return c === 'w' ? 'الأبيض' : 'الأسود'; }

  var pz = { game: null, sol: [], idx: 0, board: null, done: false, wrong: 0, counted: false, startFen: null };
  var dr = { game: null, def: null, moves: 0, board: null, busy: false };

  function pzMsg(t, cls) { var e = $('#puzzleMsg'); e.textContent = t || ''; e.className = 'msg' + (cls ? ' ' + cls : ''); }
  function drMsg(t, cls) { var e = $('#drillMsg'); e.textContent = t || ''; e.className = 'msg' + (cls ? ' ' + cls : ''); }

  /* ---------- بازلات ---------- */
  function startPuzzle(data, kind) {
    try { pz.game = new Chess(data.puzzle.fen); }
    catch (e) { pzMsg('البازل ده مش راضي يتحمل', 'bad'); return; }
    pz.startFen = data.puzzle.fen;
    pz.sol = data.puzzle.solution.slice();
    pz.idx = 0; pz.done = false; pz.wrong = 0; pz.counted = false;
    pz.board.set(pz.startFen);
    $('#puzzleTitle').textContent = kind === 'next' ? 'بازل تدريب' : 'بازل النهارده';
    var th = (data.puzzle.themes || []).slice(0, 3).map(themeAr).join(' · ');
    $('#puzzleMeta').textContent = 'تقييم ' + (data.puzzle.rating || '؟') + (th ? ' · ' + th : '');
    $('#puzzleTurn').textContent = 'الدور عليك: ' + sideAr(pz.game.turn());
    pzMsg('');
  }

  function loadPuzzle(kind) {
    pzMsg('بجيب بازل…');
    var t = today();
    var cached = LS.get('daily', null);
    if (kind !== 'next' && cached && cached.day === t && cached.data) { startPuzzle(cached.data, 'daily'); return; }
    var url = kind === 'next' ? 'https://lichess.org/api/puzzle/next' : 'https://lichess.org/api/puzzle/daily';
    fetch(url).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    }).then(function (d) {
      if (kind !== 'next') LS.set('daily', { day: t, data: d });
      startPuzzle(d, kind);
    }).catch(function () {
      var b = FALLBACK_PUZZLES[Math.floor(Math.random() * FALLBACK_PUZZLES.length)];
      startPuzzle({ puzzle: b }, kind);
      pzMsg('مفيش نت — جبتلك بازل من المكتبة', '');
    });
  }

  function puzzleWon() {
    pz.done = true;
    if (!pz.counted) { pz.counted = true; stats.solved++; LS.set('solved', stats.solved); bumpStreak(); renderStats(); }
    pzMsg('تمام! البازل خلص ✅', 'good');
  }

  function puzzleMove(from, to, promo) {
    if (pz.done || !pz.game) return;
    var uci = from + to + (promo || '');
    if (uci !== pz.sol[pz.idx]) {
      pz.wrong++;
      pzMsg(pz.wrong >= 2 ? 'لسه مش دي. دوس "تلميح".' : 'مش دي — فكر تاني.', 'bad');
      pz.board.set(pz.game.fen());
      return;
    }
    pz.game.move({ from: from, to: to, promotion: promo || undefined });
    pz.idx++;
    pz.board.set(pz.game.fen());
    if (pz.idx >= pz.sol.length) { puzzleWon(); return; }
    pzMsg('صح. الخصم بيلعب…');
    setTimeout(function () {
      var u = pz.sol[pz.idx];
      try { pz.game.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u.length > 4 ? u[4] : undefined }); } catch (e) {}
      pz.idx++;
      pz.board.set(pz.game.fen());
      if (pz.idx >= pz.sol.length) { puzzleWon(); return; }
      pzMsg('كمّل — لسه في نقلات.', 'good');
      $('#puzzleTurn').textContent = 'الدور عليك: ' + sideAr(pz.game.turn());
    }, 420);
  }

  function puzzleHint() {
    if (pz.done || !pz.game) return;
    var u = pz.sol[pz.idx];
    if (!u) return;
    var marks = {}; marks[u.slice(0, 2)] = 'best';
    pz.board.set(pz.game.fen(), marks);
    pzMsg('القطعة اللي في المربع الأخضر هي اللي المفروض تتحرك.');
  }

  /* ---------- نهايات ---------- */
  var DRILLS = [
    { id: 'kq', title: 'ملك ووزير ضد ملك', sub: 'مات في ١٠ نقلات', fen: '8/8/8/4k3/8/8/8/4K2Q w - - 0 1' },
    { id: 'kr', title: 'ملك ورخ ضد ملك', sub: 'مات في ١٦ نقلة', fen: '8/8/8/4k3/8/8/8/4K2R w - - 0 1' },
    { id: 'rr', title: 'رخين — سلم المات', sub: 'مات سريع بالرخين', fen: 'R7/8/8/4k3/8/8/8/4K2R w - - 0 1' },
    { id: 'kp', title: 'ملك وبيدق ضد ملك', sub: 'وصّل البيدق لآخر الصف', fen: '8/8/8/4k3/8/8/4P3/4K3 w - - 0 1' }
  ];

  function renderDrills() {
    var box = $('#drillList');
    box.innerHTML = '';
    DRILLS.forEach(function (d) {
      var done = stats.drills.indexOf(d.id) >= 0;
      var row = document.createElement('div');
      row.className = 'drill' + (done ? ' done' : '');
      row.innerHTML = '<div class="t"><b>' + d.title + '</b><small>' + d.sub + '</small></div>' +
        (done ? '<span class="tick">✓</span>' : '<span class="muted">›</span>');
      row.onclick = function () { startDrill(d); };
      box.appendChild(row);
    });
  }

  function startDrill(def) {
    dr.def = def;
    try { dr.game = new Chess(def.fen); } catch (e) { return; }
    dr.moves = 0; dr.busy = false;
    $('#drillArea').hidden = false;
    $('#drillMeta').textContent = def.title + ' — ' + def.sub;
    dr.board.set(def.fen);
    drMsg('الدور عليك. قرّب ملكك وابعد ملك الخصم.');
    $('#drillTurn').textContent = 'نقلتك رقم ١';
    setTimeout(function () { $('#drillArea').scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 80);
  }

  function drillWon() {
    if (stats.drills.indexOf(dr.def.id) < 0) {
      stats.drills.push(dr.def.id);
      LS.set('drills', stats.drills);
      renderStats(); renderDrills();
    }
    drMsg('مات! التمرين خلص ✅', 'good');
  }

  async function drillMove(from, to, promo) {
    if (dr.busy || !dr.game) return;
    var mv = dr.game.move({ from: from, to: to, promotion: promo || undefined });
    if (!mv) return;
    dr.moves++;
    dr.board.set(dr.game.fen());
    if (mv.promotion) drMsg('البيدق بقى ' + A.PIECE_AR[mv.promotion] + ' — كمّل للمات.', 'good');
    if (dr.game.in_checkmate()) { drillWon(); return; }
    if (dr.game.in_draw() || dr.game.in_stalemate()) { drMsg('تعادل — مش مكسب. جرّب من الأول.', 'bad'); return; }
    dr.busy = true;
    $('#drillTurn').textContent = 'الخصم بيفكر…';
    var res = await engine.search(dr.game.fen(), { depth: 8, movetime: 450 });
    if (res && res.best) {
      try { dr.game.move({ from: res.best.slice(0, 2), to: res.best.slice(2, 4), promotion: res.best.length > 4 ? res.best[4] : undefined }); } catch (e) {}
    }
    dr.board.set(dr.game.fen());
    dr.busy = false;
    $('#drillTurn').textContent = 'نقلتك رقم ' + (dr.moves + 1);
    if (dr.game.in_checkmate()) { drMsg('الخصم عملك مات. جرّب من الأول.', 'bad'); return; }
    if (dr.game.in_draw() || dr.game.in_stalemate()) { drMsg('تعادل — مش مكسب.', 'bad'); return; }
  }

  /* ---------- ربط ---------- */
  pz.board = new A.BoardView($('#puzzleBoard'));
  A.makeInput(pz.board, function () { return pz.game; }, puzzleMove);
  dr.board = new A.BoardView($('#drillBoard'));
  A.makeInput(dr.board, function () { return dr.game; }, drillMove);

  $('#puzzleHint').onclick = puzzleHint;
  $('#puzzleNext').onclick = function () { loadPuzzle('next'); };
  $('#puzzleRetry').onclick = function () {
    if (!pz.startFen) return;
    pz.game = new Chess(pz.startFen); pz.idx = 0; pz.done = false; pz.wrong = 0; pz.counted = false;
    pz.board.set(pz.startFen); pzMsg('');
    $('#puzzleTurn').textContent = 'الدور عليك: ' + sideAr(pz.game.turn());
  };
  $('#drillRestart').onclick = function () { if (dr.def) startDrill(dr.def); };
  $('#drillClose').onclick = function () { $('#drillArea').hidden = true; };

  function showTab(name) {
    var isA = name === 'analysis';
    $('#tab-analysis').hidden = !isA;
    $('#tab-train').hidden = isA;
    $('#tabBtnAnalysis').classList.toggle('active', isA);
    $('#tabBtnTrain').classList.toggle('active', !isA);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  $('#tabBtnAnalysis').onclick = function () { showTab('analysis'); };
  $('#tabBtnTrain').onclick = function () { showTab('train'); };

  renderStats();
  renderDrills();
  loadPuzzle('daily');
})();

/* Brickverse 1.19 add-on: game ratings, creator earnings (90% share), Photo to 3D. */
(function () {
  'use strict';
  var X = function () { return window.__bvX || {}; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var stop = function (el) { ['keydown', 'keyup', 'keypress', 'mousedown', 'pointerdown', 'wheel', 'contextmenu'].forEach(function (t) { el.addEventListener(t, function (e) { e.stopPropagation(); }); }); };

  /* ------------------------------------------------------------------ */
  /* 1. Game ratings: "What's in this game" labels                       */
  /* ------------------------------------------------------------------ */
  var CATS = [
    { k: 'violence', name: 'Fighting', opts: [['none', 'None'], ['cartoon', 'Cartoon fighting (no blood)'], ['weapons', 'Weapons: swords, blasters or explosions']] },
    { k: 'scary', name: 'Scary stuff', opts: [['none', 'None'], ['mild', 'A little spooky (dark places, jump scares)'], ['scary', 'Scary (monsters chase you)']] },
    { k: 'pvp', name: 'Players vs players', opts: [['off', 'No - players can\u2019t hurt each other'], ['on', 'Yes - players can fight each other']] }
  ];
  var ICON = { violence: '\u2694\uFE0F', scary: '\uD83D\uDC7B', pvp: '\uD83E\uDD4A', shop: '\uD83D\uDECD\uFE0F', vr: '\uD83E\uDD7D' };
  var OFFICIAL = {
    'sample-doors': { violence: 'none', scary: 'scary', pvp: 'off' },
    'sample-obby': { violence: 'none', scary: 'none', pvp: 'off' },
    'sample-coins': { violence: 'none', scary: 'none', pvp: 'off' },
    'sample-zombies': { violence: 'weapons', scary: 'mild', pvp: 'off' },
    'sample-physics': { violence: 'cartoon', scary: 'none', pvp: 'off' },
    'sample-garden': { violence: 'none', scary: 'none', pvp: 'off' },
    'sample-vr': { violence: 'none', scary: 'none', pvp: 'off' },
    'sample-town': { violence: 'none', scary: 'none', pvp: 'off' }
  };
  function clean(l) {
    if (!l || typeof l !== 'object') return null;
    var o = {};
    CATS.forEach(function (c) { var v = l[c.k]; if (c.opts.some(function (x) { return x[0] === v; })) o[c.k] = v; });
    if (l.shop === true || l.shop === false) o.shop = l.shop;
    return Object.keys(o).length ? o : null;
  }
  function labelsOf(g) {
    if (!g) return null;
    if (OFFICIAL[g.id]) return Object.assign({ shop: false }, OFFICIAL[g.id]);
    return clean(g.labels || (g.meta && g.meta.labels));
  }
  function age(l) {
    if (!l) return null;
    if (l.scary === 'scary') return '13+';
    if (l.violence === 'weapons' || l.scary === 'mild' || l.pvp === 'on') return '9+';
    return 'All ages';
  }
  function optText(k, v) { var c = CATS.find(function (c) { return c.k === k; }); var o = c && c.opts.find(function (o) { return o[0] === v; }); return o ? o[1] : ''; }
  window.__bvCleanLabels = clean;
  window.__bvRateChip = function (g) {
    var a = age(labelsOf(g)); if (!a) return '';
    return '<span class="tag rate-tag rate-' + (a === 'All ages' ? 'all' : a === '9+' ? 'nine' : 'teen') + '" title="Content rating">' + a + '</span>';
  };
  window.__bvLabelsUI = function (meta) {
    var l = clean(meta.labels) || {};
    var shop = (meta.products || []).length > 0;
    return '<fieldset class="bv-rate-fs"><legend>\uD83C\uDFF7\uFE0F Content rating <small>Tell players what\u2019s in your game. It sets the age label on your game card.</small></legend>' +
      CATS.map(function (c) {
        return '<label>' + ICON[c.k] + ' ' + c.name + '<select data-rate="' + c.k + '">' + c.opts.map(function (o) { return '<option value="' + o[0] + '"' + ((l[c.k] || c.opts[0][0]) === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label>';
      }).join('') +
      window.__bvRemixUI(meta) + '<small class="bv-rate-auto">' + (shop ? ICON.shop + ' Your game has shop items, so it will also say \u201CHas a shop\u201D.' : 'If you add shop items, the game will also say \u201CHas a shop\u201D.') + '</small></fieldset>';
  };
  window.__bvReadLabels = function (root, meta) {
    var o = {};
    root.querySelectorAll('[data-rate]').forEach(function (s) { o[s.dataset.rate] = s.value; });
    o.shop = !!(meta && meta.products && meta.products.length);
    var rm = root.querySelector('[data-remix]'); if (rm && meta) meta.remix = rm.checked;
    return clean(o);
  };
  async function flags(id) {
    try { var r = await X().ur('games/flags/' + id); var j = await r.json(); return j || {}; } catch (e) { return {}; }
  }
  window.__bvRateDetails = function (dlg, g, app) {
    try {
      window.__bvRemixDetails(dlg, g, app);
      var l = labelsOf(g);
      if (g && g.sample && !l) return;
      var box = document.createElement('div');
      box.className = 'bv-rate-sec';
      var a = age(l);
      var rows = l ? CATS.map(function (c) {
        var v = l[c.k] || c.opts[0][0];
        var none = v === 'none' || v === 'off';
        return '<li class="' + (none ? 'no' : 'yes') + '"><span>' + ICON[c.k] + '</span><b>' + c.name + '</b><em>' + esc(optText(c.k, v)) + '</em></li>';
      }).join('') + '<li class="' + (l.shop ? 'yes' : 'no') + '"><span>' + ICON.shop + '</span><b>Shop</b><em>' + (l.shop ? 'Sells items for Bricks (pretend money)' : 'No shop') + '</em></li>' +
        (g.vr && g.vr !== 'off' ? '<li class="yes"><span>' + ICON.vr + '</span><b>VR</b><em>' + (g.vr === 'required' ? 'Needs a VR headset' : 'Works in VR') + '</em></li>' : '') : '';
      box.innerHTML = '<h3>What\u2019s in this game ' + (a ? '<span class="rate-big rate-' + (a === 'All ages' ? 'all' : a === '9+' ? 'nine' : 'teen') + '">' + a + '</span>' : '') + '</h3>' +
        (l ? '<ul class="bv-rate-list">' + rows + '</ul>' : '<p class="bv-rate-none">The creator hasn\u2019t rated this game yet.</p>') +
        (g.remote || g.sample ? '<div class="bv-rate-flag"><span class="cnt"></span><button class="bv-btn small" data-rf="1">\u26A0\uFE0F Label looks wrong?</button></div>' : '') +
        (g.mine ? '<p class="bv-rate-none">Set this in Studio \u2192 Game Settings \u2192 Content rating.</p>' : '');
      var anchor = dlg.querySelector('.bv-badges-sec');
      if (anchor) anchor.parentNode.insertBefore(box, anchor);
      else { var acts = dlg.querySelector('.acts'); (acts ? acts.parentNode : dlg.querySelector('.bv-dialog') || dlg).insertBefore(box, acts || null); }
      box.addEventListener('click', function (e) { e.stopPropagation(); });
      if (!g.remote && !g.sample) return;
      var cnt = box.querySelector('.cnt');
      flags(g.id).then(function (f) {
        var n = Object.keys(f).length;
        if (n >= 3) cnt.innerHTML = '\u26A0\uFE0F ' + n + ' players say this label might be wrong.';
      });
      box.querySelector('[data-rf]').onclick = async function () {
        var btn = this;
        var pick = document.createElement('div');
        pick.className = 'bv-rate-pick';
        pick.innerHTML = '<p>What\u2019s missing from the label?</p>' + [['scary', 'It\u2019s scarier'], ['violence', 'More fighting or weapons'], ['pvp', 'Players can fight'], ['shop', 'It has a shop'], ['other', 'Something else']].map(function (o) { return '<button class="bv-btn small" data-r="' + o[0] + '">' + o[1] + '</button>'; }).join('');
        btn.replaceWith(pick);
        pick.onclick = async function (e) {
          var b = e.target.closest('[data-r]'); if (!b) return;
          try {
            var who = await X().Oy();
            await X().ur('games/flags/' + g.id + '/' + who.uid, { method: 'PUT', token: who.t, body: { r: b.dataset.r, t: Date.now() } });
            pick.innerHTML = '<p>Thanks! We\u2019ll let the creator know.</p>';
          } catch (err) {
            pick.innerHTML = '<p>Log in to report a label.</p>';
          }
        };
      };
    } catch (e) { console.warn('rating box', e); }
  };

  /* ------------------------------------------------------------------ */
  /* 2. Creators keep 90%                                                */
  /* ------------------------------------------------------------------ */
  var SHARE = 0.9;
  window.BV_CREATOR_SHARE = SHARE;
  function creatorOfGame(gid) {
    var ps = X().ps; var g = ps && ps.find && ps.find(gid);
    return g && g.creatorUid ? { uid: g.creatorUid, name: g.creator || 'the creator' } : null;
  }
  window.__bvShareNote = function (rt) {
    var c = rt && creatorOfGame(rt.gameId);
    return c ? '<small class="fine bv-share">\uD83D\uDC9A ' + Math.round(SHARE * 100) + '% of this goes to ' + esc(c.name) + ', who made this game.</small>' : '';
  };
  window.__bvPay = async function (kind, ref, price, what) {
    try {
      price = +price || 0; if (price <= 0) return;
      var c = kind === 'game' ? creatorOfGame(ref) : (ref && ref.uid ? { uid: ref.uid, name: ref.creator || 'the creator' } : null);
      if (!c) return;
      var who = await X().Oy();
      if (!who || who.uid === c.uid) return;
      var amt = Math.max(1, Math.floor(price * SHARE));
      await X().ur('earnings/' + c.uid, { method: 'POST', token: who.t, body: { amt: Math.min(amt, 9000), from: who.uid, t: Date.now(), what: String(what || '').slice(0, 80), gid: kind === 'game' ? String(ref).slice(0, 64) : String(ref.id || '').slice(0, 64) } });
      var app = window.__bvApp;
      if (kind === 'item' && app && app.toast) app.toast('\uD83D\uDC9A ' + amt + ' Bricks went to ' + c.name + ', who made this item.');
    } catch (e) { console.warn('Creator payout failed:', e && e.message); }
  };
  window.__bvClaim = async function (app) {
    var who; try { who = await X().Oy(); } catch (e) { return; }
    if (!who || !who.uid) return;
    var r = await X().ur('earnings/' + who.uid, { token: who.t }); var j = await r.json();
    if (!j) return;
    var keys = Object.keys(j); if (!keys.length) return;
    var del = {}; var sum = 0; var games = {};
    keys.forEach(function (k) { var e = j[k]; del[k] = null; if (e && +e.amt > 0) { sum += Math.min(9000, Math.floor(+e.amt)); var w = e.what || 'your stuff'; games[w] = (games[w] || 0) + Math.floor(+e.amt); } });
    await X().ur('earnings/' + who.uid, { method: 'PATCH', token: who.t, body: del });
    if (sum <= 0) return;
    var p = app._profile; p.bricks += sum; p.earned = (p.earned || 0) + sum;
    p.earnLog = (p.earnLog || []).concat(Object.keys(games).map(function (w) { return { w: w, b: games[w], t: Date.now() }; })).slice(-20);
    app.saveProfile();
    var top = Object.keys(games).sort(function (a, b) { return games[b] - games[a]; })[0];
    app.toast('\uD83D\uDCB0 You earned ' + sum + ' Bricks! Players bought ' + (keys.length === 1 ? 'something' : keys.length + ' things') + ' you made' + (top ? ' (most from \u201C' + top + '\u201D)' : '') + '.');
    var bal = document.querySelector('.bv-bal span'); if (bal) bal.textContent = Number(p.bricks).toLocaleString();
    paintEarn();
  };
  function paintEarn() {
    if (!/^#create/.test(location.hash)) return;
    var app = window.__bvApp; if (!app || !app._profile) return;
    var host = document.querySelector('.bv-app main, .bv-app .bv-main, .bv-app .bv-page') || document.querySelector('.bv-app');
    if (!host) return;
    var el = host.querySelector('.bv-earn');
    var p = app._profile;
    var html = '<div class="ic">\uD83D\uDCB0</div><div><b>Creators keep ' + Math.round(SHARE * 100) + '%</b><span>When players buy game passes, shop items or catalog items you made, ' + Math.round(SHARE * 100) + '% of the Bricks go straight to you.</span></div><div class="tot"><b>' + Number(p.earned || 0).toLocaleString() + '</b><span>Bricks earned</span></div>';
    if (!el) { el = document.createElement('div'); el.className = 'bv-earn'; host.insertBefore(el, host.firstChild); }
    if (el.innerHTML !== html) el.innerHTML = html;
  }
  new MutationObserver(function () { if (/^#create/.test(location.hash) && !document.querySelector('.bv-earn')) paintEarn(); }).observe(document.documentElement, { childList: true, subtree: true });

  /* ------------------------------------------------------------------ */
  /* 3. Photo to 3D                                                      */
  /* ------------------------------------------------------------------ */
  function loadImg(file) {
    return new Promise(function (res, rej) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () { URL.revokeObjectURL(u); res(im); };
      im.onerror = function () { URL.revokeObjectURL(u); rej(new Error('That file isn\u2019t a picture this browser can open.')); };
      im.src = u;
    });
  }
  function toCanvas(im, max) {
    var w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, s = Math.min(1, max / Math.max(w, h));
    var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c;
  }
  function kmeans(pts, k, it) {
    var n = pts.length / 3; if (!n) return [];
    var cs = []; for (var i = 0; i < k; i++) { var j = Math.floor((i + 0.5) * n / k) * 3; cs.push([pts[j], pts[j + 1], pts[j + 2]]); }
    var asg = new Int32Array(n);
    for (var t = 0; t < it; t++) {
      var sm = cs.map(function () { return [0, 0, 0, 0]; });
      for (var p = 0; p < n; p++) {
        var r = pts[p * 3], g = pts[p * 3 + 1], b = pts[p * 3 + 2], bi = 0, bd = 1e9;
        for (var q = 0; q < cs.length; q++) { var dr = r - cs[q][0], dg = g - cs[q][1], db = b - cs[q][2], d = dr * dr + dg * dg + db * db; if (d < bd) { bd = d; bi = q; } }
        asg[p] = bi; sm[bi][0] += r; sm[bi][1] += g; sm[bi][2] += b; sm[bi][3]++;
      }
      cs = cs.map(function (c, q) { return sm[q][3] ? [sm[q][0] / sm[q][3], sm[q][1] / sm[q][3], sm[q][2] / sm[q][3]] : c; });
    }
    return { centers: cs, assign: asg };
  }
  /* Finds the object: pixels that look like the border (background) and touch it are removed. */
  function segment(cv, strength) {
    var w = cv.width, h = cv.height, d = cv.getContext('2d').getImageData(0, 0, w, h).data;
    var bord = [], B = Math.max(2, Math.round(Math.min(w, h) * 0.02));
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      if (x < B || y < B || x >= w - B || y >= h - B) { var i = (y * w + x) * 4; bord.push(d[i], d[i + 1], d[i + 2]); }
    }
    var km = kmeans(bord, 5, 8), C = km.centers;
    var dist = new Float32Array(w * h);
    for (var p = 0; p < w * h; p++) {
      var r = d[p * 4], g = d[p * 4 + 1], b = d[p * 4 + 2], bd = 1e9;
      for (var q = 0; q < C.length; q++) { var dr = r - C[q][0], dg = g - C[q][1], db = b - C[q][2], dd = 0.3 * dr * dr + 0.59 * dg * dg + 0.11 * db * db; if (dd < bd) bd = dd; }
      dist[p] = Math.sqrt(bd);
    }
    var bvals = []; for (var y2 = 0; y2 < h; y2++) for (var x2 = 0; x2 < w; x2++) if (x2 < B || y2 < B || x2 >= w - B || y2 >= h - B) bvals.push(dist[y2 * w + x2]);
    bvals.sort(function (a, b) { return a - b; });
    var thr = (bvals[Math.floor(bvals.length * 0.9)] || 8) * 1.5 + 6;
    thr *= 0.45 + strength;
    var bg = new Uint8Array(w * h), st = [];
    for (var x3 = 0; x3 < w; x3++) { st.push(x3, (h - 1) * w + x3); }
    for (var y3 = 0; y3 < h; y3++) { st.push(y3 * w, y3 * w + w - 1); }
    while (st.length) {
      var k = st.pop(); if (bg[k] || dist[k] > thr) continue; bg[k] = 1;
      var kx = k % w, ky = (k / w) | 0;
      if (kx > 0) st.push(k - 1); if (kx < w - 1) st.push(k + 1); if (ky > 0) st.push(k - w); if (ky < h - 1) st.push(k + w);
    }
    var m = new Uint8Array(w * h); for (var z = 0; z < w * h; z++) m[z] = bg[z] ? 0 : 1;
    // open (remove specks), then keep the biggest piece
    var er = new Uint8Array(w * h);
    for (var yy = 1; yy < h - 1; yy++) for (var xx = 1; xx < w - 1; xx++) { var o = yy * w + xx; er[o] = m[o] & m[o - 1] & m[o + 1] & m[o - w] & m[o + w]; }
    var op = new Uint8Array(w * h);
    for (var y4 = 1; y4 < h - 1; y4++) for (var x4 = 1; x4 < w - 1; x4++) { var o2 = y4 * w + x4; op[o2] = (er[o2] | er[o2 - 1] | er[o2 + 1] | er[o2 - w] | er[o2 + w]) & m[o2]; }
    var lab = new Int32Array(w * h), best = 0, bestN = 0, id = 0;
    for (var s0 = 0; s0 < w * h; s0++) {
      if (!op[s0] || lab[s0]) continue; id++; var n = 0, q2 = [s0]; lab[s0] = id;
      while (q2.length) { var c = q2.pop(); n++; var cx = c % w, cy = (c / w) | 0;
        [[cx > 0, c - 1], [cx < w - 1, c + 1], [cy > 0, c - w], [cy < h - 1, c + w]].forEach(function (nb) { if (nb[0] && op[nb[1]] && !lab[nb[1]]) { lab[nb[1]] = id; q2.push(nb[1]); } }); }
      if (n > bestN) { bestN = n; best = id; }
    }
    var out = new Uint8Array(w * h); for (var t2 = 0; t2 < w * h; t2++) out[t2] = lab[t2] === best ? 1 : 0;
    return { w: w, h: h, mask: out, data: d, frac: bestN / (w * h) };
  }
  function wholeMask(cv) {
    var w = cv.width, h = cv.height, d = cv.getContext('2d').getImageData(0, 0, w, h).data, m = new Uint8Array(w * h).fill(1);
    return { w: w, h: h, mask: m, data: d, frac: 1 };
  }
  /* Shrinks a cut-out photo to a grid of cells: which cells are filled, and their colours. */
  function grid(seg, H) {
    var w = seg.w, h = seg.h, m = seg.mask, x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) if (m[y * w + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return null;
    var bw = x1 - x0 + 1, bh = y1 - y0 + 1, cell = bh / H, W = Math.max(1, Math.round(bw / cell));
    var fill = new Uint8Array(W * H), col = new Float32Array(W * H * 3);
    for (var gy = 0; gy < H; gy++) for (var gx = 0; gx < W; gx++) {
      var ax = x0 + gx * cell, ay = y0 + gy * cell, n = 0, tot = 0, r = 0, g = 0, b = 0;
      for (var py = Math.floor(ay); py < Math.min(y1 + 1, Math.ceil(ay + cell)); py++) for (var px = Math.floor(ax); px < Math.min(x1 + 1, Math.ceil(ax + cell)); px++) {
        tot++; var i = py * w + px; if (m[i]) { n++; r += seg.data[i * 4]; g += seg.data[i * 4 + 1]; b += seg.data[i * 4 + 2]; }
      }
      // cells are flipped vertically so y=0 is the bottom
      var o = (H - 1 - gy) * W + gx;
      if (tot && n / tot >= 0.45) { fill[o] = 1; col[o * 3] = r / n; col[o * 3 + 1] = g / n; col[o * 3 + 2] = b / n; }
    }
    return { W: W, H: H, fill: fill, col: col };
  }
  function distField(G) {
    var W = G.W, H = G.H, d = new Float32Array(W * H);
    for (var i = 0; i < W * H; i++) d[i] = G.fill[i] ? 1e9 : 0;
    var pass = function (x, y, ox, oy, c) { var nx = x + ox, ny = y + oy; var v = (nx < 0 || ny < 0 || nx >= W || ny >= H) ? 0 : d[ny * W + nx]; if (v + c < d[y * W + x]) d[y * W + x] = v + c; };
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) if (G.fill[y * W + x]) { pass(x, y, -1, 0, 1); pass(x, y, 0, -1, 1); pass(x, y, -1, -1, 1.414); pass(x, y, 1, -1, 1.414); }
    for (var y2 = H - 1; y2 >= 0; y2--) for (var x2 = W - 1; x2 >= 0; x2--) if (G.fill[y2 * W + x2]) { pass(x2, y2, 1, 0, 1); pass(x2, y2, 0, 1, 1); pass(x2, y2, 1, 1, 1.414); pass(x2, y2, -1, 1, 1.414); }
    return d;
  }
  /* Builds the voxel grid. One photo: puffs the outline into a rounded shape.
     Two photos: keeps only cells that are inside both the front and side outlines. */
  function voxels(F, S, puff, colors) {
    var W = F.W, H = F.H, D, vox, vc;
    if (S) {
      D = S.W; vox = new Uint8Array(W * H * D); vc = new Float32Array(W * H * D * 3);
      for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) for (var z = 0; z < D; z++) {
        var sy = Math.min(S.H - 1, Math.round(y * (S.H - 1) / Math.max(1, H - 1)));
        if (F.fill[y * W + x] && S.fill[sy * S.W + z]) vox[(y * D + z) * W + x] = 1;
      }
      for (var y1 = 0; y1 < H; y1++) for (var z1 = 0; z1 < D; z1++) {
        var sy1 = Math.min(S.H - 1, Math.round(y1 * (S.H - 1) / Math.max(1, H - 1)));
        var xs = []; for (var x1 = 0; x1 < W; x1++) if (vox[(y1 * D + z1) * W + x1]) xs.push(x1);
        for (var x5 = 0; x5 < W; x5++) {
          var o = (y1 * D + z1) * W + x5; if (!vox[o]) continue;
          var fi = y1 * W + x5, si = sy1 * S.W + z1, useSide = (x5 === xs[0] || x5 === xs[xs.length - 1]) && z1 !== firstZ(vox, W, D, x5, y1) && z1 !== lastZ(vox, W, D, x5, y1);
          var src = useSide ? S.col : F.col, k = useSide ? si : fi;
          vc[o * 3] = src[k * 3]; vc[o * 3 + 1] = src[k * 3 + 1]; vc[o * 3 + 2] = src[k * 3 + 2];
        }
      }
    } else {
      var df = distField(F), mx = 0; for (var i = 0; i < df.length; i++) if (df[i] < 1e8 && df[i] > mx) mx = df[i];
      var maxHalf = Math.max(1, Math.round(mx * puff));
      D = maxHalf * 2 + 1; vox = new Uint8Array(W * H * D); vc = new Float32Array(W * H * D * 3);
      for (var y2 = 0; y2 < H; y2++) for (var x2 = 0; x2 < W; x2++) {
        var fi2 = y2 * W + x2; if (!F.fill[fi2]) continue;
        var dd = Math.min(df[fi2], mx), hd = Math.round(maxHalf * Math.sqrt(Math.max(0, dd - 0.5) / Math.max(0.5, mx - 0.5)));
        for (var z2 = maxHalf - hd; z2 <= maxHalf + hd; z2++) { var o2 = (y2 * D + z2) * W + x2; vox[o2] = 1; vc[o2 * 3] = F.col[fi2 * 3]; vc[o2 * 3 + 1] = F.col[fi2 * 3 + 1]; vc[o2 * 3 + 2] = F.col[fi2 * 3 + 2]; }
      }
    }
    // fewer colours = bigger merged bricks = fewer parts
    var pts = []; for (var v = 0; v < vox.length; v++) if (vox[v]) pts.push(vc[v * 3], vc[v * 3 + 1], vc[v * 3 + 2]);
    var km = kmeans(pts, Math.min(colors, Math.max(1, pts.length / 3 | 0)), 10), ci = new Int16Array(vox.length).fill(-1), n = 0;
    for (var v2 = 0; v2 < vox.length; v2++) if (vox[v2]) ci[v2] = km.assign[n++];
    return { W: W, H: H, D: D, ci: ci, pal: km.centers };
  }
  function firstZ(vox, W, D, x, y) { for (var z = 0; z < D; z++) if (vox[(y * D + z) * W + x]) return z; return -1; }
  function lastZ(vox, W, D, x, y) { for (var z = D - 1; z >= 0; z--) if (vox[(y * D + z) * W + x]) return z; return -1; }
  /* Greedy merge: joins same-coloured neighbour cells into the biggest boxes it can. */
  function boxes(V) {
    var W = V.W, H = V.H, D = V.D, ci = V.ci, used = new Uint8Array(ci.length), out = [];
    var at = function (x, y, z) { return (y * D + z) * W + x; };
    for (var y = 0; y < H; y++) for (var z = 0; z < D; z++) for (var x = 0; x < W; x++) {
      var o = at(x, y, z), c = ci[o]; if (c < 0 || used[o]) continue;
      var x2 = x; while (x2 + 1 < W && ci[at(x2 + 1, y, z)] === c && !used[at(x2 + 1, y, z)]) x2++;
      var z2 = z, ok;
      for (;;) { if (z2 + 1 >= D) break; ok = true; for (var i = x; i <= x2; i++) { var p = at(i, y, z2 + 1); if (ci[p] !== c || used[p]) { ok = false; break; } } if (!ok) break; z2++; }
      var y2 = y;
      for (;;) { if (y2 + 1 >= H) break; ok = true; for (var zz = z; zz <= z2 && ok; zz++) for (var xx = x; xx <= x2; xx++) { var p2 = at(xx, y2 + 1, zz); if (ci[p2] !== c || used[p2]) { ok = false; break; } } if (!ok) break; y2++; }
      for (var a = y; a <= y2; a++) for (var b = z; b <= z2; b++) for (var e = x; e <= x2; e++) used[at(e, a, b)] = 1;
      out.push({ x: x, y: y, z: z, w: x2 - x + 1, h: y2 - y + 1, d: z2 - z + 1, c: c });
    }
    return out;
  }
  window.__bvPhotoCore = { segment: segment, grid: grid, voxels: voxels, boxes: boxes, wholeMask: wholeMask };

  function previewMask(cv, seg) {
    var o = document.createElement('canvas'); o.width = seg.w; o.height = seg.h;
    var ctx = o.getContext('2d'), id = ctx.createImageData(seg.w, seg.h);
    for (var i = 0; i < seg.w * seg.h; i++) {
      var x = i % seg.w, y = (i / seg.w) | 0, chk = ((x >> 3) + (y >> 3)) & 1 ? 70 : 40;
      if (seg.mask[i]) { id.data[i * 4] = seg.data[i * 4]; id.data[i * 4 + 1] = seg.data[i * 4 + 1]; id.data[i * 4 + 2] = seg.data[i * 4 + 2]; }
      else { id.data[i * 4] = chk; id.data[i * 4 + 1] = chk; id.data[i * 4 + 2] = chk + 10; }
      id.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(id, 0, 0); return o;
  }

  window.__bvPhoto3D = function (st, T) {
    var V3 = T.V3, C3 = T.C3;
    var bg = document.createElement('div'); bg.className = 'bv-dialog-bg bv-p3d-bg';
    bg.innerHTML = '<div class="bv-dialog bv-p3d"><h3>\uD83D\uDCF7 Photo to 3D</h3>' +
      '<p>Take a photo of a real thing \u2014 a toy, a mug, a plant, your shoe \u2014 and Brickverse turns it into a 3D brick model. <b>Tip:</b> put it in front of a plain wall or table so the background is easy to remove.</p>' +
      '<div class="bv-p3d-shots">' +
      '<div class="shot" data-s="front"><div class="pv"><span>\uD83D\uDCF8<br>Front photo</span></div><label class="bv-btn primary">Take or choose photo<input type="file" accept="image/*" capture="environment" hidden></label></div>' +
      '<div class="shot" data-s="side"><div class="pv"><span>\uD83D\uDCF8<br>Side photo <small>(optional, better shape)</small></span></div><label class="bv-btn">Add side photo<input type="file" accept="image/*" capture="environment" hidden></label></div>' +
      '</div>' +
      '<div class="bv-p3d-opts">' +
      '<label>Background removal <input type="range" min="0" max="1" step="0.05" value="0.55" data-o="cut"></label>' +
      '<label><input type="checkbox" data-o="whole"> Keep the whole picture (no background removal)</label>' +
      '<label>Detail <input type="range" min="12" max="48" step="2" value="28" data-o="detail"></label>' +
      '<label>Height in studs <input type="number" min="2" max="60" value="8" data-o="size"></label>' +
      '<label class="puff">Thickness <input type="range" min="0.15" max="1" step="0.05" value="0.6" data-o="puff"></label>' +
      '<label>Colours <input type="range" min="4" max="24" step="1" value="12" data-o="colors"></label>' +
      '</div><p class="bv-p3d-info">Add a front photo to start.</p>' +
      '<div class="btns"><button class="bv-btn" data-d="cancel">Cancel</button><button class="bv-btn primary" data-d="build" disabled>Build model</button></div></div>';
    document.body.appendChild(bg); stop(bg);
    var $ = function (s) { return bg.querySelector(s); };
    var shots = { front: null, side: null }, segs = { front: null, side: null }, plan = null, busy = false;
    var info = $('.bv-p3d-info'), buildBtn = $('[data-d="build"]');
    var opt = function (k) { var el = $('[data-o="' + k + '"]'); return el.type === 'checkbox' ? el.checked : +el.value; };
    function recompute() {
      ['front', 'side'].forEach(function (k) {
        if (!shots[k]) return;
        segs[k] = opt('whole') ? wholeMask(shots[k]) : segment(shots[k], opt('cut'));
        var pv = bg.querySelector('[data-s="' + k + '"] .pv'); pv.innerHTML = ''; pv.appendChild(previewMask(shots[k], segs[k]));
      });
      $('.puff').style.display = shots.side ? 'none' : '';
      if (!segs.front) return;
      var f = segs.front.frac;
      if (f < 0.02) { info.textContent = 'Couldn\u2019t find the object. Lower \u201CBackground removal\u201D, or try a photo against a plainer background.'; buildBtn.disabled = true; plan = null; return; }
      var H = opt('detail'), F = grid(segs.front, H), S = segs.side ? grid(segs.side, H) : null;
      if (!F || (segs.side && !S)) { buildBtn.disabled = true; return; }
      var V = voxels(F, S, opt('puff'), opt('colors')), bx = boxes(V);
      plan = { V: V, bx: bx };
      info.innerHTML = 'Will build <b>' + bx.length + '</b> bricks, ' + V.W + ' \u00D7 ' + V.H + ' \u00D7 ' + V.D + ' cells.' + (bx.length > 900 ? ' That\u2019s a lot \u2014 lower Detail or Colours so the game stays fast.' : '') + (f > 0.92 && !opt('whole') ? ' <br>\u26A0\uFE0F Most of the photo was kept. A plainer background works better.' : '');
      buildBtn.disabled = bx.length > 2500;
    }
    bg.querySelectorAll('input[type=file]').forEach(function (inp) {
      inp.onchange = async function () {
        var k = inp.closest('.shot').dataset.s, file = inp.files[0]; if (!file || busy) return;
        busy = true; info.textContent = 'Checking picture\u2026';
        try {
          var im = await loadImg(file), cv = toCanvas(im, 220), check = toCanvas(im, 256).toDataURL('image/jpeg', 0.85);
          var scan = X().lY ? await X().lY(check) : { ok: true };
          if (!scan.ok) { info.textContent = scan.reason || 'That picture was blocked.'; busy = false; return; }
          shots[k] = cv; recompute();
        } catch (e) { info.textContent = e.message || String(e); }
        busy = false; inp.value = '';
      };
    });
    bg.querySelectorAll('[data-o]').forEach(function (el) { el.addEventListener('input', function () { if (shots.front) recompute(); }); });
    bg.addEventListener('click', function (e) {
      var b = e.target.closest('[data-d]'); if (!b) { if (e.target === bg) bg.remove(); return; }
      if (b.dataset.d === 'cancel') { bg.remove(); return; }
      if (b.dataset.d === 'build' && plan) { build(plan); bg.remove(); }
    });
    function build(pl) {
      var V = pl.V, size = Math.max(2, Math.min(60, opt('size') || 8)), vs = size / V.H;
      var hit = (st.renderer && st.renderer.pick && st.renderer.pick(0, 0)) || null, base = hit && hit.point ? hit.point : { x: 0, y: 0, z: 0 };
      // turn the front of the model toward the Studio camera (in quarter turns so bricks stay straight)
      var turn = 0;
      try {
        var cam = st.renderer.camera || st.renderer.cam;
        if (cam && cam.position) { var ang = Math.atan2(cam.position.x - base.x, cam.position.z - base.z); turn = ((Math.round(ang / (Math.PI / 2)) % 4) + 4) % 4; }
      } catch (e) {}
      st.history.push('Photo to 3D');
      var model = st.game.create('Model'); model.props.Name = 'Photo Model';
      var cx = V.W / 2, cz = V.D / 2;
      pl.bx.forEach(function (b) {
        var p = st.game.create('Part');
        p.props.Name = 'Brick'; p.props.Anchored = true;
        var lx = (b.x + b.w / 2 - cx) * vs, lz = -(b.z + b.d / 2 - cz) * vs, sx = b.w * vs, sz = b.d * vs, rx = lx, rz = lz, t;
        for (var i = 0; i < turn; i++) { t = rx; rx = rz; rz = -t; t = sx; sx = sz; sz = t; }
        p.set('Size', new V3(sx, b.h * vs, sz));
        p.set('Position', new V3(base.x + rx, base.y + (b.y + b.h / 2) * vs, base.z + rz));
        var c = V.pal[b.c]; p.set('Color', new C3(c[0] / 255, c[1] / 255, c[2] / 255));
        p.setParent(model);
      });
      model.setParent(st.game.workspace);
      st.select([model]); st.markDirty();
      st.toast('Built \u201CPhoto Model\u201D from ' + pl.bx.length + ' bricks');
    }
  };

  /* ------------------------------------------------------------------ */
  /* 4. Remix: copy a game whose creator allows it, with credit          */
  /* ------------------------------------------------------------------ */
  function cleanRemixOf(r) {
    if (!r || typeof r !== 'object' || !r.id) return null;
    return { id: String(r.id).slice(0, 64), name: String(r.name || '').slice(0, 60), creator: String(r.creator || '').slice(0, 40) };
  }
  window.__bvCleanRemixOf = cleanRemixOf;
  window.__bvRemixUI = function (meta) {
    return '<label class="bv-remix-opt"><input type="checkbox" data-remix ' + (meta.remix ? 'checked' : '') + '> \uD83D\uDD01 Let other players remix this game <small>They get their own copy to change. Your name is shown on it as the original creator.</small></label>';
  };
  function canRemix(g) { return !!g && !g.mine && (g.sample || (g.remote && g.remix)); }
  window.__bvRemixDetails = function (dlg, g, app) {
    try {
      var box = document.createElement('div'); box.className = 'bv-remix-sec';
      var html = '';
      if (g.remixOf && g.remixOf.name) html += '<p class="bv-remix-of">\uD83D\uDD01 Remix of <b>' + esc(g.remixOf.name) + '</b>' + (g.remixOf.creator ? ' by ' + esc(g.remixOf.creator) : '') + '</p>';
      if (canRemix(g)) html += '<button class="bv-btn bv-remix-btn" data-remix-go>\uD83D\uDD01 Remix this game</button><small>Makes your own copy in Develop so you can change anything.</small>';
      if (!html) return;
      box.innerHTML = html;
      var sec = dlg.querySelector('.bv-rate-sec') || dlg.querySelector('.bv-badges-sec');
      if (sec) sec.parentNode.insertBefore(box, sec); else (dlg.querySelector('.bv-dialog') || dlg).appendChild(box);
      box.addEventListener('click', function (e) { e.stopPropagation(); });
      var go = box.querySelector('[data-remix-go]');
      if (go) go.onclick = async function () {
        go.disabled = true; go.textContent = 'Copying\u2026';
        try {
          var data = await app.gameData(g); if (!data) throw new Error('Couldn\u2019t load that game');
          data = JSON.parse(JSON.stringify(data));
          var id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
          var m = data.meta || {};
          await X().bi.saveGame(id, { name: String(g.name || 'Game').slice(0, 48) + ' (Remix)', description: g.description || '', genre: g.genre || 'All', vr: g.vr || m.vr || 'off', labels: clean(g.labels) || (OFFICIAL[g.id] ? Object.assign({}, OFFICIAL[g.id]) : null), remixOf: { id: g.id, name: g.name, creator: g.creator || '' }, updated: Date.now() }, data);
          dlg.remove();
          app.openStudio(id);
          setTimeout(function () { app.studio && app.studio.toast && app.studio.toast('\uD83D\uDD01 Remixing \u201C' + g.name + '\u201D \u2014 it\u2019s your copy now'); }, 900);
        } catch (e) { go.disabled = false; go.textContent = '\uD83D\uDD01 Remix this game'; app.toast && app.toast(e.message || String(e)); }
      };
    } catch (e) { console.warn('remix box', e); }
  };

  /* ------------------------------------------------------------------ */
  /* 5. Ghost runs: race a see-through copy of your best run             */
  /* ------------------------------------------------------------------ */
  var LIMBS = ['Torso', 'Head', 'Left Arm', 'Right Arm', 'Left Leg', 'Right Leg'];
  var FPS = 10, MAXT = 180;
  var ghostIdx = function () { try { return JSON.parse(localStorage.getItem('bv_ghosts') || '[]'); } catch (e) { return []; } };
  function loadGhost(gid) { try { return JSON.parse(localStorage.getItem('bv_ghost_' + gid) || 'null'); } catch (e) { return null; } }
  function saveGhost(gid, run) {
    try {
      var idx = ghostIdx().filter(function (x) { return x !== gid; }); idx.unshift(gid);
      while (idx.length > 8) localStorage.removeItem('bv_ghost_' + idx.pop());
      localStorage.setItem('bv_ghost_' + gid, JSON.stringify(run)); localStorage.setItem('bv_ghosts', JSON.stringify(idx));
    } catch (e) { console.warn('ghost not saved', e); }
  }
  function score(rt) {
    try {
      var ls = rt.player.findFirstChild('leaderstats'); if (!ls || !ls.children.length) return null;
      var v = ls.children[0]; return { name: v.props.Name, v: +v.props.Value || 0 };
    } catch (e) { return null; }
  }
  function limbMeshes(rt) {
    var ch = rt.player && rt.player.props.Character; if (!ch) return null;
    var out = [];
    for (var i = 0; i < LIMBS.length; i++) { var inst = ch.findFirstChild(LIMBS[i]), r = inst && inst._r, m = r && (r.isObject3D ? r : (r.mesh || r.obj || r.group)); if (!m || !m.isObject3D) return null; out.push(m); }
    return out;
  }
  var G = { rt: null, rec: null, t0: 0, ghost: null, run: null, hud: null, hidden: false };
  function r2(v) { return Math.round(v * 100) / 100; }
  function sample(ms) {
    var f = [];
    for (var i = 0; i < ms.length; i++) { var m = ms[i]; m.updateMatrixWorld(); var e = m.matrixWorld.elements, q = m.getWorldQuaternion(sample.q || (sample.q = new m.quaternion.constructor())); f.push(r2(e[12]), r2(e[13]), r2(e[14]), r2(q.x), r2(q.y), r2(q.z), r2(q.w)); }
    return f;
  }
  function makeGhost(rt, ms) {
    var group = new (Object.getPrototypeOf(Object.getPrototypeOf(rt.renderer.scene)).constructor)(); // a plain Object3D
    group.matrixAutoUpdate = true;
    var mats = [];
    var meshes = ms.map(function (m) {
      var saved = []; m.traverse(function (o) { saved.push([o, o.userData]); o.userData = {}; });
      var c; try { c = m.clone(true); } finally { saved.forEach(function (x) { x[0].userData = x[1]; }); }
      c.traverse(function (o) {
        if (o.material) {
          var gm = new (o.material.constructor)({ color: 0x7fd6ff, transparent: true, opacity: 0.38, depthWrite: false });
          if (gm.emissive) gm.emissive.setHex(0x2a6cff);
          mats.push(gm); o.material = gm; o.castShadow = false; o.receiveShadow = false;
        }
      });
      c.matrixAutoUpdate = true; c.scale.set(1, 1, 1); m.updateMatrixWorld(); var sc = new m.position.constructor(); m.getWorldScale(sc); c.scale.copy(sc); group.add(c); return c;
    });
    rt.renderer.scene.add(group);
    return { group: group, meshes: meshes, mats: mats };
  }
  function ghostHud(rt, run) {
    var host = document.querySelector('.bv-play-root, .bv-player, .bv-vp') || document.body;
    var el = document.createElement('div'); el.className = 'bv-ghost-hud';
    el.innerHTML = '\uD83D\uDC7B <span>Racing your best run' + (run.s ? ' (' + esc(run.s.name) + ' ' + run.s.v + ')' : '') + '</span><button title="Show or hide your ghost">Hide</button>';
    el.querySelector('button').onclick = function (e) { e.stopPropagation(); G.hidden = !G.hidden; this.textContent = G.hidden ? 'Show' : 'Hide'; if (G.ghost) G.ghost.group.visible = !G.hidden; };
    ['mousedown', 'pointerdown', 'keydown'].forEach(function (t) { el.addEventListener(t, function (e) { e.stopPropagation(); }); });
    host.appendChild(el); return el;
  }
  function endSession() {
    var rt = G.rt;
    if (G.rec && G.rec.frames.length > FPS * 3) {
      var gid = G.rec.gid, s = G.rec.s, old = loadGhost(gid);
      var better = !old || (s && (!old.s || s.v > old.s.v || (s.v === old.s.v && G.rec.frames.length < old.f.length))) || (!s && !(old && old.s));
      if (better) saveGhost(gid, { f: G.rec.frames, s: s, d: Date.now() });
    }
    if (G.ghost) { try { G.ghost.group.parent && G.ghost.group.parent.remove(G.ghost.group); G.ghost.mats.forEach(function (m) { m.dispose(); }); } catch (e) {} }
    if (G.hud) G.hud.remove();
    G.rt = null; G.rec = null; G.ghost = null; G.run = null; G.hud = null;
    void rt;
  }
  function tick() {
    var app = window.__bvApp, P = app && app.player, rt = P && P.rt;
    if (G.rt && (rt !== G.rt || !G.rt.running)) endSession();
    if (!rt || !rt.running || rt.studio || !rt.gameId || (rt.vr && rt.vr.active)) return;
    if (!G.rt) { G.rt = rt; G.t0 = performance.now(); G.rec = { gid: rt.gameId, frames: [], s: null }; G.run = loadGhost(rt.gameId); G.hidden = false; }
    var ms = limbMeshes(rt); if (!ms) return;
    var t = (performance.now() - G.t0) / 1000;
    if (G.rec.frames.length < t * FPS && t < MAXT) { G.rec.frames.push(sample(ms)); var sc = score(rt); if (sc && (!G.rec.s || sc.v >= G.rec.s.v)) G.rec.s = sc; }
    var run = G.run;
    if (run && run.f && run.f.length) {
      if (!G.ghost) { G.ghost = makeGhost(rt, ms); G.hud = ghostHud(rt, run); }
      var fi = t * FPS, i0 = Math.min(run.f.length - 1, Math.floor(fi)), i1 = Math.min(run.f.length - 1, i0 + 1), a = Math.min(1, fi - i0), A = run.f[i0], B = run.f[i1];
      G.ghost.group.visible = !G.hidden;
      for (var k = 0; k < G.ghost.meshes.length; k++) {
        var o = k * 7, g = G.ghost.meshes[k];
        g.position.set(A[o] + (B[o] - A[o]) * a, A[o + 1] + (B[o + 1] - A[o + 1]) * a, A[o + 2] + (B[o + 2] - A[o + 2]) * a);
        g.quaternion.set(A[o + 3], A[o + 4], A[o + 5], A[o + 6]); if (a > 0.5) g.quaternion.set(B[o + 3], B[o + 4], B[o + 5], B[o + 6]); g.quaternion.normalize();
      }
      if (fi > run.f.length + FPS * 2 && G.ghost.group.visible) { G.ghost.group.visible = false; if (G.hud) G.hud.querySelector('span').textContent = 'Your ghost finished its run'; }
    }
  }
  function loop() { try { tick(); } catch (e) { if (!loop.warned) { loop.warned = 1; console.warn('ghost', e); } } requestAnimationFrame(loop); }
  requestAnimationFrame(loop);
  window.__bvGhost = G;

  /* ------------------------------------------------------------------ */
  /* 6. Daily streak: come back each day for more Bricks                 */
  /* ------------------------------------------------------------------ */
  function dayKey(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function dailyReward(streak) { return Math.min(10 + (streak - 1) * 5, 50) + (streak % 7 === 0 ? 50 : 0); }
  window.__bvDaily = function (app) {
    var p = app && app._profile; if (!p) return;
    var now = new Date(), today = dayKey(now), y = new Date(now); y.setDate(now.getDate() - 1);
    var d = p.daily || {};
    if (d.last === today) return;
    var streak = d.last === dayKey(y) ? (d.streak || 0) + 1 : 1, got = dailyReward(streak);
    p.daily = { last: today, streak: streak, best: Math.max(streak, d.best || 0) };
    p.bricks += got; app.saveProfile();
    var bal = document.querySelector('.bv-bal span'); if (bal) bal.textContent = Number(p.bricks).toLocaleString();
    var wk = ((streak - 1) % 7) + 1, row = '';
    for (var i = 1; i <= 7; i++) row += '<div class="d ' + (i < wk ? 'done' : i === wk ? 'now' : '') + '"><b>' + (i === 7 ? '\uD83C\uDF81' : 'Day ' + i) + '</b><span>' + dailyReward(streak - wk + i) + '</span></div>';
    var bg = document.createElement('div'); bg.className = 'bv-dialog-bg bv-daily-bg';
    bg.innerHTML = '<div class="bv-dialog bv-daily"><div class="flame">\uD83D\uDD25</div><h3>' + (streak > 1 ? streak + '-day streak!' : 'Daily reward') + '</h3><p>You got <b>+' + got + ' Bricks</b> for playing today.' + (streak > 1 ? ' Keep it going tomorrow for more!' : ' Come back tomorrow to start a streak.') + '</p><div class="bv-daily-row">' + row + '</div><div class="btns"><button class="bv-btn primary" data-d="ok">Nice!</button></div></div>';
    bg.onclick = function (e) { if (e.target === bg || e.target.closest('[data-d]')) bg.remove(); };
    document.body.appendChild(bg); stop(bg);
  };
  (function waitDaily() {
    var app = window.__bvApp;
    if (app && app._profile && !app.player && !app.studio && document.querySelector('.bv-app')) { setTimeout(function () { if (!window.__bvApp.player && !window.__bvApp.studio) window.__bvDaily(window.__bvApp); }, 1500); return; }
    setTimeout(waitDaily, 1000);
  })();
})();

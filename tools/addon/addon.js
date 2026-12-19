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
    var ic = window.__bvIconOf && window.__bvIconOf(g), icon = ic ? '<img class="bv-gicon" src="' + ic + '" alt="" loading="lazy">' : '';
    var a = age(labelsOf(g)); if (!a) return icon;
    return icon + '<span class="tag rate-tag rate-' + (a === 'All ages' ? 'all' : a === '9+' ? 'nine' : 'teen') + '" title="Content rating">' + a + '</span>';
  };
  window.__bvLabelsUI = function (meta) {
    var l = clean(meta.labels) || {};
    var shop = (meta.products || []).length > 0;
    setTimeout(function () { var app = window.__bvApp; var root = document.querySelector('.bv-icon-fs'); if (root) window.__bvWireIcon(root.parentNode, app && app.studio); }, 0);
    return window.__bvIconUI(meta) + '<fieldset class="bv-rate-fs"><legend>\uD83C\uDFF7\uFE0F Content rating <small>Tell players what\u2019s in your game. It sets the age label on your game card.</small></legend>' +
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
    var ic = root.querySelector('[data-icon]'); if (ic && meta) meta.icon = cleanIcon(ic.value) || null;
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

  /* ------------------------------------------------------------------ */
  /* 7. Custom game icons                                                */
  /* ------------------------------------------------------------------ */
  function cleanIcon(v) { return typeof v === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v) && v.length < 90000 ? v : null; }
  window.__bvCleanIcon = cleanIcon;
  function squareJpeg(src, size) {
    var w = src.naturalWidth || src.width, h = src.naturalHeight || src.height, s = Math.min(w, h);
    var c = document.createElement('canvas'); c.width = c.height = size;
    var x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
    x.drawImage(src, (w - s) / 2, (h - s) / 2, s, s, 0, 0, size, size);
    return c.toDataURL('image/jpeg', 0.82);
  }
  window.__bvIconUI = function (meta) {
    var ic = cleanIcon(meta.icon);
    return '<fieldset class="bv-icon-fs"><legend>\uD83D\uDDBC\uFE0F Game icon <small>A square picture that shows on your game card, like an app icon.</small></legend>' +
      '<div class="bv-icon-row"><div class="bv-icon-pv">' + (ic ? '<img src="' + ic + '" alt="">' : '<span>No icon</span>') + '</div>' +
      '<div class="bv-icon-btns"><label class="bv-btn">Upload picture<input type="file" accept="image/*" hidden data-icon-file></label>' +
      '<button type="button" class="bv-btn" data-icon-shot>Use a screenshot</button>' +
      '<button type="button" class="bv-btn" data-icon-clear' + (ic ? '' : ' hidden') + '>Remove</button>' +
      '<small class="bv-icon-msg"></small></div></div><input type="hidden" data-icon value="' + (ic || '') + '"></fieldset>';
  };
  window.__bvWireIcon = function (root, st) {
    var fs = root.querySelector('.bv-icon-fs'); if (!fs || fs.dataset.wired) return; fs.dataset.wired = 1;
    var hid = fs.querySelector('[data-icon]'), pv = fs.querySelector('.bv-icon-pv'), msg = fs.querySelector('.bv-icon-msg'), clr = fs.querySelector('[data-icon-clear]');
    async function setIcon(url) {
      msg.textContent = 'Checking picture\u2026';
      try { var r = X().lY ? await X().lY(url) : { ok: true }; if (!r.ok) { msg.textContent = r.reason || 'That picture was blocked.'; return; } } catch (e) {}
      hid.value = url; pv.innerHTML = '<img src="' + url + '" alt="">'; clr.hidden = false; msg.textContent = 'Looks great! Press Save to keep it.';
    }
    fs.querySelector('[data-icon-file]').onchange = async function () {
      var f = this.files[0]; this.value = ''; if (!f) return;
      try { var im = await loadImg(f); setIcon(squareJpeg(im, 256)); } catch (e) { msg.textContent = e.message; }
    };
    fs.querySelector('[data-icon-shot]').onclick = function () {
      try {
        var url = st && st.renderer && st.renderer.screenshot && st.renderer.screenshot();
        if (!url) { msg.textContent = 'Couldn\u2019t take a screenshot here.'; return; }
        var im = new Image(); im.onload = function () { setIcon(squareJpeg(im, 256)); }; im.src = url;
      } catch (e) { msg.textContent = e.message; }
    };
    clr.onclick = function () { hid.value = ''; pv.innerHTML = '<span>No icon</span>'; clr.hidden = true; msg.textContent = ''; };
  };
  function iconOf(g) { return g ? cleanIcon(g.icon || (g.meta && g.meta.icon)) : null; }
  window.__bvIconOf = iconOf;

  /* ------------------------------------------------------------------ */
  /* 8. More badges for the Brickverse games                             */
  /* ------------------------------------------------------------------ */
  var LUA_HEAD = 'local Players = game:GetService("Players")\nlocal BadgeService = game:GetService("BadgeService")\n' +
    'local function give(player, id) pcall(function() BadgeService:AwardBadge(player.UserId, id) end) end\n' +
    'local function stat(player, name) local ls = player:WaitForChild("leaderstats", 30) return ls and ls:WaitForChild(name, 30) end\n' +
    'local function each(fn) Players.PlayerAdded:Connect(fn) for _, p in ipairs(Players:GetPlayers()) do task.spawn(fn, p) end end\n' +
    'local function root(player) local c = player.Character return c and c:FindFirstChild("HumanoidRootPart") end\n';
  var L = {
    time: function (id, secs) { return 'each(function(player) task.wait(' + secs + ') if player.Parent then give(player, ' + id + ') end end)\n'; },
    stat: function (id, name, n) { return 'each(function(player) local s = stat(player, "' + name + '") if not s then return end local function chk(v) if v >= ' + n + ' then give(player, ' + id + ') end end chk(s.Value) s.Changed:Connect(chk) end)\n'; },
    quick: function (id, name, n, secs) { return 'each(function(player) local t0 = os.clock() local s = stat(player, "' + name + '") if not s then return end s.Changed:Connect(function(v) if v >= ' + n + ' and os.clock() - t0 <= ' + secs + ' then give(player, ' + id + ') end end) end)\n'; },
    walk: function (id, studs) { return 'each(function(player) local total, last = 0, nil while player.Parent do task.wait(0.5) local r = root(player) if r then if last then local d = (r.Position - last).Magnitude if d < 30 then total = total + d end end last = r.Position if total >= ' + studs + ' then give(player, ' + id + ') return end end end end)\n'; },
    launch: function (id, studs) { return 'each(function(player) local last = nil while player.Parent do task.wait(0.25) local r = root(player) if r then if last and (r.Position - last).Magnitude >= ' + studs + ' then give(player, ' + id + ') return end last = r.Position end end end)\n'; },
    height: function (id, y) { return 'each(function(player) while player.Parent do task.wait(0.3) local r = root(player) if r and r.Position.Y >= ' + y + ' then give(player, ' + id + ') return end end end)\n'; },
    join: function (id) { return 'each(function(player) task.wait(2) give(player, ' + id + ') end)\n'; }
  };
  var EXTRA = {
    'sample-obby': [[3, 'Lava Dodger', '\uD83D\uDD25', 'Reach stage 5', L.stat(3, 'Stage', 5)], [4, 'Triple Champion', '\uD83C\uDFC6', 'Win the tower 3 times', L.stat(4, 'Wins', 3)], [5, 'Speedy Climber', '\u26A1', 'Reach stage 3 within 90 seconds', L.quick(5, 'Stage', 3, 90)], [6, 'Tower Regular', '\u23F0', 'Play for 10 minutes in one visit', L.time(6, 600)]],
    'sample-coins': [[4, 'Coin Hoarder', '\uD83D\uDCB0', 'Collect 250 coins', L.stat(4, 'Coins', 250)], [5, 'Quick Hands', '\u26A1', 'Grab 10 coins within 30 seconds', L.quick(5, 'Coins', 10, 30)], [6, 'Park Explorer', '\uD83D\uDC5F', 'Walk 2,000 studs', L.walk(6, 2000)], [7, 'Park Regular', '\u23F0', 'Play for 10 minutes in one visit', L.time(7, 600)]],
    'sample-zombies': [[5, 'Wave 15', '\uD83C\uDF0A', 'Survive to wave 15', L.stat(5, 'Wave', 15)], [6, 'Zombie Hunter', '\uD83E\uDDDF', 'Knock out 100 zombies', L.stat(6, 'KOs', 100)], [7, 'Fast Fighter', '\u26A1', 'Knock out 5 zombies within 60 seconds', L.quick(7, 'KOs', 5, 60)], [8, 'Arena Veteran', '\u23F0', 'Play for 15 minutes in one visit', L.time(8, 900)]],
    'sample-doors': [[3, 'Brave Soul', '\uD83D\uDD6F\uFE0F', 'Stay in the hotel for 5 minutes', L.time(3, 300)], [4, 'Night Shift', '\uD83C\uDF19', 'Stay in the hotel for 15 minutes', L.time(4, 900)], [5, 'Hallway Wanderer', '\uD83D\uDEAA', 'Walk 1,500 studs through the hotel', L.walk(5, 1500)]],
    'sample-physics': [[4, 'Launched!', '\uD83D\uDE80', 'Get flung really fast', L.launch(4, 18)], [5, 'Stratosphere', '\uD83C\uDF0C', 'Fly higher than 150 studs', L.height(5, 150)], [6, 'Mad Scientist', '\u23F0', 'Experiment for 10 minutes in one visit', L.time(6, 600)]],
    'sample-town': [[4, 'Town Explorer', '\uD83D\uDDFA\uFE0F', 'Walk 2,500 studs around town', L.walk(4, 2500)], [5, 'Local', '\uD83C\uDFE0', 'Hang out for 10 minutes in one visit', L.time(5, 600)], [6, 'Rooftop View', '\uD83C\uDF06', 'Climb higher than 40 studs', L.height(6, 40)]],
    'sample-garden': [[5, 'Rich Farmer', '\uD83E\uDD11', 'Have 5,000 coins', L.stat(5, 'Coins', 5000)], [6, 'Green Thumb', '\u23F0', 'Garden for 15 minutes in one visit', L.time(6, 900)], [7, 'Farm Walker', '\uD83D\uDC5F', 'Walk 1,500 studs', L.walk(7, 1500)]],
    'sample-vr': [[1, 'VR Rookie', '\uD83E\uDD7D', 'Step into the VR Playground', L.join(1)], [2, 'Playground Regular', '\u23F0', 'Play for 10 minutes in one visit', L.time(2, 600)], [3, 'Playground Explorer', '\uD83D\uDC5F', 'Walk 800 studs', L.walk(3, 800)]]
  };
  function addExtraBadges(gid, d) {
    var ex = EXTRA[gid]; if (!ex || !d || !d.root || d.__bvExtra) return d;
    d.meta = d.meta || {}; var have = (d.meta.badges || []).map(function (b) { return b.id; });
    var add = ex.filter(function (b) { return have.indexOf(b[0]) < 0; }); if (!add.length) return d;
    d.meta.badges = (d.meta.badges || []).concat(add.map(function (b) { return { id: b[0], name: b[1], icon: b[2], desc: b[3] }; }));
    var mx = 0; (function w(n) { if (typeof n.id === 'number' && n.id > mx) mx = n.id; (n.ch || []).forEach(w); })(d.root);
    var sss = (d.root.ch || []).find(function (c) { return c.c === 'ServerScriptService'; });
    if (sss) { sss.ch = sss.ch || []; sss.ch.push({ c: 'Script', id: mx + 1, p: { Name: 'MoreBadges', Source: '-- More badges added in Brickverse 1.21\n' + LUA_HEAD + add.map(function (b) { return b[4]; }).join('') } }); }
    d.__bvExtra = 1; return d;
  }
  window.__bvExtraBadges = EXTRA;
  (function hookGameData() {
    var app = window.__bvApp;
    if (!app || !app.gameData) { setTimeout(hookGameData, 300); return; }
    if (app.__bvHooked) return; app.__bvHooked = 1;
    var orig = app.gameData.bind(app);
    app.gameData = async function (g) { var d = await orig(g); return g && g.sample ? addExtraBadges(g.id, d) : d; };
    if (app.gameBadges) {
      var ob = app.gameBadges.bind(app);
      app.gameBadges = async function (g) {
        var list = await ob(g); if (!g || !g.sample || !EXTRA[g.id]) return list;
        list = (list || []).slice(); var have = list.map(function (b) { return b.id; });
        EXTRA[g.id].forEach(function (b) { if (have.indexOf(b[0]) < 0) list.push({ id: b[0], name: b[1], icon: b[2], desc: b[3] }); });
        return list;
      };
    }
  })();


  /* ------------------------------------------------------------------ */
  /* 9. Replays, recording and Clips (short gameplay videos)             */
  /* ------------------------------------------------------------------ */
  var REC_W = 854, REC_H = 480, BITRATE = 900000, SEG = 15000, MAX_UP = 60, CHUNK = 900000;
  window.__bvReplayOn = function () { try { return localStorage.getItem('bv_replay') !== 'off'; } catch (e) { return true; } };
  function pickMime() {
    var opts = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
    if (!window.MediaRecorder) return null;
    for (var i = 0; i < opts.length; i++) if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(opts[i])) return opts[i];
    return '';
  }
  var V = { rt: null, cv: null, ctx: null, stream: null, rolls: [], rollTimer: 0, manual: null, hud: null, gameName: '' };
  function attachCapture(rt) {
    var three = rt.renderer && rt.renderer.three; if (!three || !three.domElement) return false;
    V.cv = document.createElement('canvas'); V.cv.width = REC_W; V.cv.height = REC_H; V.ctx = V.cv.getContext('2d');
    var src = three.domElement, origRender = three.render;
    if (!three.__bvWrapped) {
      three.__bvWrapped = origRender;
      three.render = function (scene, cam) {
        var r = origRender.apply(this, arguments);
        if (V.ctx && (V.rolls.length || V.manual) && cam === rt.renderer.camera) {
          try {
            var sw = src.width, sh = src.height, ar = REC_W / REC_H, cw = sw, ch = sw / ar; if (ch > sh) { ch = sh; cw = sh * ar; }
            V.ctx.drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, REC_W, REC_H);
            V.ctx.font = '600 15px system-ui, sans-serif'; V.ctx.fillStyle = 'rgba(0,0,0,.35)'; var tw = V.ctx.measureText('Brickverse \u00B7 ' + V.gameName).width;
            V.ctx.fillRect(REC_W - tw - 22, REC_H - 32, tw + 14, 24); V.ctx.fillStyle = '#fff'; V.ctx.fillText('Brickverse \u00B7 ' + V.gameName, REC_W - tw - 15, REC_H - 15);
          } catch (e) {}
        }
        return r;
      };
    }
    V.stream = V.cv.captureStream(30);
    ensureAudio();
    return true;
  }
  function ensureAudio() {
    try {
      var A = window.__bvAudio; if (!A || V.audioDest || !V.stream || !A.ctx.createMediaStreamDestination) return;
      var dest = A.ctx.createMediaStreamDestination(); A.master.connect(dest);
      dest.stream.getAudioTracks().forEach(function (t) { V.stream.addTrack(t); }); V.audioDest = { out: A.master, dest: dest };
    } catch (e) {}
  }
  function newRecorder() {
    ensureAudio();
    var mime = pickMime(); if (mime === null) return null;
    var mr; try { mr = new MediaRecorder(V.stream, mime ? { mimeType: mime, videoBitsPerSecond: BITRATE } : { videoBitsPerSecond: BITRATE }); } catch (e) { return null; }
    var r = { mr: mr, chunks: [], t0: Date.now(), mime: mr.mimeType || mime || 'video/webm' };
    mr.ondataavailable = function (e) { if (e.data && e.data.size) r.chunks.push(e.data); };
    mr.start(1000); return r;
  }
  function stopRec(r) {
    return new Promise(function (res) {
      if (!r || r.mr.state === 'inactive') return res(r && r.chunks.length ? new Blob(r.chunks, { type: r.mime }) : null);
      r.mr.onstop = function () { res(new Blob(r.chunks, { type: r.mime })); };
      try { r.mr.stop(); } catch (e) { res(null); }
    });
  }
  function rollTick() {
    if (!V.stream || !window.__bvReplayOn()) return;
    // keep two overlapping recorders: the oldest always holds the last 15-30 seconds
    var now = Date.now();
    V.rolls = V.rolls.filter(function (r) { if (now - r.t0 > SEG * 2 + 1500) { try { r.mr.stop(); } catch (e) {} return false; } return true; });
    if (!V.rolls.length || now - V.rolls[V.rolls.length - 1].t0 >= SEG) { var r = newRecorder(); if (r) V.rolls.push(r); }
  }
  function startSession(rt) {
    V.rt = rt; V.gameName = (rt.meta && rt.meta.name) || ((window.__bvApp.findGame && window.__bvApp.findGame(rt.gameId)) || {}).name || 'Brickverse';
    if (pickMime() === null || !attachCapture(rt)) return;
    V.hud = recHud(); rollTick(); V.rollTimer = setInterval(rollTick, 1000);
  }
  function endRecSession() {
    clearInterval(V.rollTimer); V.rolls.forEach(function (r) { try { r.mr.stop(); } catch (e) {} }); V.rolls = [];
    if (V.manual) { try { V.manual.mr.stop(); } catch (e) {} V.manual = null; }
    try { if (V.audioDest) V.audioDest.out.disconnect(V.audioDest.dest); } catch (e) {}
    if (V.stream) V.stream.getTracks().forEach(function (t) { t.stop(); });
    if (V.hud) V.hud.remove();
    V.rt = null; V.stream = null; V.cv = null; V.ctx = null; V.hud = null; V.audioDest = null;
  }
  function recHud() {
    var host = document.querySelector('.bv-play-root, .bv-player, .bv-vp') || document.body;
    var el = document.createElement('div'); el.className = 'bv-rec-hud';
    el.innerHTML = (window.__bvReplayOn() ? '<button data-rp title="Save the last 15-30 seconds">\u27F2 Save replay</button>' : '') + '<button data-rc title="Record a clip (up to 60 seconds)">\u23FA Record</button>';
    ['mousedown', 'pointerdown', 'keydown', 'click', 'touchstart'].forEach(function (t) { el.addEventListener(t, function (e) { e.stopPropagation(); }); });
    var rp = el.querySelector('[data-rp]'), rc = el.querySelector('[data-rc]');
    if (rp) rp.onclick = async function () {
      var oldest = V.rolls[0]; if (!oldest) { flash('Replay is warming up \u2014 try again in a few seconds'); return; }
      V.rolls.shift(); var dur = Math.round((Date.now() - oldest.t0) / 1000);
      var blob = await stopRec(oldest); if (blob && blob.size) clipDialog(blob, dur, 'replay'); else flash('Couldn\u2019t save that replay');
      rollTick();
    };
    rc.onclick = async function () {
      if (!V.manual) {
        V.manual = newRecorder(); if (!V.manual) { flash('Recording isn\u2019t supported in this browser'); return; }
        rc.classList.add('on'); var t0 = Date.now();
        V.manualTimer = setInterval(function () { var s = Math.round((Date.now() - t0) / 1000); rc.textContent = '\u23F9 Stop ' + s + 's'; if (s >= MAX_UP) rc.click(); }, 250);
      } else {
        clearInterval(V.manualTimer); var r = V.manual; V.manual = null; rc.classList.remove('on'); rc.textContent = '\u23FA Record';
        var dur2 = Math.round((Date.now() - r.t0) / 1000), blob2 = await stopRec(r); if (blob2 && blob2.size) clipDialog(blob2, dur2, 'record');
      }
    };
    host.appendChild(el); return el;
  }
  function flash(t) { var a = window.__bvApp; if (a && a.toast) a.toast(t); }
  window.__bvRec = V;
  function blobToB64(blob) { return new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { var s = String(fr.result), i = s.indexOf('base64,'); res(i >= 0 ? s.slice(i + 7) : s.split(',').pop()); }; fr.onerror = rej; fr.readAsDataURL(blob); }); }
  async function uploadClip(blob, dur, title, gid, gname) {
    var who = await X().Oy(); var app = window.__bvApp;
    var b64 = await blobToB64(blob), n = Math.ceil(b64.length / CHUNK);
    if (n > 8) throw new Error('That clip is too big to post. Try a shorter one.');
    var id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    var name = (app && app._profile && (app._profile.displayName || app._profile.name)) || (app && app.user && app.user.name) || 'Player';
    try { name = (await X().ur('users/' + who.uid + '/public/name').then(function (r) { return r.json(); })) || name; } catch (e) {}
    var card = { uid: who.uid, by: String(name).slice(0, 30), title: String(title || '').slice(0, 80), game: String(gid || '').slice(0, 64), gameName: String(gname || '').slice(0, 60), dur: Math.min(MAX_UP, dur | 0), n: n, mime: blob.type.split(';')[0], t: Date.now(), ready: false };
    var put = async function (p, b, m) { var r = await X().ur(p, { method: m || 'PUT', token: who.t, body: b }); if (r && r.ok === false) throw new Error('Upload failed (' + r.status + ')'); return r; };
    await put('clips/list/' + id, card);
    for (var i = 0; i < n; i++) await put('clips/data/' + id + '/' + i, b64.slice(i * CHUNK, (i + 1) * CHUNK));
    await put('clips/list/' + id + '/ready', true);
    return id;
  }
  function clipDialog(blob, dur, kind) {
    var url = URL.createObjectURL(blob), rt = V.rt || {}, gname = V.gameName, gid = rt.gameId || '';
    try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {}
    var bg = document.createElement('div'); bg.className = 'bv-dialog-bg bv-clip-bg';
    var canPost = dur <= MAX_UP && blob.size <= CHUNK * 8 * 0.74;
    bg.innerHTML = '<div class="bv-dialog bv-clipdlg"><h3>' + (kind === 'replay' ? '\u27F2 Your replay' : '\uD83C\uDFAC Your clip') + ' <small>' + dur + 's \u00B7 ' + (blob.size / 1048576).toFixed(1) + ' MB</small></h3>' +
      '<video src="' + url + '" controls autoplay loop playsinline></video>' +
      '<input class="bv-input" maxlength="80" placeholder="Give it a title (optional)" data-title>' +
      '<p class="bv-clip-msg">' + (canPost ? 'Post it to <b>Clips</b> so everyone can watch, or save it to your device.' : 'This one is too long to post (60 seconds max), but you can save it to your device.') + '</p>' +
      '<div class="btns"><button class="bv-btn" data-d="close">Close</button><button class="bv-btn" data-d="save">\u2B07 Save to device</button>' + (canPost ? '<button class="bv-btn primary" data-d="post">\uD83D\uDE80 Post to Clips</button>' : '') + '</div></div>';
    document.body.appendChild(bg); stop(bg);
    var msg = bg.querySelector('.bv-clip-msg');
    bg.addEventListener('click', async function (e) {
      var b = e.target.closest('[data-d]'); if (!b) return;
      if (b.dataset.d === 'close') { bg.remove(); URL.revokeObjectURL(url); }
      if (b.dataset.d === 'save') { var a = document.createElement('a'); a.href = url; a.download = 'brickverse-' + (gname || 'clip').replace(/[^\w-]+/g, '-').toLowerCase() + '-' + Date.now() + (blob.type.indexOf('mp4') >= 0 ? '.mp4' : '.webm'); document.body.appendChild(a); a.click(); a.remove(); }
      if (b.dataset.d === 'post') {
        b.disabled = true; msg.textContent = 'Posting\u2026';
        try { await uploadClip(blob, dur, bg.querySelector('[data-title]').value, gid, gname); msg.innerHTML = '\u2705 Posted! Find it in <b>\uD83C\uDFAC Clips</b> at the top of the site.'; b.remove(); }
        catch (err) { b.disabled = false; msg.textContent = /log ?in|sign/i.test(err.message) || !X().Oy ? 'Log in to post clips.' : (err.message || 'Posting failed'); }
      }
    });
  }
  // hook into the ghost loop's session detection
  var _tick = tick;
  tick = function () {
    _tick();
    var app = window.__bvApp, P = app && app.player, rt = P && P.rt;
    if (V.rt && (rt !== V.rt || !V.rt.running)) endRecSession();
    if (!V.rt && rt && rt.running && !rt.studio && rt.gameId && !(rt.vr && rt.vr.active) && rt.renderer && rt.renderer.three) startSession(rt);
  };

  /* Clips feed: swipe through short gameplay videos */
  async function fetchClips() {
    var r = await X().ur('clips/list', { extra: '&orderBy=%22t%22&limitToLast=60' }); var j = await r.json() || {};
    return Object.keys(j).map(function (k) { return Object.assign({ id: k }, j[k]); }).filter(function (c) { return c.ready; }).sort(function (a, b) { return b.t - a.t; });
  }
  async function clipBlobUrl(c) {
    var parts = []; for (var i = 0; i < c.n; i++) { var r = await X().ur('clips/data/' + c.id + '/' + i); parts.push(await r.json() || ''); }
    var bin = atob(parts.join('')), u8 = new Uint8Array(bin.length); for (var k = 0; k < bin.length; k++) u8[k] = bin.charCodeAt(k);
    return URL.createObjectURL(new Blob([u8], { type: c.mime || 'video/webm' }));
  }
  window.__bvClips = async function (filterGame) {
    if (document.querySelector('.bv-clips')) return;
    var app = window.__bvApp, me = null; try { me = await X().Oy(); } catch (e) {}
    var ov = document.createElement('div'); ov.className = 'bv-clips';
    ov.innerHTML = '<div class="bv-clips-top"><b>\uD83C\uDFAC Clips</b>' + (filterGame ? '<span>from ' + esc(filterGame.name) + '</span>' : '<span>Cool moments from Brickverse players</span>') + '<button data-x title="Close">\u2715</button></div><div class="bv-clips-feed"><div class="bv-clips-empty">Loading clips\u2026</div></div>';
    document.body.appendChild(ov); stop(ov);
    var feed = ov.querySelector('.bv-clips-feed');
    ov.querySelector('[data-x]').onclick = function () { ov.querySelectorAll('video').forEach(function (v) { v.pause(); if (v.src) URL.revokeObjectURL(v.src); }); ov.remove(); document.removeEventListener('keydown', key, true); };
    var key = function (e) { if (e.key === 'Escape') ov.querySelector('[data-x]').click(); if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); feed.scrollBy({ top: (e.key === 'ArrowDown' ? 1 : -1) * feed.clientHeight, behavior: 'smooth' }); } };
    document.addEventListener('keydown', key, true);
    var clips; try { clips = await fetchClips(); } catch (e) { clips = []; }
    if (filterGame) clips = clips.filter(function (c) { return c.game === filterGame.id; });
    if (!clips.length) { feed.innerHTML = '<div class="bv-clips-empty">No clips yet' + (filterGame ? ' for this game' : '') + '.<br><small>Play a game, press <b>\u27F2 Save replay</b> or <b>\u23FA Record</b>, then post it here!</small></div>'; return; }
    feed.innerHTML = clips.map(function (c) {
      var mine = me && me.uid === c.uid, admin = app && app.isAdmin;
      return '<section class="bv-clip" data-id="' + esc(c.id) + '"><div class="bv-clip-stage"><video playsinline loop muted preload="none"></video><div class="bv-clip-load">\u23F3</div><button class="bv-clip-sound" data-snd>\uD83D\uDD07 Tap for sound</button></div>' +
        '<div class="bv-clip-info"><b>@' + esc(c.by || 'player') + '</b>' + (c.title ? '<p>' + esc(c.title) + '</p>' : '') + (c.gameName ? '<span>\uD83C\uDFAE ' + esc(c.gameName) + '</span>' : '') + '</div>' +
        '<div class="bv-clip-side"><button data-like><span>\u2764\uFE0F</span><small>0</small></button>' + (c.game && app.findGame && app.findGame(c.game) ? '<button data-play><span>\u25B6\uFE0F</span><small>Play</small></button>' : '') +
        '<button data-dl><span>\u2B07\uFE0F</span><small>Save</small></button>' + (mine || admin ? '<button data-del><span>\uD83D\uDDD1\uFE0F</span><small>Delete</small></button>' : '<button data-rep><span>\uD83D\uDEA9</span><small>Report</small></button>') + '</div></section>';
    }).join('');
    var byId = {}; clips.forEach(function (c) { byId[c.id] = c; });
    async function likes(sec) {
      try { var r = await X().ur('clips/likes/' + sec.dataset.id, { extra: '&shallow=true' }); var j = await r.json() || {}; var n = Object.keys(j).length; var b = sec.querySelector('[data-like]'); b.querySelector('small').textContent = n; if (me && j[me.uid]) b.classList.add('on'); } catch (e) {}
    }
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(async function (en) {
        var sec = en.target, v = sec.querySelector('video');
        if (en.isIntersecting && en.intersectionRatio > 0.6) {
          if (!v.src && !sec.dataset.loading) {
            sec.dataset.loading = 1; likes(sec);
            try { v.src = await clipBlobUrl(byId[sec.dataset.id]); sec.querySelector('.bv-clip-load').remove(); } catch (e) { sec.querySelector('.bv-clip-load').textContent = 'Couldn\u2019t load this clip'; }
          }
          v.play && v.play().catch(function () {});
        } else if (v.pause) v.pause();
      });
    }, { root: feed, threshold: [0, 0.6, 1] });
    feed.querySelectorAll('.bv-clip').forEach(function (s) { io.observe(s); });
    feed.addEventListener('click', async function (e) {
      var sec = e.target.closest('.bv-clip'); if (!sec) return; var c = byId[sec.dataset.id], v = sec.querySelector('video');
      if (e.target.closest('[data-snd]') || e.target === v) { v.muted = !v.muted; sec.querySelector('[data-snd]').textContent = v.muted ? '\uD83D\uDD07 Tap for sound' : '\uD83D\uDD0A'; return; }
      if (e.target.closest('[data-like]')) {
        if (!me) { flash('Log in to like clips'); return; }
        var b = e.target.closest('[data-like]'), on = !b.classList.contains('on'), sm = b.querySelector('small');
        b.classList.toggle('on', on); sm.textContent = Math.max(0, (+sm.textContent || 0) + (on ? 1 : -1));
        try { await X().ur('clips/likes/' + c.id + '/' + me.uid, { method: on ? 'PUT' : 'DELETE', token: me.t, body: on ? true : undefined }); } catch (err) {}
        return;
      }
      if (e.target.closest('[data-play]')) { ov.querySelector('[data-x]').click(); app.details ? app.details(c.game) : app.play(app.findGame(c.game)); return; }
      if (e.target.closest('[data-dl]')) { if (!v.src) return; var a = document.createElement('a'); a.href = v.src; a.download = 'brickverse-clip-' + c.id + (String(c.mime).indexOf('mp4') >= 0 ? '.mp4' : '.webm'); document.body.appendChild(a); a.click(); a.remove(); return; }
      if (e.target.closest('[data-rep]')) {
        if (!me) { flash('Log in to report clips'); return; }
        try { await X().ur('clips/reports/' + c.id + '/' + me.uid, { method: 'PUT', token: me.t, body: { t: Date.now() } }); flash('Thanks \u2014 we\u2019ll take a look.'); } catch (err) {}
        return;
      }
      if (e.target.closest('[data-del]')) {
        if (!confirm('Delete this clip for everyone?')) return;
        try { await X().ur('clips/data/' + c.id, { method: 'DELETE', token: me.t }); await X().ur('clips/list/' + c.id, { method: 'DELETE', token: me.t }); sec.remove(); flash('Clip deleted'); } catch (err) { flash('Couldn\u2019t delete it'); }
      }
    });
  };
  // "Clips" button in the top bar
  function navButton() {
    var nav = document.querySelector('.bv-nav'); if (!nav || nav.querySelector('.bv-clips-nav')) return;
    var b = document.createElement('a'); b.className = 'bv-clips-nav'; b.href = 'javascript:void 0'; b.innerHTML = '\uD83C\uDFAC <span>Clips</span>';
    b.onclick = function (e) { e.preventDefault(); window.__bvClips(); };
    var links = nav.querySelectorAll('a[href^="#"]:not(.bv-brand)'), last = links[links.length - 1];
    if (last && last.parentNode) last.parentNode.insertBefore(b, last.nextSibling); else nav.appendChild(b);
  }
  // Settings: turn instant replay on or off
  function settingsRow() {
    if (!/^#settings/.test(location.hash)) return;
    var card = document.querySelector('.bv-set-card'); if (!card || card.querySelector('[data-k="bvreplay"]')) return;
    var row = document.createElement('div'); row.className = 'bv-set-row';
    row.innerHTML = '<span>Instant replay<small>Keeps the last 15\u201330 seconds of every game so you can save cool moments. Only the game screen is recorded \u2014 never your camera or microphone.</small></span><input type="checkbox" data-k="bvreplay"' + (window.__bvReplayOn() ? ' checked' : '') + '>';
    row.querySelector('input').onchange = function () { try { localStorage.setItem('bv_replay', this.checked ? 'on' : 'off'); } catch (e) {} flash(this.checked ? 'Instant replay is on' : 'Instant replay is off'); };
    card.appendChild(row);
  }
  // "Watch clips" on game pages
  var _rd = window.__bvRateDetails;
  window.__bvRateDetails = function (dlg, g, app) {
    _rd(dlg, g, app);
    try {
      var ic = iconOf(g), h = dlg.querySelector('h2, h3');
      if (ic && h && !dlg.querySelector('.bv-gicon-big')) { var im = document.createElement('img'); im.className = 'bv-gicon-big'; im.src = ic; im.alt = ''; h.prepend(im); }
      if (g.remote || g.sample) {
        var w = document.createElement('button'); w.className = 'bv-btn bv-watch-clips'; w.textContent = '\uD83C\uDFAC Watch clips';
        w.onclick = function (e) { e.stopPropagation(); window.__bvClips(g); };
        var box = dlg.querySelector('.bv-remix-sec') || dlg.querySelector('.bv-rate-sec');
        if (box) box.parentNode.insertBefore(w, box); else (dlg.querySelector('.bv-dialog') || dlg).appendChild(w);
      }
    } catch (e) {}
  };
  function myGameIcons() {
    var cards = document.querySelectorAll('.bv-mg[data-id]:not([data-ic])'); if (!cards.length || !X().bi) return;
    var list = []; try { list = X().bi.list() || []; } catch (e) {}
    cards.forEach(function (c) {
      c.dataset.ic = 1; var g = list.find(function (x) { return x.id === c.dataset.id; }), ic = g && cleanIcon(g.icon), box = c.querySelector('.img');
      if (ic && box) { box.style.position = 'relative'; box.insertAdjacentHTML('beforeend', '<img class="bv-gicon" src="' + ic + '" alt="">'); }
    });
  }
  new MutationObserver(function () { navButton(); settingsRow(); myGameIcons(); }).observe(document.documentElement, { childList: true, subtree: true });


  /* ------------------------------------------------------------------ */
  /* 10. Controller support (PS5 DualSense, Xbox and other gamepads)     */
  /* ------------------------------------------------------------------ */
  var PAD = { prev: [], lastUse: 0, kind: null, idx: -1, focus: null, rep: { dir: null, t: 0 }, toolSlot: 0, health: null, hint: null, shownHelp: false };
  var BTN = { A: 0, B: 1, X: 2, Y: 3, L1: 4, R1: 5, L2: 6, R2: 7, SELECT: 8, START: 9, L3: 10, R3: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15, HOME: 16 };
  function padCfg() { try { return Object.assign({ invertY: false, sens: 1, hints: true }, JSON.parse(localStorage.getItem('bv_pad') || '{}')); } catch (e) { return { invertY: false, sens: 1, hints: true }; } }
  function setPadCfg(k, v) { var c = padCfg(); c[k] = v; try { localStorage.setItem('bv_pad', JSON.stringify(c)); } catch (e) {} }
  function isPS(id) { return /054c|dualsense|dualshock|wireless controller|playstation|ps[345]/i.test(id || ''); }
  function glyphs() {
    return PAD.kind === 'ps'
      ? { A: '\u2715', B: '\u25CB', X: '\u25A1', Y: '\u25B3', L1: 'L1', R1: 'R1', L2: 'L2', R2: 'R2', SELECT: 'Create', START: 'Options', L3: 'L3', R3: 'R3' }
      : { A: 'A', B: 'B', X: 'X', Y: 'Y', L1: 'LB', R1: 'RB', L2: 'LT', R2: 'RT', SELECT: 'View', START: 'Menu', L3: 'LS', R3: 'RS' };
  }
  function key(type, k, code) { window.dispatchEvent(new KeyboardEvent(type, { key: k, code: code, bubbles: true, cancelable: true })); }
  function tapKey(k, code) { key('keydown', k, code); setTimeout(function () { key('keyup', k, code); }, 60); }
  function dz(v) { var d = 0.16; return Math.abs(v) < d ? 0 : (v - Math.sign(v) * d) / (1 - d); }
  function curRt() { var a = window.__bvApp, P = a && a.player, rt = P && P.rt; return rt && rt.running && !rt.studio ? rt : null; }
  function topLayer() {
    var layers = document.querySelectorAll('.bv-clips, .bv-dialog-bg, .bv-buy, .bv-menu-card, .bv-core-menu, .bv-ingame-menu');
    for (var i = layers.length - 1; i >= 0; i--) { var r = layers[i].getBoundingClientRect(); if (r.width > 0 && r.height > 0 && getComputedStyle(layers[i]).visibility !== 'hidden') return layers[i]; }
    return null;
  }
  var FOCUSABLE = 'button:not([disabled]), a[href], input:not([type=hidden]):not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"]), .bv-card, .bv-tpl, .bv-mg, [data-act], [data-a], [data-d], label.bv-btn';
  function focusables(root) {
    return Array.prototype.filter.call(root.querySelectorAll(FOCUSABLE), function (el) {
      if (el.closest('[hidden]')) return false; var r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return false;
      var st = getComputedStyle(el); if (st.visibility === 'hidden' || st.display === 'none' || st.pointerEvents === 'none') return false;
      if (el.matches('input[type=file]')) return false;
      // skip nested duplicates (a button inside a focusable card is still reachable)
      return true;
    });
  }
  function setFocus(el) {
    if (PAD.focus === el) return;
    if (PAD.focus) PAD.focus.classList.remove('bv-pad-focus');
    PAD.focus = el; if (!el) return;
    el.classList.add('bv-pad-focus');
    try { el.focus({ preventScroll: true }); } catch (e) {}
    el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }
  function moveFocus(dir) {
    var root = topLayer() || document.querySelector('.bv-app') || document.body;
    if (root.classList.contains('bv-clips')) { tapKey(dir === 'up' ? 'ArrowUp' : dir === 'down' ? 'ArrowDown' : '', dir === 'up' ? 'ArrowUp' : 'ArrowDown'); if (dir === 'up' || dir === 'down') return; }
    var list = focusables(root); if (!list.length) return;
    var cur = PAD.focus && document.contains(PAD.focus) && root.contains(PAD.focus) ? PAD.focus : null;
    if (!cur) { setFocus(list.find(function (e) { var r = e.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight; }) || list[0]); return; }
    var a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    var v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir], best = null, bs = 1e9;
    list.forEach(function (el) {
      if (el === cur || cur.contains(el) || el.contains(cur)) return;
      var b = el.getBoundingClientRect(), bx = b.left + b.width / 2, by = b.top + b.height / 2, dx = bx - ax, dy = by - ay;
      var along = dx * v[0] + dy * v[1]; if (along <= 4) return;
      var across = Math.abs(dx * v[1] + dy * v[0]), sc = along + across * 2.2;
      if (sc < bs) { bs = sc; best = el; }
    });
    if (best) setFocus(best); else if (dir === 'up' || dir === 'down') { (root.scrollHeight > root.clientHeight ? root : document.scrollingElement).scrollBy({ top: dir === 'down' ? 320 : -320, behavior: 'smooth' }); }
  }
  function uiPress(btn) {
    var root = topLayer();
    if (btn === 'A') {
      var f = PAD.focus && document.contains(PAD.focus) ? PAD.focus : null; if (!f) { moveFocus('down'); return; }
      if (f.matches('input[type=text], input:not([type]), textarea, input[type=number]')) { f.focus(); return; }
      if (f.matches('select')) { f.selectedIndex = (f.selectedIndex + 1) % f.options.length; f.dispatchEvent(new Event('change', { bubbles: true })); f.dispatchEvent(new Event('input', { bubbles: true })); return; }
      if (f.matches('input[type=checkbox]')) { f.click(); return; }
      if (f.matches('input[type=range]')) { return; }
      f.click(); return;
    }
    if (btn === 'B') {
      if (root) {
        var c = root.querySelector('[data-x], [data-d="cancel"], [data-d="close"], [data-d="no"], .close, .bv-close');
        if (c) c.click(); else if (root.classList.contains('bv-dialog-bg')) root.remove(); else tapKey('Escape', 'Escape');
      } else if (location.hash && location.hash !== '#discover') history.back();
      setFocus(null); return;
    }
    if (btn === 'L1' || btn === 'R1') {
      var nav = Array.prototype.slice.call(document.querySelectorAll('.bv-nav a[href^="#"]:not(.bv-brand)')); if (!nav.length) return;
      var i = nav.findIndex(function (a) { return location.hash.indexOf(a.getAttribute('href')) === 0; });
      var n = nav[(Math.max(0, i) + (btn === 'R1' ? 1 : -1) + nav.length) % nav.length]; location.hash = n.getAttribute('href'); setFocus(null);
    }
    if (btn === 'START') { var rt = curRt(); if (rt) tapKey('Escape', 'Escape'); }
    if (btn === 'X' && PAD.focus && PAD.focus.matches('input[type=range]')) {}
  }
  function adjustRange(dir) {
    var f = PAD.focus; if (!f || !f.matches('input[type=range]')) return false; if (dir !== 'left' && dir !== 'right') return false;
    var st = +f.step || 1; f.value = +f.value + (dir === 'right' ? st : -st); f.dispatchEvent(new Event('input', { bubbles: true })); f.dispatchEvent(new Event('change', { bubbles: true })); return true;
  }
  function gameHint(rt) {
    if (!padCfg().hints) return;
    var g = glyphs(), host = document.querySelector('.bv-play-root, .bv-player, .bv-vp') || document.body;
    if (PAD.hint) PAD.hint.remove();
    var el = document.createElement('div'); el.className = 'bv-pad-hint';
    el.innerHTML = '\uD83C\uDFAE <b>' + g.A + '</b> Jump \u00B7 <b>' + g.R2 + '</b> Use \u00B7 <b>' + g.X + '</b> Interact \u00B7 <b>' + g.L1 + '/' + g.R1 + '</b> Tools \u00B7 <b>' + g.L2 + '</b> Shift \u00B7 <b>' + g.Y + '</b> Save replay \u00B7 <b>' + g.SELECT + '</b> Record \u00B7 <b>' + g.START + '</b> Menu';
    host.appendChild(el); PAD.hint = el; setTimeout(function () { el.classList.add('fade'); }, 7000); setTimeout(function () { el.remove(); }, 8000);
  }
  function tools(rt) {
    try {
      var bp = rt.player.findFirstChild('Backpack'), ch = rt.player.props.Character, n = bp ? bp.children.filter(function (c) { return c.className === 'Tool'; }).length : 0;
      var eq = ch && ch.children.some(function (c) { return c.className === 'Tool'; });
      return n + (eq ? 1 : 0);
    } catch (e) { return 0; }
  }
  function rumble(gp, strong, weak, ms) {
    try {
      if (gp.vibrationActuator && gp.vibrationActuator.playEffect) gp.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak });
      else if (gp.hapticActuators && gp.hapticActuators[0]) gp.hapticActuators[0].pulse(strong, ms);
    } catch (e) {}
  }
  window.__bvRumble = function (s, w, ms) { var gps = navigator.getGamepads ? navigator.getGamepads() : []; var gp = gps[PAD.idx]; if (gp) rumble(gp, s, w, ms); };
  var lastT = performance.now(), gameRt = null, shim = null;
  function padLoop(now) {
    requestAnimationFrame(padLoop);
    var dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    var gps = navigator.getGamepads ? navigator.getGamepads() : []; var gp = null;
    for (var i = 0; i < gps.length; i++) if (gps[i] && gps[i].connected && (gps[i].mapping === 'standard' || gps[i].buttons.length >= 12)) { gp = gps[i]; if (i === PAD.idx) break; }
    if (!gp) { if (shim && gameRt && gameRt.touch === shim) { shim.move.x = shim.move.y = 0; shim.jump = false; } return; }
    var b = gp.buttons.map(function (x) { return typeof x === 'object' ? (x.pressed || x.value > 0.5) : x > 0.5; }), ax = gp.axes;
    var pressed = function (n) { return b[n] && !PAD.prev[n]; }, released = function (n) { return !b[n] && PAD.prev[n]; };
    var any = b.some(Boolean) || ax.some(function (v) { return Math.abs(v) > 0.3; });
    if (gp.index !== PAD.idx || !PAD.kind) {
      PAD.idx = gp.index; PAD.kind = isPS(gp.id) ? 'ps' : 'xbox';
      if (any) flash('\uD83C\uDFAE Controller connected' + (PAD.kind === 'ps' ? ' (PlayStation)' : '') + ' \u2014 press ' + glyphs().START + ' in a game for the menu');
    }
    if (any) { PAD.lastUse = now; document.documentElement.classList.add('bv-pad-on'); }
    var rt = curRt();
    var inGame = rt && !(rt.core && rt.core.menuOpen) && !topLayer() && !(rt.vr && rt.vr.active);
    // ---------- in a game ----------
    if (rt !== gameRt) {
      if (gameRt && shim && gameRt.touch === shim) gameRt.touch = null;
      gameRt = rt; shim = null; PAD.health = null; PAD.toolSlot = 0;
      if (rt && now - PAD.lastUse < 60000) gameHint(rt);
    }
    if (rt && !rt.touch) { shim = { move: { x: 0, y: 0 }, jump: false, dispose: function () {}, __bvPad: true }; rt.touch = shim; }
    if (inGame) {
      setFocus(null);
      var lx = dz(ax[0] || 0), ly = dz(ax[1] || 0);
      if (b[BTN.UP] || b[BTN.DOWN] || b[BTN.LEFT] || b[BTN.RIGHT]) { if (rt.game.workspace.props.Dimension === '2D') { lx = (b[BTN.RIGHT] ? 1 : 0) - (b[BTN.LEFT] ? 1 : 0); } }
      var t = rt.touch;
      if (t) {
        if (t === shim || lx || ly) { t.move = t.move || {}; t.move.x = lx; t.move.y = ly; }
        if (t === shim || b[BTN.A] || PAD.prev[BTN.A]) t.jump = !!b[BTN.A];
      }
      var cfg = padCfg(), rx = dz(ax[2] || 0), ry = dz(ax[3] || 0), sp = 520 * cfg.sens * dt;
      if ((rx || ry) && rt.camera && rt.camera.rotate) rt.camera.rotate(rx * Math.abs(rx) * sp * 1.15, (cfg.invertY ? -1 : 1) * ry * Math.abs(ry) * sp * 0.8);
      if (rt.camera && rt.camera.zoom && rt.game.workspace.props.Dimension !== '2D') { if (b[BTN.UP]) rt.camera.zoom(-900 * dt); if (b[BTN.DOWN]) rt.camera.zoom(900 * dt); }
      if (pressed(BTN.R3) && rt.camera) rt.camera.targetDist = rt.camera.targetDist < 2 ? 14 : rt.camera.minZoom;
      // use tool / click
      if (pressed(BTN.R2)) {
        rt.mouse.x = rt.renderer.width / 2; rt.mouse.y = rt.renderer.height / 2;
        rt.game.eventQueue.push({ raw: true, name: 'mouse', values: ['Button1Down'] }); rt.core.toolActivate(true); rt.pushInput && rt.pushInput('Began', 'ButtonR2', 'Gamepad1', false);
        try { rt.clickWorld(); } catch (e) {}
      }
      if (released(BTN.R2)) { rt.game.eventQueue.push({ raw: true, name: 'mouse', values: ['Button1Up'] }); rt.core.toolActivate(false); rt.pushInput && rt.pushInput('Ended', 'ButtonR2', 'Gamepad1', false); }
      if (pressed(BTN.X)) key('keydown', 'e', 'KeyE'); if (released(BTN.X)) key('keyup', 'e', 'KeyE');
      if (pressed(BTN.L2)) key('keydown', 'Shift', 'ShiftLeft'); if (released(BTN.L2)) key('keyup', 'Shift', 'ShiftLeft');
      if (pressed(BTN.B)) key('keydown', 'q', 'KeyQ'); if (released(BTN.B)) key('keyup', 'q', 'KeyQ');
      if (pressed(BTN.L3)) key('keydown', 'f', 'KeyF'); if (released(BTN.L3)) key('keyup', 'f', 'KeyF');
      if (pressed(BTN.L1) || pressed(BTN.R1)) {
        var n = tools(rt);
        if (n) { PAD.toolSlot = ((PAD.toolSlot + (pressed(BTN.R1) ? 1 : -1)) % (n + 1) + n + 1) % (n + 1); var slot = PAD.toolSlot || (PAD.toolSlot = pressed(BTN.R1) ? 1 : n); tapKey(String(slot), 'Digit' + slot); }
      }
      if (rt.game.workspace.props.Dimension !== '2D') { if (pressed(BTN.LEFT)) tapKey('1', 'Digit1'); if (pressed(BTN.RIGHT)) tapKey('2', 'Digit2'); }
      if (pressed(BTN.Y)) { var rp = document.querySelector('.bv-rec-hud [data-rp]'); if (rp) rp.click(); }
      if (pressed(BTN.SELECT)) { var rc = document.querySelector('.bv-rec-hud [data-rc]'); if (rc) rc.click(); }
      if (pressed(BTN.START)) tapKey('Escape', 'Escape');
      // rumble when you get hurt
      try {
        var hum = rt.player.props.Character && rt.player.props.Character.findFirstChildOfClass('Humanoid'), h = hum ? hum.props.Health : null;
        if (h != null && PAD.health != null && h < PAD.health - 0.5) { var hit = Math.min(1, (PAD.health - h) / 40); rumble(gp, 0.35 + hit * 0.6, 0.5, h <= 0 ? 600 : 160 + hit * 200); }
        PAD.health = h;
      } catch (e) {}
    } else {
      if (rt && rt.touch === shim && shim) { shim.move.x = shim.move.y = 0; shim.jump = false; }
      // ---------- menus and pages ----------
      if (document.activeElement && document.activeElement.matches && document.activeElement.matches('input[type=text], input:not([type]), textarea') && !pressed(BTN.B) && !pressed(BTN.UP) && !pressed(BTN.DOWN)) { PAD.prev = b; return; }
      var dir = null, lx2 = ax[0] || 0, ly2 = ax[1] || 0;
      if (b[BTN.UP] || ly2 < -0.6) dir = 'up'; else if (b[BTN.DOWN] || ly2 > 0.6) dir = 'down'; else if (b[BTN.LEFT] || lx2 < -0.6) dir = 'left'; else if (b[BTN.RIGHT] || lx2 > 0.6) dir = 'right';
      if (dir) {
        if (dir !== PAD.rep.dir) { PAD.rep = { dir: dir, t: now + 380 }; if (!adjustRange(dir)) moveFocus(dir); }
        else if (now > PAD.rep.t) { PAD.rep.t = now + 110; if (!adjustRange(dir)) moveFocus(dir); }
      } else PAD.rep.dir = null;
      var ry2 = dz(ax[3] || 0); if (ry2) { var sc = topLayer() || document.scrollingElement; (sc.querySelector && sc.querySelector('.bv-clips-feed') || sc).scrollBy(0, ry2 * 900 * dt); }
      ['A', 'B', 'L1', 'R1', 'START', 'X'].forEach(function (k) { if (pressed(BTN[k])) uiPress(k); });
      if (pressed(BTN.Y) && PAD.focus && PAD.focus.matches('.bv-card')) { var more = PAD.focus.querySelector('[data-a="more"], .more'); if (more) more.click(); }
    }
    PAD.prev = b;
  }
  requestAnimationFrame(padLoop);
  window.addEventListener('gamepadconnected', function (e) {
    PAD.idx = e.gamepad.index; PAD.kind = isPS(e.gamepad.id) ? 'ps' : 'xbox';
    flash('\uD83C\uDFAE ' + (PAD.kind === 'ps' ? 'PlayStation controller' : 'Controller') + ' connected!');
    var rt = curRt(); if (rt) gameHint(rt);
  });
  window.addEventListener('gamepaddisconnected', function () { flash('\uD83C\uDFAE Controller disconnected'); PAD.kind = null; document.documentElement.classList.remove('bv-pad-on'); setFocus(null); });
  ['mousemove', 'mousedown', 'touchstart'].forEach(function (t) { window.addEventListener(t, function (e) { if (e.isTrusted && performance.now() - PAD.lastUse > 400) { document.documentElement.classList.remove('bv-pad-on'); if (PAD.focus) setFocus(null); } }, { passive: true, capture: true }); });
  // Settings: controller options
  function padSettings() {
    if (!/^#settings/.test(location.hash)) return;
    var card = document.querySelector('.bv-set-card'); if (!card || card.querySelector('[data-k="bvpad"]')) return;
    var c = padCfg(), row = document.createElement('div'); row.className = 'bv-set-row bv-pad-set'; row.dataset.k = 'bvpad';
    row.innerHTML = '<span>\uD83C\uDFAE Controller<small>Works with PS5 DualSense, PS4, Xbox and most USB or Bluetooth gamepads. Connect it, then press any button.</small></span>' +
      '<div class="bv-pad-opts"><label><input type="checkbox" data-p="invertY"' + (c.invertY ? ' checked' : '') + '> Invert camera up/down</label>' +
      '<label><input type="checkbox" data-p="hints"' + (c.hints ? ' checked' : '') + '> Show button hints in games</label>' +
      '<label>Camera speed <input type="range" min="0.4" max="2" step="0.1" value="' + c.sens + '" data-p="sens"></label>' +
      '<button class="bv-btn small" data-pad-help>Show controls</button></div>';
    row.addEventListener('change', function (e) { var k = e.target.dataset.p; if (!k) return; setPadCfg(k, e.target.type === 'checkbox' ? e.target.checked : +e.target.value); });
    row.addEventListener('input', function (e) { if (e.target.dataset.p === 'sens') setPadCfg('sens', +e.target.value); });
    row.querySelector('[data-pad-help]').onclick = function () { padHelp(); };
    card.appendChild(row);
  }
  function padHelp() {
    var g = glyphs(), rows = [[g.A, 'Jump / select'], [g.B, 'Back (in menus) \u00B7 Q (in games)'], [g.X, 'Interact (E)'], [g.Y, 'Save replay'], ['Left stick', 'Move / move the highlight'], ['Right stick', 'Turn the camera / scroll'], ['D-pad \u2191\u2193', 'Zoom in and out'], [g.R2, 'Use tool / click'], [g.L2, 'Shift lock / sprint (Shift)'], [g.L1 + ' / ' + g.R1, 'Switch tools \u00B7 switch tabs in menus'], [g.R3, 'First person on/off'], [g.L3, 'F key'], [g.SELECT, 'Record a clip'], [g.START, 'Game menu']];
    var bg = document.createElement('div'); bg.className = 'bv-dialog-bg';
    bg.innerHTML = '<div class="bv-dialog bv-pad-help"><h3>\uD83C\uDFAE Controller controls</h3><div class="grid">' + rows.map(function (r) { return '<b>' + r[0] + '</b><span>' + r[1] + '</span>'; }).join('') + '</div><div class="btns"><button class="bv-btn primary" data-d="close">Got it</button></div></div>';
    bg.addEventListener('click', function (e) { if (e.target === bg || e.target.closest('[data-d]')) bg.remove(); });
    document.body.appendChild(bg); stop(bg);
  }
  window.__bvPadHelp = padHelp; window.__bvPad = PAD;
  new MutationObserver(function () { padSettings(); }).observe(document.documentElement, { childList: true, subtree: true });

})();

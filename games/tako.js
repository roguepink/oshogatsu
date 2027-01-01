/* =====================================================================
   ミニゲーム「初夢だこ」(ノブさん 2026-12-31「年末年始用のゲーム。簡単にできて 点数を競える。3D で」)
   初日の出の空を、たこで飛ぶ。指を すべらせると たこが動く。
   富士 +30 / 鷹 +20 / なすび +10。3つ そろうたびに「一富士二鷹三茄子」+50。
   2027-01-02(ノブさん「幼稚園生でも できるレベルに。当たっちゃいけない物と 取った方がいい物を 区別できるように。もう少し 大きく」):
     動かすのは 左右だけ。3つの道に 1つずつ、大きく・ゆっくり 来る。
     取る物 = 金色の まるい台 / よける物 = 赤い トゲトゲ + ❌。取る物の道に かみなりは 来ない。30秒。かみなりは −10。
   出てくる並びは みんなで 同じ(seed)。
   3D の道具は games/_3d.js、スタート画面・点数・おしまい画面は js/game-kit.js。
   ===================================================================== */
(function () {
  'use strict';
  var SEC = 30, SPD = 9.5, KZ = -5.2, KY = -0.72, FAR = 27, PT = { f: 30, t: 20, n: 10, k: -10 }, BONUS = 50;
  var st = null, S = null, o = null;
  /* 並び: 1段ごとに 取る物が 1つ(なすび → 鷹 → 富士 の順)。なれてきたら べつの道に かみなりが 1つ。x は -1・0・1 の 3つの道 */
  function plan(seed) {
    var r = window.IZGAME._rngOf('tako:' + seed), L = [], t = 3, x = 0, n = 0, K = ['n', 't', 'f'];
    while (t < SEC - 0.6) {
      if (n === 1) x = -1; else if (n === 2) x = 1; else if (n > 2) { var w = r(); if (w < 0.72) { x = x === 0 ? (r() < 0.5 ? -1 : 1) : (r() < 0.6 ? 0 : -x); } }
      L.push({ t: t, x: x, k: K[n % 3] });
      if (n === 4 || n === 6 || n > 7 && r() < 0.62) { var e = [-1, 0, 1].filter(function (q) { return q !== x; }); L.push({ t: t + 0.12, x: e[r() < 0.5 ? 0 : 1], k: 'k' }); }
      n++; t += Math.max(1.22, 1.55 - n * 0.02);
    }
    return L;
  }
  function build(k) {
    var G = window.IZG3, T = G.T, PI = Math.PI; S = G.stage(k, 54); o = { sx: 1, sy: 1 };
    var sc = S.scene, R = window.IZGAME._rngOf('sora'), i, a, m = new T.Matrix4();
    sc.fog = new T.Fog('#f2a98c', 26, 95); S.light('#fff2e6', '#9a7ab0', 1.7, '#ffd9a0', 1.9, [2, 5, 3]);
    /* 遠くの 大きな富士山 */
    var fg = new T.ConeGeometry(34, 24, 40, 14, true), P = fg.attributes.position; for (i = 0; i < P.count; i++) { var y = (P.getY(i) + 12) / 24, q = Math.pow(1 - y, 1.55) + 0.075, an = Math.atan2(P.getZ(i), P.getX(i)), b0 = 1 + Math.sin(an * 11) * 0.03 * (1 - y); P.setX(i, Math.cos(an) * 34 * q * b0); P.setZ(i, Math.sin(an) * 34 * q * b0); }
    fg.computeVertexNormals(); var fc = new Float32Array(P.count * 3), c = new T.Color(); for (i = 0; i < P.count; i++) { var yy = (P.getY(i) + 12) / 24, zig = 0.6 + Math.sin(Math.atan2(P.getZ(i), P.getX(i)) * 11) * 0.09; c.set(yy > zig ? '#fff4ee' : '#5a6cae').lerp(new T.Color('#e79a98'), yy > zig ? 0.1 : Math.max(0, 0.55 - yy)); fc[i * 3] = c.r; fc[i * 3 + 1] = c.g; fc[i * 3 + 2] = c.b; } fg.setAttribute('color', new T.BufferAttribute(fc, 3));
    var fuji = new T.Mesh(fg, new T.MeshLambertMaterial({ vertexColors: true, fog: false })); fuji.position.set(-3, 1.2, -88); sc.add(fuji);
    var gt = G.glowTex(), glow = function (col, s, op) { var g = new T.Sprite(new T.SpriteMaterial({ map: gt, color: col, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, fog: false })); g.scale.setScalar(s); sc.add(g); return g; };
    o.sun = new T.Mesh(new T.CircleGeometry(4.6, 40), new T.MeshBasicMaterial({ color: '#fff0c0', fog: false })); o.sun.renderOrder = -50; sc.add(o.sun); o.sg = glow('#ffb45a', 44, 0.85); o.sg.renderOrder = -51;
    /* 雲の海 */
    var cg = G.bag(); [[0, 0, 0, 1], [1.1, -0.1, 0.2, 0.75], [-1.1, -0.1, 0.1, 0.8], [0.4, 0.25, -0.3, 0.75], [-0.4, 0.2, 0.4, 0.7]].forEach(function (q) { cg(new T.SphereGeometry(q[3], 10, 7), '#ffffff', [q[0], q[1], q[2]], null, [1.2, 0.55, 1], '#d79ab4'); });
    o.cN = 80; o.cloud = new T.InstancedMesh(cg.geo(), new T.MeshLambertMaterial({ vertexColors: true }), o.cN); o.cloud.frustumCulled = false; sc.add(o.cloud); o.cl = []; for (i = 0; i < o.cN; i++) o.cl.push([(R() - 0.5) * 62, -6.4 - R() * 1.8, -R() * 90, 1.6 + R() * 2.4]);
    /* たこ */
    o.kite = new T.Group(); o.kite.scale.setScalar(0.72); sc.add(o.kite);
    var face = G.tex(256, 320, function (g, w, h) {
      g.fillStyle = '#fff8e8'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8281e'; g.fillRect(0, 0, w, 46); g.fillRect(0, h - 46, w, 46); g.fillStyle = '#1f3a8a'; g.fillRect(0, 46, w, 10); g.fillRect(0, h - 56, w, 10);
      g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(w / 2, h / 2, 92, 0, 6.3); g.fill(); g.fillStyle = '#d8281e'; g.beginPath(); g.arc(w / 2, h / 2, 82, 0, 6.3); g.fill(); g.fillStyle = '#fff8e8'; g.font = '900 124px "Hiragino Mincho ProN","Yu Mincho",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('福', w / 2, h / 2 + 6);
      g.strokeStyle = '#2a1712'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); });
    var kg = new T.PlaneGeometry(1.0, 1.25, 8, 1), kp = kg.attributes.position; for (i = 0; i < kp.count; i++) kp.setZ(i, -Math.pow(kp.getX(i) * 2, 2) * 0.13); kg.computeVertexNormals(); o.kite.add(new T.Mesh(kg, new T.MeshLambertMaterial({ map: face, side: T.DoubleSide, emissive: '#5a4038' })));
    o.tails = [-0.36, 0.36].map(function (x) { var g = new T.PlaneGeometry(0.13, 1.9, 1, 14), t = new T.Mesh(g, new T.MeshLambertMaterial({ map: G.tex(16, 128, function (g) { for (var i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#e23a2a'; g.fillRect(0, i * 16, 16, 16); } }), side: T.DoubleSide, emissive: '#4a3030' })); t.position.set(x, -0.62, 0); t.userData.b = Float32Array.from(g.attributes.position.array); o.kite.add(t); return t; });
    var lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(new Float32Array(16 * 3), 3)); o.line = new T.Line(lg, new T.LineBasicMaterial({ color: '#fff6e0', transparent: true, opacity: 0.8 })); o.line.frustumCulled = false; sc.add(o.line);
    /* 集める物(同じ形を 使い回す) */
    var g = G.bag(); g(G.lathe([[0, -0.5], [0.2, -0.46], [0.31, -0.3], [0.32, -0.12], [0.24, 0.1], [0.17, 0.28], [0.13, 0.36], [0, 0.4]], 18), '#a45cf0', null, [0, 0, -0.35], 1.0, '#6c2fc0'); g(new T.ConeGeometry(0.2, 0.16, 6), '#3f9a4a', [0.13, 0.34, 0], [0, 0, -0.35]); g(new T.CylinderGeometry(0.035, 0.045, 0.2, 6), '#2f7a3a', [0.19, 0.48, 0], [0, 0, -0.5]); g(new T.SphereGeometry(0.06, 8, 6), '#e6d4ff', [-0.1, 0.0, 0.26], null, [0.7, 1.7, 0.5]);
    var gn = g.geo(); g = G.bag(); g(new T.SphereGeometry(0.2, 12, 9), '#8a5226', null, null, [0.85, 0.9, 1.5]); g(new T.SphereGeometry(0.15, 12, 9), '#fff2dc', [0, 0.14, 0.27]); g(new T.ConeGeometry(0.06, 0.17, 8), '#ffb21e', [0, 0.1, 0.44], [1.8, 0, 0]); [-1, 1].forEach(function (d) { g(new T.SphereGeometry(0.028, 6, 5), '#1a120c', [d * 0.07, 0.18, 0.39]); g(new T.BoxGeometry(0.62, 0.05, 0.32), '#a8682e', [d * 0.42, 0.13, 0], [0, d * 0.12, d * 0.3]); g(new T.BoxGeometry(0.36, 0.04, 0.22), '#fff2dc', [d * 0.82, 0.26, -0.05], [0, d * 0.4, d * 0.14]); }); g(new T.BoxGeometry(0.3, 0.04, 0.26), '#fff2dc', [0, 0, -0.36]);
    var gth = g.geo(); g = G.bag(); g(new T.CylinderGeometry(0.14, 0.52, 0.62, 18), '#4f8af0', [0, -0.05, 0], null, null, '#2f62d0'); g(new T.CylinderGeometry(0.13, 0.3, 0.28, 18), '#ffffff', [0, 0.14, 0]); for (i = 0; i < 9; i++) { a = i / 9 * PI * 2; g(new T.ConeGeometry(0.07, 0.17, 5), '#ffffff', [Math.cos(a) * 0.29, -0.06, Math.sin(a) * 0.29], [PI, 0, 0]); }
    var gf = g.geo(); g = G.bag(); [[0, 0, 0, 0.36], [0.34, -0.04, 0, 0.27], [-0.34, -0.04, 0, 0.28], [0.14, 0.2, 0, 0.26], [-0.16, 0.18, 0.05, 0.24]].forEach(function (q) { g(new T.SphereGeometry(q[3], 11, 8), '#5a5470', [q[0], q[1] + 0.1, q[2]], null, 1, '#241f38'); }); [[0, -0.27, 0.35], [-0.05, -0.47, -0.45], [0, -0.66, 0.35]].forEach(function (q) { g(new T.BoxGeometry(0.09, 0.26, 0.06), '#ffe22e', [q[0], q[1], 0.12], [0, 0, q[2]]); }); [-1, 1].forEach(function (d) { g(new T.SphereGeometry(0.055, 7, 5), '#ffffff', [d * 0.13, 0.1, 0.34]); g(new T.SphereGeometry(0.028, 6, 5), '#000000', [d * 0.12, 0.09, 0.39]); g(new T.BoxGeometry(0.15, 0.035, 0.03), '#120e1e', [d * 0.13, 0.18, 0.36], [0, 0, d * 0.45]); });
    var gk = g.geo(); g = null;
    /* 台: 取る物は 金色の まる。よける物は 赤い トゲトゲ(形でも 色でも 見分けられる) */
    var mats = new T.MeshPhongMaterial({ vertexColors: true, shininess: 30, specular: '#444444', emissive: '#3a2e2a', fog: false });
    var dai = function (bad) { return G.tex(256, 256, function (g) {
      g.clearRect(0, 0, 256, 256); var i, q; g.translate(128, 128);
      if (bad) { [['#ffffff', 126, 92], ['#1c0a12', 118, 86], ['#ff2a1c', 106, 78]].forEach(function (c) { g.fillStyle = c[0]; g.beginPath(); for (i = 0; i < 28; i++) { q = i % 2 ? c[2] : c[1]; g[i ? 'lineTo' : 'moveTo'](Math.cos(i * 0.2244) * q, Math.sin(i * 0.2244) * q); } g.closePath(); g.fill(); }); }
      else { q = g.createRadialGradient(0, 0, 20, 0, 0, 120); q.addColorStop(0, '#fffef2'); q.addColorStop(0.62, '#fff0a8'); q.addColorStop(1, '#ffd23a'); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, 0, 124, 0, 6.3); g.fill(); g.fillStyle = '#f0a000'; g.beginPath(); g.arc(0, 0, 116, 0, 6.3); g.fill(); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 103, 0, 6.3); g.fill(); }
    }); };
    var batu = G.tex(96, 96, function (g) { g.clearRect(0, 0, 96, 96); g.lineCap = 'round'; [['#ffffff', 32], ['#e0140c', 19]].forEach(function (c) { g.strokeStyle = c[0]; g.lineWidth = c[1]; g.beginPath(); g.moveTo(22, 22); g.lineTo(74, 74); g.moveTo(74, 22); g.lineTo(22, 74); g.stroke(); }); });
    var sm = function (map, top) { return new T.SpriteMaterial({ map: map, transparent: true, depthWrite: false, depthTest: !top, fog: false }); }, mG = sm(dai(0)), mK = sm(dai(1)), mB = sm(batu);
    var mk = function (geo, bad, n) { var A = []; for (var i = 0; i < n; i++) { var q = new T.Group(), b = new T.Mesh(geo, mats), d = new T.Sprite(bad ? mK : mG); b.scale.setScalar(bad ? 0.82 : 0.92); d.scale.setScalar(bad ? 1.72 : 1.5); d.position.z = -0.55; q.add(b); q.add(d); if (bad) { var x = new T.Sprite(mB); x.scale.setScalar(0.56); x.position.set(0.44, 0.44, 0.7); q.add(x); } q.visible = false; sc.add(q); A.push(q); } return A; };
    gth.scale(1.25, 1.25, 1.25); gth.translate(0, -0.05, 0);
    o.pool = { n: mk(gn, 0, 4), t: mk(gth, 0, 4), f: mk(gf, 0, 4), k: mk(gk, 1, 6) };
    /* きらきら */
    var n = 70; o.pp = []; for (i = 0; i < n; i++) o.pp.push({ t: 9, v: [0, 0, 0] }); var pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3).fill(999), 3)); o.pt = new T.Points(pg, new T.PointsMaterial({ map: gt, size: 0.34, color: '#ffe48a', transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); o.pt.frustumCulled = false; sc.add(o.pt); o.pi = 0;
    S.onResize = function () { var h = Math.tan(S.camera.fov * PI / 360) * -KZ; o.hw = h * S.aspect; o.hh = h; o.sx = Math.min(1.15, o.hw - 0.42); o.sz = Math.min(1, o.sx * 0.72 / 0.6); o.sy = 0; }; S.onResize();
  }
  function reset(seed) { st = { L: plan(seed).map(function (x) { return { t: x.t, x: x.x, k: x.k, done: false, m: null }; }), x: 0, y: KY, tx: 0, ty: KY, vx: 0, vy: 0, n: 0, tk: 0, f: 0, set: 0, k: 0, ow: 9, m: 0 }; ['n', 't', 'f', 'k'].forEach(function (q) { o.pool[q].forEach(function (m) { m.visible = false; }); }); o.pp.forEach(function (p) { p.t = 9; }); }
  function burst(x, y, n, sp) { for (var i = 0; i < n; i++) { var p = o.pp[o.pi], a = o.pt.geometry.attributes.position.array, th = Math.random() * 6.3, v = sp * (0.4 + Math.random()); a[o.pi * 3] = x; a[o.pi * 3 + 1] = y; a[o.pi * 3 + 2] = KZ + 0.2; p.t = 0; p.v = [Math.cos(th) * v, Math.sin(th) * v, 1.5]; o.pi = (o.pi + 1) % o.pp.length; } }
  function mark(k) { var d = st.set; k.combo((st.f > d ? '🗻' : '・') + (st.tk > d ? '🦅' : '・') + (st.n > d ? '🍆' : '・') + (d ? ' ×' + d : '')); }
  function take(k, it, wx, wy) {
    var p = S.proj({ x: wx, y: wy, z: KZ }, k), fx = p[0] / k.W, fy = Math.max(0.1, p[1] / k.H - 0.09); if (it.k !== 'k') k.add(PT[it.k]); else if (k.score >= 10) k.add(-10);
    if (it.k === 'k') { st.k++; st.ow = 0; st.rn = 0; k.oto('biri'); k.koe('biri'); k.buzz([40, 30, 60]); k.stop(0.06); k.spark(fx, fy, 14, { colors: ['#fff36a', '#ffffff', '#b9a0ff'], speed: 330 }); k.flash('255,235,90', 1); k.shake(1.3); k.fx(fx, fy, 'ビリビリ!', '#ff6a4a', 1); return; }
    st.rn = (st.rn || 0) + 1; k.oto('pick', st.rn - 1, it.k === 'f'); k.buzz(it.k === 'f' ? 26 : 13); st.pop = 1; var C2 = it.k === 'f' ? ['#ffffff', '#8fc4ff', '#ffd23f'] : it.k === 't' ? ['#ffe27a', '#ffb45a', '#ffffff'] : ['#c79bff', '#ffffff', '#ffe27a']; k.spark(fx, fy + 0.06, it.k === 'f' ? 20 : 11, { colors: C2, speed: it.k === 'f' ? 320 : 230, size: it.k === 'f' ? 9 : 7 }); k.ripple(fx, fy + 0.06, '255,244,190', it.k === 'f' ? 2 : 1.35); if (it.k === 'f') k.stop(0.045); if (st.rn % 20 === 10) k.koe('sugoi'); if (st.rn % 10 === 0) k.fx(0.5, 0.72, st.rn + 'れんぞく!', '#bfe6ff', 1);
    st[it.k === 't' ? 'tk' : it.k]++; burst(wx, wy, it.k === 'f' ? 16 : 8, it.k === 'f' ? 3 : 2); k.fx(fx, fy, '+' + PT[it.k], it.k === 'f' ? '#ff9a7a' : it.k === 't' ? '#ffe05a' : '#ffffff', 1);
    if (Math.min(st.n, st.tk, st.f) > st.set) { st.set++; k.add(BONUS); k.stop(0.07); k.buzz([25, 25, 50]); if (window.OTO) window.OTO.duck(0.5, 0.4); k.oto('gold'); k.koe('sorotta'); k.spark(0.5, 0.76, 26, { speed: 380, size: 9, life: 0.9 }); k.fx(0.5, 0.79, '3つ そろった!', '#ffe05a', 1); k.fx(0.5, 0.855, '+50', '#ffffff', 1); k.flash('255,200,110', 1); burst(wx, wy, 26, 4.2); }
    mark(k);
  }
  window.IZGAME.register({
    id: 'tako', title: '🪁 初夢だこ', sec: SEC,
    maxScore: function (seed) { var c = { n: 0, t: 0, f: 0 }, s = 0; plan(seed).forEach(function (x) { if (x.k !== 'k') { c[x.k]++; s += PT[x.k]; } }); return s + Math.min(c.n, c.t, c.f) * BONUS; },
    intro: function () {
      return '<style>#izg .izt .izd-koe{top:auto;bottom:8px}.izt{background:linear-gradient(#5b4a9a,#ff9a7a)!important}.izt .w{position:absolute;left:50%;top:0;width:280px;height:100%;margin-left:-140px}.izt .m{position:absolute;font-size:34px;line-height:52px;top:12px;width:60px;height:60px;border-radius:50%;text-align:center;background:#fff0a8;border:4px solid #f0a000}.izt .m.b{background:#ff3a2a;border-color:#1c0a12;border-style:dashed}.izt .m u{display:block;text-decoration:none;font-size:22px;margin-top:3px}.izt .k{position:absolute;left:104px;top:112px;width:72px;height:70px;border-radius:8px;background:#fff6e2;border:solid #d8392b;border-width:10px 5px;color:#d8392b;font-size:38px;line-height:50px;text-align:center;box-shadow:0 4px 0 rgba(0,0,0,.2);animation:iztk 3.4s infinite ease-in-out}@keyframes iztk{0%,8%,100%{transform:none}30%,38%{transform:translate(-104px,-6px) rotate(-8deg)}62%,72%{transform:translate(28px,-6px) rotate(6deg)}}.izt .izd-y{left:50%;top:168px;margin-left:-22px;animation:izty 3.4s infinite ease-in-out}@keyframes izty{0%,8%,100%{transform:none}30%,38%{transform:translateX(-104px)}62%,72%{transform:translateX(28px)}}</style>' +
        '<div class="izd izt"><div class="w"><span class="m" style="left:0">🗻<u>⭕</u></span><span class="m" style="left:66px">🦅<u>⭕</u></span><span class="m" style="left:132px">🍆<u>⭕</u></span><span class="m b" style="left:212px">⛈️<u>❌</u></span><span class="k">福</span></div><span class="izd-y">👆</span></div><p class="izd-t">うごかして とろう!</p><p class="izd-s">🗻🦅🍆 3つ そろうと おまけ!</p>';
    },
    hoshi: function (k) { return k.score >= st.max * 0.62 ? 3 : k.score >= st.max * 0.3 ? 2 : 1; },
    init: function (k) { build(k); reset('0'); pose(0, 0.9); },
    resize: function (k) { if (S) S.resize(k); },
    start: function (k, seed) { reset(seed); st.max = this.maxScore(seed); mark(k); if (window.__izgDebug) window.__izgDebug.tako = st; },
    update: function (k, dt) {
      if (k.t > SEC - 10.2 && !st.ato) { st.ato = 1; k.koe('ato10'); }
      var ox = st.x, oy = st.y, e = 1 - Math.exp(-dt * 11); st.x += (st.tx - st.x) * e; st.y += (st.ty - st.y) * e;
      if (dt > 0) { st.vx += ((st.x - ox) / dt - st.vx) * 0.25; st.vy += ((st.y - oy) / dt - st.vy) * 0.25; } st.ow += dt;
      for (var i = 0; i < st.L.length; i++) { var it = st.L[i]; if (it.done || it.t > k.t) continue; it.done = true; var wx = it.x * o.sx, wy = KY, r = o.sx * (it.k === 'k' ? 0.42 : 0.78); if (Math.abs(wx - st.x) < r) { it.hit = true; take(k, it, wx, wy); } }
      pose(dt, k.t);
    },
    draw: function (k, g, W, H) {
      g.clearRect(-20, -20, W + 40, H + 40); if (!S) return; var s = k._shake * 0.06; S.camera.position.set(st.x * 0.06 + Math.sin(k.t * 80) * s, 0.25 + Math.cos(k.t * 67) * s, 0); S.camera.lookAt(st.x * 0.03, 0.25, -20); S.render();
      if (k.phase === 'play') miwake(k, g, W);
      if (k.phase === 'play' && k.t < 4.2) { var hx = W / 2 + Math.sin(k.t * 3.6) * W * 0.26, hy = H * 0.88; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(W * 0.2, hy - 26); g.lineTo(W * 0.8, hy - 26); g.stroke(); k.emoji(g, '👆', hx, hy + 10, 62); /* 字でなく 指の動きで 見せる */ }
    },
    noRipple: true,
    idle: function (k, dt) { st.iy = (st.iy || 0) + dt; var e = 1 - Math.exp(-dt * 8); st.x += (st.tx - st.x) * e; st.y += (st.ty - st.y) * e; pose(dt, 0); },
    pointer: function (k, p, type) { if (k.phase !== 'play' || (type !== 'down' && type !== 'move')) return; st.tx = Math.max(-o.sx - 0.1, Math.min(o.sx + 0.1, (p.x * 2 - 1) * o.hw)); },   // 左右だけ。指は 画面の どこでもいい
    key: function (k, key) { var d = key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : 0; if (d) st.tx = Math.max(-o.sx, Math.min(o.sx, (Math.round(st.tx / o.sx) + d) * o.sx)); },
    stop: function () { if (S) S.stop(); S = o = null; },
    result: function (k) { return (st.set >= 6 ? '🏆 さいこうの はつゆめ!' : st.set >= 3 ? 'いいとしに なるよ!' : 'たのしい ゆめ だったね!') + '<br>🗻 ' + st.f + '　🦅 ' + st.tk + '　🍆 ' + st.n; }
  });
  /* 上に いつも 出ている 見分け方(字なし): 金の丸 = とる / 赤 = よける */
  function miwake(k, g, W) {
    var u = Math.min(1, W / 390), y = 34 * u, x = W / 2 - 92 * u; g.fillStyle = 'rgba(255,250,240,.93)'; g.beginPath(); g.moveTo(x - 22 * u, y - 24 * u); g.arc(W / 2 + 84 * u, y, 24 * u, -1.5708, 1.5708); g.arc(x - 12 * u, y, 24 * u, 1.5708, 4.7124); g.closePath(); g.fill();
    g.strokeStyle = '#e8432a'; g.lineWidth = 6 * u; g.beginPath(); g.arc(x - 8 * u, y, 12 * u, 0, 6.3); g.stroke(); k.emoji(g, '🗻', x + 24 * u, y, 27 * u); k.emoji(g, '🦅', x + 54 * u, y, 27 * u); k.emoji(g, '🍆', x + 83 * u, y, 27 * u);
    g.fillStyle = '#e0c8a8'; g.fillRect(x + 101 * u, y - 15 * u, 2, 30 * u); g.strokeStyle = '#1f2f6a'; g.lineWidth = 6 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + 115 * u, y - 10 * u); g.lineTo(x + 135 * u, y + 10 * u); g.moveTo(x + 135 * u, y - 10 * u); g.lineTo(x + 115 * u, y + 10 * u); g.stroke(); k.emoji(g, '⛈️', x + 163 * u, y, 29 * u);
  }
  var D0 = ['#1c2464', '#8a5a9e', '#f08a6a'], D1 = ['#3f86dc', '#ffc98a', '#ffe9c0'], M = null;
  function pose(dt, t) {
    var T = S.T, i, p = Math.min(1, t / SEC); M = M || new T.Matrix4(); S.sky(D0, D1, p); S.scene.fog.color.set('#c97a8c').lerp(new T.Color('#ffdcb0'), p); S.hemi.intensity = 1.35 + p * 0.7;
    var sy = 2.2 + p * 15; o.sun.position.set(15, sy, -100); o.sg.position.set(15, sy, -99); o.sg.scale.setScalar(38 + p * 16);
    for (i = 0; i < o.cN; i++) { var c = o.cl[i]; c[2] += SPD * dt; if (c[2] > 4) c[2] -= 92; M.makeScale(c[3], c[3] * 0.8, c[3]); M.setPosition(c[0], c[1], c[2]); o.cloud.setMatrixAt(i, M); } o.cloud.instanceMatrix.needsUpdate = true;
    var K = o.kite, jol = Math.max(0, 1 - st.ow * 1.4); st.pop = Math.max(0, (st.pop || 0) - dt * 5); K.scale.setScalar(0.72 * (1 + Math.sin(st.pop * 3.14) * 0.18)); K.position.set(st.x + Math.sin(t * 60) * 0.07 * jol, st.y + Math.sin(t * 2.3) * 0.04, KZ); K.rotation.set(-0.28 - st.vy * 0.05, st.vx * 0.05, -st.vx * 0.09 + Math.sin(t * 1.9) * 0.04 + jol * Math.sin(t * 40) * 0.3);
    o.tails.forEach(function (q, n) { var a = q.geometry.attributes.position, b = q.userData.b; for (var j = 0; j < a.count; j++) { var d = 0.95 - b[j * 3 + 1]; a.setXYZ(j, b[j * 3] - st.vx * d * d * 0.09 + Math.sin(t * 7 - d * 4 + n) * 0.09 * d, -d + Math.max(-0.5, Math.min(0.5, -st.vy * d * 0.05)), Math.cos(t * 6 - d * 3 + n) * 0.12 * d); } a.needsUpdate = true; });
    var L = o.line.geometry.attributes.position; for (i = 0; i < 16; i++) { var u = i / 15; L.setXYZ(i, K.position.x * (1 - u) + 0.1 * u, K.position.y * (1 - u) - o.hh * 1.25 * u - Math.sin(u * 3.14) * 0.35, KZ - 0.02 + u * 2.2); } L.needsUpdate = true;
    var used = { n: 0, t: 0, f: 0, k: 0 };
    for (i = 0; i < st.L.length; i++) {   // 遠くでも 大きく見えるように、遠いほど 大きく・左右に 広げて 置く。上から だんだん 下りてくる
      var it = st.L[i], far = (it.t - t) * SPD, bad = it.k === 'k'; if (far > FAR || far < (bad ? -2.2 : -3) || it.hit) continue;
      var m = o.pool[it.k][used[it.k]]; if (!m) continue; used[it.k]++; m.visible = true;
      var d = Math.max(0, far), gx = it.x * o.sx * (1 + d * 0.15), near = !bad && far < 3.4 ? Math.min(1, (3.4 - far) / 3.4) : 0, sc = o.sz * (0.62 + d * 0.09) * Math.min(1, (FAR - far) / 3 + 0.05);
      if (near && Math.abs(gx - st.x) < o.sx * 0.8) gx += (st.x - gx) * near * near * 0.85;   // 近くの物は すっと 吸いよせられる
      m.position.set(gx, KY + d * 0.2 + d * d * 0.007 + (bad ? Math.sin(t * 9 + i) * 0.03 : 0), KZ - far); m.scale.setScalar(sc * (bad ? 1 + Math.sin(t * 11 + i) * 0.05 : 1));
      var b = m.children[0]; if (bad) b.rotation.z = Math.sin(t * 5 + i) * 0.12; else { b.rotation.y = it.k === 't' ? Math.sin(t * 2 + i) * 0.3 : it.k === 'n' ? Math.sin(t * 2.4 + i) * 0.5 : t * 1.4 + i; b.rotation.z = it.k === 't' ? Math.sin(t * 9 + i) * 0.14 : 0; b.rotation.x = it.k === 't' ? 0.75 : 0.12; }
    }
    ['n', 't', 'f', 'k'].forEach(function (q) { for (var j = used[q]; j < o.pool[q].length; j++) o.pool[q][j].visible = false; });
    var A = o.pt.geometry.attributes.position; o.pp.forEach(function (q, j) { if (q.t > 0.8) { A.setX(j, 999); return; } q.t += dt; A.setXYZ(j, A.getX(j) + q.v[0] * dt, A.getY(j) + q.v[1] * dt, A.getZ(j) + q.v[2] * dt); }); A.needsUpdate = true;
  }
})();

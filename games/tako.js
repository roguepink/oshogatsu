/* =====================================================================
   ミニゲーム「初夢だこ」(ノブさん 2026-12-31「年末年始用のゲーム。簡単にできて 点数を競える。3D で」)
   初日の出の空を、たこで飛ぶ。指を すべらせると たこが動く。
   富士 +30 / 鷹 +20 / なすび +10。3つ そろうたびに「一富士二鷹三茄子」+50。
   2027-01-02: 左右だけの 形を 作ったが、ノブさん「簡単すぎる。前の 3D の方がいい。3D で 前に 飛んで行く形で、以前より 見やすく」→ 作り直し。
     ・上下左右に 動ける。空の 奥から まっすぐ 飛んでくる 物へ、たこで 向かっていく。大きな 鳥居を くぐる。
     ・見やすさ: 取る物 = 金色の まるい台 / よける物 = 赤い トゲトゲ + ❌。つぎに 取る物が 来る所に 金の輪が 出て、ちぢんで 知らせる。
     ・3つずつ なめらかな 道に ならぶ(なすび → 鷹 → 富士)。かみなりは 道の 外だけ。40秒。かみなりは −20(0より 下には ならない)。
   出てくる並びは みんなで 同じ(seed)。
   3D の道具は games/_3d.js、スタート画面・点数・おしまい画面は js/game-kit.js。
   ===================================================================== */
(function () {
  'use strict';
  var SEC = 40, SPD = 12.5, KZ = -5.2, FAR = 62, PT = { f: 30, t: 20, n: 10, k: -20 }, BONUS = 50, TORII = [7.4, 18.4, 29.4];
  var st = null, S = null, o = null;
  /* 並び: 3つで 1組(なすび → 鷹 → 富士)。1組ごとに 行き先が かわり、なめらかに つながる。かみなりは 道から 離れた所だけ。x・y は -1〜1 */
  var TEN = []; [-1, 0, 1].forEach(function (x) { [-1, 0, 1].forEach(function (y) { TEN.push([x, y * 0.95]); }); });
  function plan(seed) {
    var r = window.IZGAME._rngOf('tako:' + seed), L = [], t = 2.3, x = 0, y = 0, n = 0, K = ['n', 't', 'f'], i, u, e, tx, ty;
    while (t < SEC - 2) {
      var p = t / SEC, gap = 0.84 - p * 0.24, P = [];
      if (n === 0) { tx = 0; ty = 0; } else if (n === 1) { tx = -0.9; ty = 0; } else if (n === 2) { tx = 0.9; ty = 0.3; } else do { tx = r() * 2 - 1; ty = r() * 2 - 1; } while (Math.hypot(tx - x, ty - y) < 0.85 || Math.hypot(tx - x, ty - y) > 1.7);
      for (i = 0; i < 3; i++) { u = (i + 1) / 3; e = u * u * (3 - 2 * u); P.push([x + (tx - x) * e, y + (ty - y) * e, t + i * gap]); L.push({ t: P[i][2], x: P[i][0], y: P[i][1], k: K[i] }); }
      for (i = 0; n > 1 && i < (p > 0.62 ? 2 : 1); i++) { var c = TEN.filter(function (q) { return P.concat([[x, y]]).every(function (w) { return Math.hypot(q[0] - w[0], (q[1] - w[1]) * 1.15) > 0.98; }); }); if (c.length) { e = c[Math.floor(r() * c.length)]; L.push({ t: P[i ? 0 : 1 + Math.floor(r() * 2)][2] + gap * 0.5, x: e[0], y: e[1], k: 'k' }); } }
      x = tx; y = ty; n++; t += gap * 3 + 0.34 - p * 0.14;
    }
    return L.sort(function (a, b) { return a.t - b.t; });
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
    var cg = G.bag(); [[0, 0, 0, 1], [1.1, -0.1, 0.2, 0.78], [-1.1, -0.1, 0.1, 0.8], [0.3, 0.25, -0.2, 0.78]].forEach(function (q) { cg(new T.SphereGeometry(q[3], 9, 6), '#ffffff', [q[0], q[1], q[2]], null, [1.2, 0.55, 1], '#d79ab4'); });
    o.cN = 54; o.cloud = new T.InstancedMesh(cg.geo(), new T.MeshLambertMaterial({ vertexColors: true }), o.cN); o.cloud.frustumCulled = false; sc.add(o.cloud); o.cl = []; for (i = 0; i < o.cN; i++) o.cl.push(i < 42 ? [(R() - 0.5) * 58, -6.4 - R() * 1.8, -R() * 90, 1.9 + R() * 2.6] : [(i % 2 ? 1 : -1) * (5.4 + R() * 6), -3 + R() * 7, -R() * 90, 0.7 + R() * 0.9]);   /* さいごの 12こは 横を 通りすぎる 雲(前へ 進む 感じ) */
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
    /* 台: 取る物は 金色の まる。よける物は 赤い トゲトゲ(形でも 色でも 見分けられる)。どちらも 立体で、奥から 大きくなってくる */
    var mats = new T.MeshPhongMaterial({ vertexColors: true, shininess: 30, specular: '#444444', emissive: '#3a2e2a', fog: false }), pm = new T.MeshPhongMaterial({ vertexColors: true, shininess: 50, specular: '#665522', emissive: '#6e5a34', fog: false });
    g = G.bag(); g(new T.CylinderGeometry(0.64, 0.64, 0.05, 30), '#fffbe8', [0, 0, -0.08], [PI / 2, 0, 0]); g(new T.TorusGeometry(0.66, 0.085, 8, 32), '#ffbe1a'); var gp = g.geo();
    g = G.bag(); g(new T.CylinderGeometry(0.56, 0.56, 0.06, 24), '#ff4a3a', [0, 0, -0.08], [PI / 2, 0, 0]); for (i = 0; i < 12; i++) { a = i / 12 * PI * 2; g(new T.ConeGeometry(0.17, 0.36, 5), '#ff3424', [Math.cos(a) * 0.66, Math.sin(a) * 0.66, -0.05], [0, 0, a - PI / 2], null, '#d81a10'); } var gq = g.geo(); g = null;
    var mB = new T.SpriteMaterial({ map: G.tex(96, 96, function (g) { g.clearRect(0, 0, 96, 96); g.lineCap = 'round'; [['#ffffff', 32], ['#e0140c', 19]].forEach(function (c) { g.strokeStyle = c[0]; g.lineWidth = c[1]; g.beginPath(); g.moveTo(22, 22); g.lineTo(74, 74); g.moveTo(74, 22); g.lineTo(22, 74); g.stroke(); }); }), transparent: true, depthWrite: false, fog: false });
    var mk = function (geo, bad, n) { var A = []; for (var i = 0; i < n; i++) { var q = new T.Group(), b = new T.Mesh(geo, mats), d = new T.Mesh(bad ? gq : gp, pm); b.scale.setScalar(bad ? 0.86 : 0.98); b.position.z = 0.26; q.add(b); q.add(d); if (bad) { var x = new T.Sprite(mB); x.scale.setScalar(0.5); x.position.set(0.5, 0.5, 0.72); q.add(x); } q.visible = false; sc.add(q); A.push(q); } return A; };
    gth.scale(1.25, 1.25, 1.25); gth.translate(0, -0.05, 0);
    o.pool = { n: mk(gn, 0, 4), t: mk(gth, 0, 4), f: mk(gf, 0, 4), k: mk(gk, 1, 6) };
    o.mato = new T.Mesh(new T.RingGeometry(0.84, 0.91, 40), new T.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false })); o.mato.renderOrder = 5; sc.add(o.mato);   // つぎに 来る所の 輪
    /* 大きな 鳥居(くぐって 進む) */
    var tb = G.bag(), ak = '#e0352a', kd = '#8f1710'; [-1, 1].forEach(function (d) { tb(new T.CylinderGeometry(0.34, 0.42, 9.6, 12), ak, [d * 3.1, -0.6, 0], null, null, kd); tb(new T.CylinderGeometry(0.5, 0.55, 0.7, 12), '#2a1a22', [d * 3.1, -5.1, 0]); }); tb(new T.BoxGeometry(7.6, 0.5, 0.46), ak, [0, 2.9, 0]); tb(new T.BoxGeometry(0.5, 0.9, 0.3), '#2a1a22', [0, 3.5, 0.1]); tb(new T.BoxGeometry(0.36, 0.72, 0.1), '#ffd23f', [0, 3.5, 0.28]); tb(new T.BoxGeometry(8.6, 0.56, 0.6), ak, [0, 4.15, 0]); tb(new T.BoxGeometry(9.2, 0.26, 0.8), '#2a1a22', [0, 4.55, 0]);
    o.torii = tb.mesh(); o.torii.visible = false; sc.add(o.torii);
    /* 風の すじ(速さが 分かる) */
    o.kz = []; for (i = 0; i < 26; i++) { a = R() * 6.3; var w = 2 + R() * 4; o.kz.push([Math.cos(a) * w, Math.sin(a) * w, -R() * 50]); } var wg = new T.BufferGeometry(); wg.setAttribute('position', new T.BufferAttribute(new Float32Array(26 * 6), 3)); o.kaze = new T.LineSegments(wg, new T.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.34, fog: false })); o.kaze.frustumCulled = false; sc.add(o.kaze);
    /* きらきら */
    var n = 70; o.pp = []; for (i = 0; i < n; i++) o.pp.push({ t: 9, v: [0, 0, 0] }); var pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3).fill(999), 3)); o.pt = new T.Points(pg, new T.PointsMaterial({ map: gt, size: 0.34, color: '#ffe48a', transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); o.pt.frustumCulled = false; sc.add(o.pt); o.pi = 0;
    S.onResize = function () { var h = Math.tan(S.camera.fov * PI / 360) * -KZ; o.hw = h * S.aspect; o.hh = h; o.sx = Math.min(1.7, o.hw - 0.5); o.sy = Math.min(1.25, h * 0.47); }; S.onResize();
  }
  function reset(seed) { st = { L: plan(seed).map(function (x) { return { t: x.t, x: x.x, y: x.y, k: x.k, done: false, m: null }; }), x: 0, y: 0, tx: 0, ty: 0, tr: 0, vx: 0, vy: 0, n: 0, tk: 0, f: 0, set: 0, k: 0, ow: 9, m: 0 }; ['n', 't', 'f', 'k'].forEach(function (q) { o.pool[q].forEach(function (m) { m.visible = false; }); }); o.pp.forEach(function (p) { p.t = 9; }); }
  /* 指の 所(少し上)へ。カメラは 上から 見ているので、画面の場所 → たこの いる面 に 直す */
  function nerau() { var v = o.v || (o.v = new S.T.Vector3()), c = S.camera.position; v.set(st.p.x * 2 - 1, 1 - st.p.y * 2, 0.5).unproject(S.camera); var u = (KZ - c.z) / (v.z - c.z); st.tx = Math.max(-o.sx - 0.1, Math.min(o.sx + 0.1, c.x + (v.x - c.x) * u)); st.ty = Math.max(-o.sy - 0.1, Math.min(o.sy + 0.15, c.y + (v.y - c.y) * u + 0.72)); }
  function burst(x, y, n, sp) { for (var i = 0; i < n; i++) { var p = o.pp[o.pi], a = o.pt.geometry.attributes.position.array, th = Math.random() * 6.3, v = sp * (0.4 + Math.random()); a[o.pi * 3] = x; a[o.pi * 3 + 1] = y; a[o.pi * 3 + 2] = KZ + 0.2; p.t = 0; p.v = [Math.cos(th) * v, Math.sin(th) * v, 1.5]; o.pi = (o.pi + 1) % o.pp.length; } }
  function mark(k) { var d = st.set; k.combo((st.f > d ? '🗻' : '・') + (st.tk > d ? '🦅' : '・') + (st.n > d ? '🍆' : '・') + (d ? ' ×' + d : '')); }
  function take(k, it, wx, wy) {
    var p = S.proj({ x: wx, y: wy, z: KZ }, k), fx = p[0] / k.W, fy = Math.max(0.1, p[1] / k.H - 0.07); if (it.k !== 'k') k.add(PT[it.k]); else k.add(-Math.min(20, Math.max(0, k.score)));
    if (it.k === 'k') { st.k++; st.ow = 0; st.rn = 0; k.oto('biri'); k.koe('biri'); k.buzz([40, 30, 60]); k.stop(0.06); k.spark(fx, fy, 14, { colors: ['#fff36a', '#ffffff', '#b9a0ff'], speed: 330 }); k.flash('255,235,90', 1); k.shake(1.3); k.fx(fx, fy, 'ビリビリ!', '#ff6a4a', 1); return; }
    st.rn = (st.rn || 0) + 1; k.oto('pick', st.rn - 1, it.k === 'f'); k.buzz(it.k === 'f' ? 26 : 13); st.pop = 1; var C2 = it.k === 'f' ? ['#ffffff', '#8fc4ff', '#ffd23f'] : it.k === 't' ? ['#ffe27a', '#ffb45a', '#ffffff'] : ['#c79bff', '#ffffff', '#ffe27a']; k.spark(fx, fy + 0.06, it.k === 'f' ? 20 : 11, { colors: C2, speed: it.k === 'f' ? 320 : 230, size: it.k === 'f' ? 9 : 7 }); k.ripple(fx, fy + 0.06, '255,244,190', it.k === 'f' ? 2 : 1.35); if (it.k === 'f') k.stop(0.045); if (st.rn % 20 === 10) k.koe('sugoi'); if (st.rn % 10 === 0) k.fx(0.5, 0.33, st.rn + 'れんぞく!', '#bfe6ff', 1);
    st[it.k === 't' ? 'tk' : it.k]++; burst(wx, wy, it.k === 'f' ? 16 : 8, it.k === 'f' ? 3 : 2); k.fx(fx, fy, '+' + PT[it.k], it.k === 'f' ? '#ff9a7a' : it.k === 't' ? '#ffe05a' : '#ffffff', it.k === 'f' ? 1 : 0);
    if (Math.min(st.n, st.tk, st.f) > st.set) { st.set++; k.add(BONUS); k.stop(0.07); k.buzz([25, 25, 50]); if (window.OTO) window.OTO.duck(0.5, 0.4); k.oto('gold'); k.koe('sorotta'); k.spark(0.5, 0.24, 26, { speed: 380, size: 9, life: 0.9 }); k.fx(0.5, 0.2, '3つ そろった!', '#ffe05a', 1); k.fx(0.5, 0.265, '+50', '#ffffff', 1); k.flash('255,200,110', 1); burst(wx, wy, 26, 4.2); }
    mark(k);
  }
  window.IZGAME.register({
    id: 'tako', title: '🪁 初夢だこ', sec: SEC,
    maxScore: function (seed) { var c = { n: 0, t: 0, f: 0 }, s = 0; plan(seed).forEach(function (x) { if (x.k !== 'k') { c[x.k]++; s += PT[x.k]; } }); return s + Math.min(c.n, c.t, c.f) * BONUS; },
    intro: function () {
      return '<style>#izg .izt .izd-koe{top:auto;bottom:8px}.izt{background:linear-gradient(#5b4a9a,#ff9a7a)!important}.izt .w{position:absolute;left:50%;top:0;width:280px;height:100%;margin-left:-140px}.izt .m{position:absolute;font-size:34px;line-height:52px;top:12px;width:60px;height:60px;border-radius:50%;text-align:center;background:#fff0a8;border:4px solid #f0a000}.izt .m.b{background:#ff3a2a;border-color:#1c0a12;border-style:dashed}.izt .m u{display:block;text-decoration:none;font-size:22px;margin-top:3px}.izt .k{position:absolute;left:104px;top:112px;width:72px;height:70px;border-radius:8px;background:#fff6e2;border:solid #d8392b;border-width:10px 5px;color:#d8392b;font-size:38px;line-height:50px;text-align:center;box-shadow:0 4px 0 rgba(0,0,0,.2);animation:iztk 3.4s infinite ease-in-out}@keyframes iztk{0%,8%,100%{transform:none}30%,38%{transform:translate(-90px,-14px) rotate(-8deg)}62%,72%{transform:translate(20px,-22px) rotate(6deg)}}.izt .izd-y{left:50%;top:168px;margin-left:-22px;animation:izty 3.4s infinite ease-in-out}@keyframes izty{0%,8%,100%{transform:none}30%,38%{transform:translate(-90px,-14px)}62%,72%{transform:translate(20px,-22px)}}</style>' +
        '<div class="izd izt"><div class="w"><span class="m" style="left:0">🗻<u>⭕</u></span><span class="m" style="left:66px">🦅<u>⭕</u></span><span class="m" style="left:132px">🍆<u>⭕</u></span><span class="m b" style="left:212px">⛈️<u>❌</u></span><span class="k">福</span></div><span class="izd-y">👆</span></div><p class="izd-t">うごかして とろう!</p><p class="izd-s">🗻🦅🍆 3つ そろうと おまけ!</p>';
    },
    hoshi: function (k) { return k.score >= st.max * 0.62 ? 3 : k.score >= st.max * 0.3 ? 2 : 1; },
    init: function (k) { build(k); reset('0'); pose(0, 0.9); },
    resize: function (k) { if (S) S.resize(k); },
    start: function (k, seed) { reset(seed); st.max = this.maxScore(seed); mark(k); if (window.__izgDebug) { window.__izgDebug.tako = st; window.__izgDebug.takoO = o; o.S = S; o.KZ = KZ; } },
    update: function (k, dt) {
      if (k.t > SEC - 10.2 && !st.ato) { st.ato = 1; k.koe('ato10'); }
      if (st.p) nerau();
      var ox = st.x, oy = st.y, e = 1 - Math.exp(-dt * 11); st.x += (st.tx - st.x) * e; st.y += (st.ty - st.y) * e;
      if (dt > 0) { st.vx += ((st.x - ox) / dt - st.vx) * 0.25; st.vy += ((st.y - oy) / dt - st.vy) * 0.25; } st.ow += dt;
      for (var i = 0; i < st.L.length; i++) { var it = st.L[i]; if (it.done || it.t > k.t) continue; it.done = true; var wx = it.x * o.sx, wy = it.y * o.sy, r = it.k === 'k' ? 0.42 : 0.7; if (Math.abs(wx - st.x) < r && Math.abs(wy - st.y) < r + 0.1) { it.hit = true; take(k, it, wx, wy); } }
      if (st.tr < TORII.length && k.t > TORII[st.tr]) { st.tr++; k.oto('furi'); k.ripple(0.5, 0.45, '255,210,180', 2.6); }   // 鳥居を くぐった
      pose(dt, k.t);
    },
    draw: function (k, g, W, H) {
      g.clearRect(-20, -20, W + 40, H + 40); if (!S) return; var s = k._shake * 0.06; var cy = 1.5 + st.y * 0.3; S.camera.position.set(st.x * 0.22 + Math.sin(k.t * 80) * s, cy + Math.cos(k.t * 67) * s, 0); S.camera.lookAt(st.x * 0.08, cy - 2.7, -20);   /* たこの 少し上から 見る → 奥から 来る物が たこに かくれない */ S.camera.rotateZ(Math.max(-0.07, Math.min(0.07, -st.vx * 0.016)));   /* 曲がると 少し かたむく */ S.render();
      if (k.phase === 'play') miwake(k, g, W);
      if (k.phase === 'play' && k.t < 4) { var hx = W / 2 + Math.sin(k.t * 3.2) * W * 0.2, hy = H * 0.83 + Math.cos(k.t * 3.2) * H * 0.045; g.globalAlpha = Math.min(1, (4 - k.t) * 2); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 7; g.beginPath(); g.ellipse(W / 2, H * 0.83 - 24, W * 0.2, H * 0.045, 0, 0, 6.3); g.stroke(); k.emoji(g, '👆', hx, hy + 6, 62); g.globalAlpha = 1; /* 字でなく 指の動きで 見せる */ }
    },
    noRipple: true,
    idle: function (k, dt) { st.iy = (st.iy || 0) + dt; var e = 1 - Math.exp(-dt * 8); st.x += (st.tx - st.x) * e; st.y += (st.ty - st.y) * e; pose(dt, 0); },
    pointer: function (k, p, type) { if (k.phase !== 'play' || (type !== 'down' && type !== 'move')) return; st.p = { x: p.x, y: p.y }; nerau(); },   // たこは 指の 少し上(指で かくれない)
    key: function (k, key) { var d = 0.5; st.p = null; if (key === 'ArrowLeft') st.tx -= d; if (key === 'ArrowRight') st.tx += d; if (key === 'ArrowUp') st.ty += d; if (key === 'ArrowDown') st.ty -= d; st.tx = Math.max(-o.sx, Math.min(o.sx, st.tx)); st.ty = Math.max(-o.sy, Math.min(o.sy, st.ty)); },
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
    var tg = null;
    for (i = 0; i < st.L.length; i++) {
      var it = st.L[i], far = (it.t - t) * SPD, bad = it.k === 'k'; if (!bad && !tg && far > 0) tg = it; if (far > FAR || far < (bad ? -1.1 : -2.6) || it.hit) continue;
      var m = o.pool[it.k][used[it.k]]; if (!m) continue; used[it.k]++; m.visible = true;
      var gx = it.x * o.sx, gy = it.y * o.sy, d = Math.max(0, far), near = !bad && far < 3.6 ? Math.min(1, (3.6 - far) / 3.6) : 0;
      if (near && Math.abs(gx - st.x) < 0.9 && Math.abs(gy - st.y) < 1) { near *= near * 0.85; gx += (st.x - gx) * near; gy += (st.y - gy) * near; }   // 近くの物は すっと 吸いよせられる
      m.position.set(gx, gy, KZ - far); m.scale.setScalar((1 + d * 0.022) * (bad ? 0.94 + Math.sin(t * 11 + i) * 0.05 : 1) * Math.min(1, (FAR - far) / 6 + 0.05) * (bad && far < 0 ? 1 + far * 0.6 : 1));   // 遠くでも 見えるように 少し 大きめ
      var b = m.children[0]; if (bad) { b.rotation.z = Math.sin(t * 5 + i) * 0.12; m.children[1].rotation.z = t * 1.2; } else { b.rotation.y = it.k === 't' ? Math.sin(t * 2 + i) * 0.3 : it.k === 'n' ? Math.sin(t * 2.4 + i) * 0.5 : t * 1.4 + i; b.rotation.z = it.k === 't' ? Math.sin(t * 9 + i) * 0.14 : 0; b.rotation.x = it.k === 't' ? 0.75 : 0.12; }
    }
    /* つぎに 取る物が 来る所: 輪が ちぢんで 知らせる。たこが 重なると 白く 光る */
    var q0 = tg ? tg.t - t : 9, mo = Math.max(0, Math.min(1, (1.25 - q0) * 2.2)); o.mato.visible = mo > 0.01 && t > 0; if (o.mato.visible) { var on = Math.abs(tg.x * o.sx - st.x) < 0.6 && Math.abs(tg.y * o.sy - st.y) < 0.7; o.mato.position.set(tg.x * o.sx, tg.y * o.sy, KZ + 0.1); o.mato.scale.setScalar(0.8 + Math.max(0, q0) * 0.34); o.mato.material.opacity = mo * (on ? 0.6 : 0.95); o.mato.material.color.set(on ? '#ffffff' : '#ffd23f'); }
    o.torii.visible = false; for (i = 0; i < TORII.length; i++) { var tz = (TORII[i] - t) * SPD; if (tz > -7 && tz < 85) { o.torii.visible = true; o.torii.position.z = KZ - tz; break; } }
    var W0 = o.kaze.geometry.attributes.position; o.kz.forEach(function (q, j) { q[2] += SPD * 2.2 * dt; if (q[2] > 0) q[2] -= 50; W0.setXYZ(j * 2, q[0], q[1], q[2]); W0.setXYZ(j * 2 + 1, q[0], q[1], q[2] - 1.5); }); W0.needsUpdate = true;
    ['n', 't', 'f', 'k'].forEach(function (q) { for (var j = used[q]; j < o.pool[q].length; j++) o.pool[q][j].visible = false; });
    var A = o.pt.geometry.attributes.position; o.pp.forEach(function (q, j) { if (q.t > 0.8) { A.setX(j, 999); return; } q.t += dt; A.setXYZ(j, A.getX(j) + q.v[0] * dt, A.getY(j) + q.v[1] * dt, A.getZ(j) + q.v[2] * dt); }); A.needsUpdate = true;
  }
})();

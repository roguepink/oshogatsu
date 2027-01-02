/* =====================================================================
   ミニゲーム「かるた早取り」(ノブさん 2027-01-02「3D を思いっきり生かして。でも重くならないように。
   UI と UX を特に重視。触った感じが特に気持ちいいものに。とにかく簡単で、絵はできる限り分かりやすく」)
   ・読み札が めくれて 言葉が出る → 同じ絵の札を タップ。早いほど 高い点(1枚 100点から 少しずつ下がる)。
   ・1回戦 6枚・2回戦 9枚・3回戦 12枚。5枚ずつ 取って 全部で 15枚。さいごの1枚は 金の札で 点が2倍。
   ・まちがえると お手つき −20。れんぞくで取ると おまけ点。
   ・★ 絵だけで 遊べる(ノブさん 2027-01-02「幼稚園児でも できる形。絵を 全面的に。絵だけでも 遊べる かるたに」):
     読み札には はじめから 大きな絵。名前は 小さく そえて、声(イレブンラボ)で 読み上げる。3.5秒たつと 正しい札が はねて 指が さす。
   ・札の並びは 1人ずつ ちがう(見ていた人が 覚えて 有利にならないように。taikai.js の play)。
   軽くする工夫: 絵札24枚は 1枚の絵(img/karuta.webp)。影は ぼかした丸を まとめて1回で描く。光の計算は いちばん軽い種類。
   ===================================================================== */
(function () {
  'use strict';
  var CARDS = 'ふじさん はつひので かがみもち みかん だるま ししまい こま たこ はごいた かどまつ おとしだま まねきねこ つる かめ たい えび うめ ひつじ おぞうに おせち こばん とりい ゆきだるま かね'.split(' ');
  var YASUMI = { 12: 1, 15: 1 };   // 使わない絵(えび: ハサミがあって ザリガニに見えた)
  var WAVES = [6, 9, 12], TAKE = 5, ALL = WAVES.length * TAKE, SEC = 240, MISS = -10, HINT = 3.5;
  var CW = 1, CH = 1.32, GX = 1.2, GZ = 1.5, Z0 = -1.78;   // 札の大きさと 並べる間(Z0: おくの はし)
  var COLS = [2, 3, 3], BIG = [1.34, 1, 1];   // 1回戦は 2列で 大きな札(はじめての人に やさしく)
  var st = null, S = null, o = null, T = null;

  /* mae: 前の回に 出た札。出なかった札を かならず 入れる(22種類から 15枚なので、ただ まぜるだけだと 10枚くらい 同じになる → 8枚まで 減る) */
  function plan(seed, mae) {
    var r = window.IZGAME._rngOf('karuta:' + seed), i, j, L = [], out = [];
    function shuf(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    for (i = 0; i < CARDS.length; i++) if (!YASUMI[i]) L.push(i); shuf(L);
    if (mae && mae.length) { L = L.filter(function (c) { return mae.indexOf(c) < 0; }).concat(L.filter(function (c) { return mae.indexOf(c) >= 0; })); L = shuf(L.slice(0, ALL)).concat(L.slice(ALL)); if (L[0] === mae[0]) { L[0] = L[7]; L[7] = mae[0]; } }
    WAVES.forEach(function (n, w) {
      var ans = [], cs = [], kana = {};
      for (i = 0; i < L.length && ans.length < TAKE; i++) { var c = CARDS[L[i]][0]; if (w === 0 && kana[c]) continue; kana[c] = 1; ans.push(L[i]); L.splice(i--, 1); }   // 1回戦は 頭の文字が かぶらない(やさしい)
      var rest = shuf(CARDS.map(function (_, q) { return q; }).filter(function (q) { return !YASUMI[q] && ans.indexOf(q) < 0 && !(w === 0 && kana[CARDS[q][0]]); }));
      for (j = 0; cs.length < n - TAKE; j++) { if (w === 0) { if (kana[CARDS[rest[j]][0]]) continue; kana[CARDS[rest[j]][0]] = 1; } cs.push(rest[j]); }
      cs = shuf(cs.concat(ans)); out.push({ cards: cs, ans: ans, tilt: cs.map(function () { return [(r() - 0.5) * 0.13, (r() - 0.5) * 0.07, (r() - 0.5) * 0.07]; }) });
    });
    return out;
  }
  function point(t) { return Math.max(10, Math.min(100, Math.round(100 - (t - 0.5) * 22))); }

  /* ================= 舞台 ================= */
  function round(w, h, r) { var s = new T.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; }
  function image(src, fn) { var t = new T.Texture(), im = new Image(); t.colorSpace = T.SRGBColorSpace; im.onload = function () { if (!S) return; t.image = im; t.needsUpdate = true; if (fn) fn(im); redraw(); }; im.src = src; return t; }
  function redraw() { if (S && o && o.k && o.k.phase !== 'play') try { S.render(); } catch (e) {} }
  function build(k) {
    var G = window.IZG3, PI = Math.PI, i, j, M4; T = G.T; S = G.stage(k, 32); o = { k: k, ready: false, hold: 0 }; M4 = new T.Matrix4();
    var sc = S.scene; S.sky(['#2a1210', '#5a2a18', '#7a4424']); S.light('#fff6e6', '#c9a27a', 2.25, '#ffe9c4', 1.25, [-3, 9, 5]);
    /* たたみ */
    var tt = G.tex(256, 512, function (x, w, h) { x.fillStyle = '#c3bd7c'; x.fillRect(0, 0, w, h); for (var y = 0; y < h; y += 4) { x.fillStyle = y % 8 ? 'rgba(120,120,60,.20)' : 'rgba(255,250,200,.16)'; x.fillRect(0, y, w, 2); } for (y = 0; y < 900; y++) { x.fillStyle = 'rgba(' + (y % 2 ? '90,96,40' : '240,236,170') + ',.12)'; x.fillRect(Math.random() * w, Math.random() * h, 10, 1.5); } x.fillStyle = '#21402f'; x.fillRect(0, 0, 13, h); x.fillRect(w - 13, 0, 13, h); x.fillStyle = '#c99a3a'; for (y = 8; y < h; y += 24) { x.fillRect(4, y, 5, 9); x.fillRect(w - 9, y, 5, 9); } });
    tt.wrapS = tt.wrapT = T.RepeatWrapping; tt.repeat.set(12, 9); var fl = new T.Mesh(new T.PlaneGeometry(34, 26), new T.MeshLambertMaterial({ map: tt })); fl.rotation.x = -PI / 2; fl.position.set(1.7, 0, 5); sc.add(fl);
    /* 赤い もうせん(金のふち) */
    var mt = G.tex(512, 1024, function (x, w, h) { x.fillStyle = '#c42a20'; x.fillRect(0, 0, w, h); for (var q = 0; q < 2600; q++) { x.fillStyle = q % 2 ? 'rgba(255,120,90,.10)' : 'rgba(90,0,0,.12)'; x.fillRect(Math.random() * w, Math.random() * h, 2, 5); } x.strokeStyle = '#eab84a'; x.lineWidth = 9; x.strokeRect(20, 20, w - 40, h - 40); x.lineWidth = 2.5; x.strokeRect(34, 34, w - 68, h - 68); });
    var rug = new T.Mesh(new T.PlaneGeometry(4.5, 9), new T.MeshLambertMaterial({ map: mt })); rug.rotation.x = -PI / 2; rug.position.set(0, 0.012, 2.35); sc.add(rug);
    /* 金びょうぶ(6枚おり)。絵は1枚・形だけ 折る */
    var by = image('img/byobu.webp'), bw = 6.9, bh = bw * 0.4286, N = 6, pw = bw / N, pos = [], uv = [], nor = [], ang = 0.34;
    for (i = 0; i < N; i++) { var x0 = -bw / 2 + i * pw, x1 = x0 + pw, z0 = i % 2 ? 0 : -pw * ang, z1 = i % 2 ? -pw * ang : 0, nx = (i % 2 ? 1 : -1) * ang, nl = Math.hypot(nx, 1); [[x0, 0, z0, i / N, 0], [x1, 0, z1, (i + 1) / N, 0], [x1, bh, z1, (i + 1) / N, 1], [x0, 0, z0, i / N, 0], [x1, bh, z1, (i + 1) / N, 1], [x0, bh, z0, i / N, 1]].forEach(function (p) { pos.push(p[0], p[1], p[2]); uv.push(p[3], p[4]); nor.push(nx / nl, 0, 1 / nl); }); }
    var bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); bg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); bg.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    var bm = new T.Mesh(bg, new T.MeshLambertMaterial({ map: by, emissive: '#4a3410', emissiveMap: by })); bm.position.set(0, 0.1, -3.95); sc.add(bm); o.byobu = bm;
    var fr = G.bag(); for (i = 0; i <= N; i++) { var zz = i % 2 ? 0 : -pw * ang; fr(new T.BoxGeometry(0.09, bh + 0.2, 0.1), '#2a1210', [-bw / 2 + i * pw, bh / 2 + 0.1, -3.92 + zz]); fr(new T.BoxGeometry(0.1, 0.16, 0.11), '#f0bf4c', [-bw / 2 + i * pw, 0.1, -3.91 + zz]); fr(new T.BoxGeometry(0.1, 0.16, 0.11), '#f0bf4c', [-bw / 2 + i * pw, bh + 0.12, -3.91 + zz]); }
    for (i = 0; i < N; i++) [0.08, bh + 0.13].forEach(function (y) { fr(new T.BoxGeometry(pw * Math.hypot(1, ang), 0.09, 0.09), '#7a1c14', [-bw / 2 + (i + 0.5) * pw, y, -3.93 - pw * ang / 2], [0, (i % 2 ? 1 : -1) * Math.atan(ang), 0]); });
    /* 読み札を のせる 黒い台 と、両わきの あんどん */
    fr(new T.BoxGeometry(3.9, 0.16, 0.5), '#2c1512', [0, 0.1, -2.5]); fr(new T.BoxGeometry(3.94, 0.03, 0.54), '#d9a53c', [0, 0.19, -2.5]);
    [-2.75, 2.75].forEach(function (x) { fr(new T.BoxGeometry(0.72, 0.1, 0.72), '#3a1a12', [x, 0.06, -3.1]); fr(new T.BoxGeometry(0.56, 1.3, 0.56), '#ffe2a0', [x, 0.78, -3.1]); fr(new T.BoxGeometry(0.7, 0.09, 0.7), '#3a1a12', [x, 1.47, -3.1]); [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { fr(new T.BoxGeometry(0.05, 1.4, 0.05), '#3a1a12', [x + a * 0.3, 0.76, -3.1 + b * 0.3]); }); }); });
    sc.add(fr.mesh());
    var gt = G.glowTex(); o.gt = gt;
    [-2.75, 2.75].forEach(function (x) { var s = new T.Sprite(new T.SpriteMaterial({ map: gt, color: '#ffb45a', transparent: true, opacity: 0.55, depthWrite: false, blending: T.AdditiveBlending })); s.scale.setScalar(3.4); s.position.set(x, 0.85, -2.7); sc.add(s); });
    /* 絵札。形は 角の丸い板。絵は1枚の絵から 切り出す場所だけ 変える */
    var at = image('img/karuta.webp', function () { o.ready = true; }); at.anisotropy = Math.min(8, S.renderer.capabilities.getMaxAnisotropy()); o.at = at;
    o.face = new T.MeshLambertMaterial({ map: at }); o.body = new T.MeshLambertMaterial({ color: '#1f6b4a' });   // うらと ふちは 本物の かるたと同じ 深い緑
    var sh = round(CW, CH, 0.1); o.bodyG = new T.ExtrudeGeometry(sh, { depth: 0.045, bevelEnabled: false, curveSegments: 4 }); o.bodyG.translate(0, 0, -0.045);
    o.faceG = CARDS.map(function (_, q) { var g = new T.ShapeGeometry(sh, 5), p = g.attributes.position, u = g.attributes.uv, c = q % 6, r = Math.floor(q / 6); for (var n = 0; n < p.count; n++) { u.setXY(n, (c + 0.004 + (p.getX(n) / CW + 0.5) * 0.992) / 6, 1 - (r + 0.004 + (0.5 - p.getY(n) / CH) * 0.992) / 4); } g.translate(0, 0, 0.002); return g; });
    o.tb = []; for (i = 0; i < 12; i++) o.tb.push(mk()); o.pile = []; for (i = 0; i < ALL; i++) o.pile.push(mk());
    function mk() { var g = new T.Group(), b = new T.Mesh(o.bodyG, o.body), f = new T.Mesh(o.faceG[0], o.face); g.add(b, f); g.visible = false; sc.add(g); g.userData.f = f; return g; }
    /* 影(12枚+取った札)を まとめて */
    var sg = new T.PlaneGeometry(1, 1); sg.rotateX(-PI / 2); var shT = G.tex(64, 64, function (x) { var g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(0.55, 'rgba(0,0,0,.36)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
    o.shade = new T.InstancedMesh(sg, new T.MeshBasicMaterial({ map: shT, transparent: true, depthWrite: false, color: '#000000' }), 14); o.shade.frustumCulled = false; sc.add(o.shade);
    /* 読み札: 1枚の板。言葉は 平らな絵に書いて はる */
    o.yc = document.createElement('canvas'); o.yc.width = 1024; o.yc.height = 500; o.yt = new T.CanvasTexture(o.yc); o.yt.colorSpace = T.SRGBColorSpace; o.yt.anisotropy = 4;
    var yw = 3.5, yh = yw * 500 / 1024, ys = round(yw, yh, 0.12), yf = new T.ShapeGeometry(ys, 5), yp = yf.attributes.position, yu = yf.attributes.uv; for (i = 0; i < yp.count; i++) yu.setXY(i, yp.getX(i) / yw + 0.5, yp.getY(i) / yh + 0.5); yf.translate(0, 0, 0.003);
    var yb = new T.ExtrudeGeometry(ys, { depth: 0.07, bevelEnabled: false, curveSegments: 4 }); yb.translate(0, 0, -0.07);
    o.yomi = new T.Group(); o.yomi.add(new T.Mesh(yb, new T.MeshLambertMaterial({ color: '#8a1f16' })), new T.Mesh(yf, new T.MeshBasicMaterial({ map: o.yt, toneMapped: false }))); o.yomi.position.set(0, 0.24 + yh / 2, -2.42); sc.add(o.yomi); o.yh = yh; o.yw = yw;
    /* 輪(たたいた所に 広がる)・札のうしろの光・金のこな */
    o.rings = [0, 1].map(function () { var m = new T.Mesh(new T.RingGeometry(0.93, 1, 56), new T.MeshBasicMaterial({ color: '#ffe08a', transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); m.rotation.x = -PI / 2; m.visible = false; sc.add(m); return m; });
    o.glow = new T.Sprite(new T.SpriteMaterial({ map: gt, color: '#ffd36a', transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); sc.add(o.glow);
    o.hint = new T.Sprite(new T.SpriteMaterial({ map: gt, color: '#fff0a0', transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: T.AdditiveBlending })); o.hint.scale.set(2.3, 2.6, 1); sc.add(o.hint);
    /* 花びら(1回で描く) */
    var pg = new T.CircleGeometry(0.075, 7); pg.scale(1, 0.62, 1); o.petN = 26; o.pet = new T.InstancedMesh(pg, new T.MeshBasicMaterial({ color: '#ffc4d4', side: T.DoubleSide }), o.petN); o.pet.frustumCulled = false; sc.add(o.pet); o.petP = []; for (i = 0; i < o.petN; i++) o.petP.push([Math.random() * 7 - 3.5, Math.random() * 4.5, Math.random() * 6 - 4, Math.random() * 6]);
    o.v = new T.Vector3(); o.v2 = new T.Vector3(); o.q = new T.Quaternion(); o.qf = new T.Quaternion().setFromEuler(new T.Euler(-PI / 2, 0, 0)); o.qy = new T.Quaternion(); o.Y = new T.Vector3(0, 1, 0); o.X = new T.Vector3(1, 0, 0); o.E = new T.Euler(); o.M = M4; o.cam = null;
    S.onResize = function () { o.cams = WAVES.map(function (n, w) { return fit(n / COLS[w], w); }); o.cam = null; camera(0); };
    S.onResize();
  }

  /* カメラ: 札と 読み札が 全部入る いちばん近い所を さがす(どの大きさの画面でも) */
  var DIR = [0, Math.sin(0.96), Math.cos(0.96)];
  function aim(c) { var C = S.camera; C.position.set((c.x || 0), DIR[1] * c.d, c.z + DIR[2] * c.d); C.lookAt(0, 0, c.z); C.updateProjectionMatrix(); C.projectionMatrix.elements[9] += c.s; C.projectionMatrixInverse.copy(C.projectionMatrix).invert(); C.updateMatrixWorld(); }
  function fit(rows, w) {
    var b0 = BIG[w], hx = ((COLS[w] - 1) / 2 * GX + CW / 2) * b0 + 0.07, zf = Z0 + rows * GZ * b0, P = [[hx, 0, zf], [hx, 0, Z0], [o.yw / 2 + 0.05, 0.24, -2.42], [o.yw / 2 + 0.05, 0.3 + o.yh, -2.42]], v = new T.Vector3(), lo = -0.82, hi = 0.66, d, c, a, b, mx;
    for (d = 7; d < 40; d += 0.15) { c = { d: d, z: (zf + Z0) / 2, s: 0 }; aim(c); a = 9; b = -9; mx = 0; P.forEach(function (p) { v.set(p[0], p[1], p[2]).project(S.camera); a = Math.min(a, v.y); b = Math.max(b, v.y); mx = Math.max(mx, Math.abs(v.x)); }); if (mx < 0.975 && b - a < hi - lo) break; }
    c.s = (a + b) / 2 - (lo + hi) / 2; return c;
  }
  function camera(dt) {
    var w = o.cams[Math.min(WAVES.length - 1, st ? st.w : 0)], e = dt ? 1 - Math.exp(-dt * 5) : 1; if (!o.cam) o.cam = { d: w.d, z: w.z, s: w.s, x: 0 };
    o.cam.d += (w.d - o.cam.d) * e; o.cam.z += (w.z - o.cam.z) * e; o.cam.s += (w.s - o.cam.s) * e;
    var t = o.k.t, sh = o.k._shake * 0.05; o.punch = Math.max(0, (o.punch || 0) - dt * 5); aim({ d: o.cam.d * (1 - 0.018 * (o.punch || 0)), z: o.cam.z, s: o.cam.s, x: Math.sin((st ? st.age : 0) * 0.5) * 0.12 + Math.sin(t * 80) * sh });
  }
  function ground(nx, ny, y) { var a = o.v.set(nx, ny, -1).unproject(S.camera), b = o.v2.set(nx, ny, 1).unproject(S.camera), u = (y - a.y) / (b.y - a.y); return [a.x + (b.x - a.x) * u, y, a.z + (b.z - a.z) * u]; }   // 画面の その場所の 床

  /* ================= 読み札に書く ================= */
  function yomi(s, kind, pic) {
    var x = o.yc.getContext('2d'), W = 1024, H = 500, gold = kind === 'gold', g = x.createLinearGradient(0, 0, W, H), F = o.k.FONT;
    if (gold) { g.addColorStop(0, '#ffe9a0'); g.addColorStop(0.45, '#fff8dc'); g.addColorStop(0.6, '#f7cf5a'); g.addColorStop(1, '#ffe9a0'); } else { g.addColorStop(0, '#fffdf4'); g.addColorStop(1, '#fff1d6'); }
    x.fillStyle = g; x.fillRect(0, 0, W, H); x.strokeStyle = gold ? '#c9861a' : '#d8392b'; x.lineWidth = 12; rr(x, 16, 16, W - 32, H - 32, 26); x.stroke(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    if (kind === 'msg') { x.font = Math.min(128, 860 / s.length) + 'px ' + F; x.fillStyle = '#a92419'; x.fillText(s, W / 2, H / 2 + 6); o.yt.needsUpdate = true; return; }
    var cx = 762, ww = 420, fs = Math.min(150, ww / s.length * 1.02); x.font = fs + 'px ' + F;
    var wd = x.measureText(s).width; if (wd > ww) { fs *= ww / wd; x.font = fs + 'px ' + F; wd = ww; }
    /* 頭の1文字だけ 赤(札の丸の中の字と 同じ) */
    x.textAlign = 'left'; var x0 = cx - wd / 2, w1 = x.measureText(s[0]).width; x.fillStyle = '#d8392b'; x.fillText(s[0], x0, H / 2 + 8); x.fillStyle = '#3d2017'; x.fillText(s.slice(1), x0 + w1, H / 2 + 8);
    if (o.at.image) { var c = pic % 6, r = Math.floor(pic / 6), pw = 486, ph = 436; x.save(); rr(x, 34, 32, pw, ph, 30); x.clip(); x.drawImage(o.at.image, c * 300 + 19, r * 396 + 130, 2, 200, 34, 32, pw, ph); x.drawImage(o.at.image, c * 300 + 17, r * 396 + 99, 266, 272, 34 + (pw - 426) / 2, 32, 426, 436); x.restore(); x.lineWidth = 9; x.strokeStyle = gold ? '#c9861a' : '#eab84a'; rr(x, 34, 32, pw, ph, 30); x.stroke(); }
    o.yt.needsUpdate = true;
  }
  function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }

  /* ================= 進み方 ================= */
  function lay(w, now) {   // 札を 配る
    var W = st.L[w], n = W.cards.length; st.cs = [];
    for (var i = 0; i < 12; i++) { var g = o.tb[i]; g.visible = false; if (i >= n) continue; var tl = W.tilt[i], b = BIG[w], c = { i: i, b: b, row: Math.floor(i / COLS[w]), id: W.cards[i], x: (i % COLS[w] - (COLS[w] - 1) / 2) * GX * b + tl[1], z: Z0 + (Math.floor(i / COLS[w]) + 0.5) * GZ * b + tl[2], ry: tl[0], y: 0, vy: 0, rx: 0, imp: -1, iv: 0, s: 1, wig: 9, t: now ? 9 : -i * 0.07 - 0.12, on: !!now, st: 'deal' }; if (now) c.st = 'on'; g.userData.f.geometry = o.faceG[c.id]; st.cs.push(c); }
  }
  function reset(seed) {
    var mae = null; try { mae = JSON.parse(localStorage.getItem('oshogatsu-karuta-mae') || 'null'); } catch (e) {} if (!Array.isArray(mae)) mae = null;
    st = { L: plan(seed, mae), w: 0, i: 0, n: 0, ph: 'idle', t: 0, age: 0, ans: -1, tap: 0, times: [], miss: 0, missNow: 0, streak: 0, best: 0, flip: 9, fl: null, gold: false, got: [] };
    o.pile.forEach(function (g) { g.visible = false; }); o.glow.material.opacity = 0; o.hint.material.opacity = 0; o.rings.forEach(function (m) { m.visible = false; }); lay(0, true); yomi('よみふだ', 'msg');
  }
  function go(ph) { st.ph = ph; st.t = 0; }
  function deal(k) { lay(st.w, false); go('deal'); yomi((st.w + 1) + 'かいせん', 'msg'); st.flip = 0; st.fl = null; }
  function call(k) {   // 次の言葉を めくる
    st.gold = st.n === ALL - 1; st.ans = st.L[st.w].ans[st.i]; go('flip'); st.flip = 0; st.missNow = 0; st.fl = function () { yomi(CARDS[st.ans], st.gold ? 'gold' : '', st.ans); }; k.oto('flip'); k.combo((st.streak > 1 ? '🔥' + st.streak + '　' : '') + (st.n + 1) + ' / ' + ALL);
  }
  function hintAt() { return st.n === 0 ? 1.5 : HINT; }   // はじめの1枚は すぐ 指で 教える
  function card(id) { for (var i = 0; i < st.cs.length; i++) if (st.cs[i].id === id) return st.cs[i]; return null; }
  function scr(c) { return S.proj({ x: c.x, y: c.y + 0.05, z: c.z }, o.k); }   // 札の まん中の 画面の場所
  function pick(k, p) {   // さわった所に いちばん近い札(少し外れても 取れる)
    var X = p.x * k.W, Y = p.y * k.H, best = null, bd = 1.3;
    st.cs.forEach(function (c) { if (c.st !== 'on') return; var a = S.proj({ x: c.x, y: 0, z: c.z }, k), b = S.proj({ x: c.x + CW / 2 * c.b, y: 0, z: c.z }, k), d = S.proj({ x: c.x, y: 0, z: c.z + CH / 2 * c.b }, k), m = Math.max(Math.abs(X - a[0]) / (b[0] - a[0]), Math.abs(Y - a[1]) / (d[1] - a[1])); if (m < bd) { bd = m; best = c; } });
    return best;
  }
  function ripple(c, pow) { st.cs.forEach(function (q) { if (q === c || q.st !== 'on') return; var d = Math.hypot(q.x - c.x, q.z - c.z); q.imp = d * 0.045; q.iv = pow / (0.55 + d * 0.5); q.dir = q.z > c.z ? 1 : -1; }); }
  function ring(c, big) { o.rings.forEach(function (m, i) { m.visible = true; m.position.set(c.x, 0.06 + i * 0.01, c.z); m.userData.t = -i * 0.07; m.userData.b = big; }); }

  function tap(k, p) {
    var c = pick(k, p);
    if (st.ph !== 'read' || st.t < 0.06) { if (c) { c.vy = 1.6; c.y = 0.01; k.oto('hazumi'); k.buzz(6); } else k.oto('touch'); return; }   // 読まれる前に さわっても 札が ぴょんと はねるだけ
    if (!c) { k.oto('touch'); return; }
    if (st.lock > 0) return;
    var q = scr(c), x = q[0] / k.W, y = q[1] / k.H;
    if (c.id !== st.ans) {   // お手つき
      c.wig = 0; st.miss++; st.missNow++; st.streak = 0; st.lock = 0.3; if (k.score >= -MISS) k.add(MISS); k.fx(x, y - 0.03, 'あれれ?', '#ffd0c8', 1); k.koe('miss'); k.flash('220,40,30', 0.55); k.shake(0.5); k.oto('miss'); k.buzz([30, 40, 30]); k.combo((st.n + 1) + ' / ' + ALL); return;
    }
    var t = st.t, pt = point(t), tier = t < 1.05 ? 3 : t < 1.9 ? 2 : t < 3.4 ? 1 : 0; st.streak++; st.best = Math.max(st.best, st.streak); var bo = Math.min(20, (st.streak - 1) * 2), sum = (pt + bo) * (st.gold ? 2 : 1); st.times.push(t); st.n++; st.i++;
    k.add(sum); c.st = 'take'; c.t = 0; c.y = 0.02; c.sx = c.x; c.sz = c.z; c.no = st.n - 1; st.got.push(c); st.tk = c;
    /* 手ごたえ: 一瞬 止まる → 輪 → まわりの札が 波のように はねる → 札が くるっと 飛び上がる */
    k.stop(st.gold ? 0.13 : tier >= 3 ? 0.07 : 0.05); k.shake(st.gold ? 1.3 : tier >= 3 ? 0.9 : 0.55); k.buzz(st.gold ? [25, 30, 60] : 22); o.punch = 1; ring(c, tier + (st.gold ? 2 : 0)); ripple(c, 2.4 + tier * 0.5);
    k.ripple(x, y, '255,240,180', 1.7); k.spark(x, y, 9 + tier * 6 + (st.gold ? 22 : 0), { speed: 250 + tier * 70, size: 7 + tier * 1.3 }); k.spark(x, y, 7, { kind: 'dot', speed: 190, size: 5, colors: ['#fff6dc', '#f3dcae'], life: 0.4, grav: 60 });
    if (window.OTO) window.OTO.duck(0.45, 0.16); k.oto('slap', st.streak, st.gold ? 3 : tier);
    k.fx(x, y + 0.012, st.gold ? 'おみごと!!' : ['とれた!', 'いいね!', 'はやい!', 'すごい!!'][tier], ['#ffffff', '#d6f5c8', '#ffe27a', '#ffd23f'][tier], st.gold ? 2 : tier >= 2 ? 1 : 0); k.fx(x, y + 0.068, '+' + sum, '#ffffff', 1);
    k.combo((st.streak > 1 ? '🔥' + st.streak + '　' : '') + st.n + ' / ' + ALL); if (st.streak === 5 || st.streak === 10 || st.streak === 15) { k.flash('255,214,110', 1); k.fx(0.5, 0.3, st.streak + 'れんぞく!', '#ffe27a', 1); }
    go('got'); st.hint = 0;
  }

  function step(k, dt) {
    st.t += dt; st.lock = Math.max(0, (st.lock || 0) - dt);
    if (st.ph === 'deal') { if (st.t > 0.35 + st.cs.length * 0.07 + 0.42) call(k); }
    else if (st.ph === 'flip') { if (st.flip > 0.26) { go('read'); k.oto('reveal'); k.koe('c' + st.ans); st.say = 0; st.hinted = false; } }
    else if (st.ph === 'read') {
      if (st.t > (st.say + 1) * 3.2 && st.say < 4) { st.say++; k.koe('c' + st.ans); o.yp = 1; }   // もう一度 読む
      if (st.t > hintAt() && (!st.hinted || st.t - st.hinted > 1.1)) { st.hinted = st.t; var c = card(st.ans); if (c && c.y < 0.01) { c.vy = 2.6; k.oto('hint'); } }
    }
    else if (st.ph === 'got') {
      if (st.n >= ALL) { if (st.t > 0.95) { go('fin'); k.oto('fin'); yomi('ぜんぶ とれた!', 'msg'); k.koe('omigoto'); k.flash('255,224,130', 1.2); for (var i = 0; i < 5; i++) k.spark(0.1 + i * 0.2, 0.28, 11, { kind: i % 2 ? 'petal' : 'star', colors: ['#ffc4d4', '#fff3b0', '#ffd23f', '#ff8a7a'], speed: 330, life: 1.3, size: 9, grav: 260 }); sweep(); } }
      else if (st.i >= TAKE) { if (st.t > 0.62) { go('sweep'); sweep(); k.oto('sweep'); k.koe(st.miss ? 'h2' : 'h' + st.w * 1); } }
      else if (st.n === ALL - 1) { if (st.t > 0.55) { go('gold'); k.oto('gold'); k.flash('255,210,90', 1); yomi('さいごの 1まい!', 'msg'); k.fx(0.5, 0.36, 'てんが 2ばい!', '#ffe27a', 1); k.koe('saigo', 0.15); } }
      else if (st.t > 0.4) call(k);
    }
    else if (st.ph === 'gold') { if (st.t > 1.75) call(k); }
    else if (st.ph === 'sweep') { if (st.t > 0.5) { st.w++; st.i = 0; deal(k); } }
    else if (st.ph === 'fin') { if (st.t > 1.7) { st.ph = 'end'; k.end(); } }
  }
  function sweep() { st.cs.forEach(function (c, i) { if (c.st === 'on') { c.st = 'out'; c.t = -c.row * 0.05; } }); }

  /* ================= 動き ================= */
  function pose(k, dt) {
    st.age += dt; var i, M = o.M, C = S.camera, sN = 0, PI = Math.PI, pg = ground(0.7, -0.9, 0.03), px = pg[0], pz = pg[2];
    function shade(x, z, s, y) { if (sN >= 14) return; var w = s * (1 - y * 0.55); if (w < 0.2) return; M.makeScale(CW * 1.34 * w, 1, CH * 1.3 * w); M.setPosition(x + 0.05, 0.02 + sN * 0.0004, z + 0.07 + y * 0.1); o.shade.setMatrixAt(sN++, M); }
    st.cs.forEach(function (c) {
      var g = o.tb[c.i]; c.t += dt; c.wig += dt; g.visible = true; g.scale.setScalar(c.b); o.qy.setFromAxisAngle(o.Y, c.ry);
      if (c.st === 'deal') {   // 上から 1枚ずつ すとん と 置かれる
        if (c.t < 0) { g.visible = false; return; } var u = Math.min(1, c.t / 0.24), e = 1 - (1 - u) * (1 - u); g.position.set(c.x * e, (1 - u * u) * 2.6 + 0.05, -2.2 + (c.z + 2.2) * e); o.qy.setFromAxisAngle(o.Y, c.ry + (1 - e) * 2.6); g.quaternion.copy(o.qy).multiply(o.qf); shade(g.position.x, g.position.z, c.b, g.position.y); if (u >= 1) { c.st = 'on'; c.y = 0.01; c.vy = 0.9; k.oto('deal', c.i); } return;
      }
      if (c.st === 'on') {
        if (c.imp >= 0) { c.imp -= dt; if (c.imp < 0) { c.vy = Math.max(c.vy, c.iv); c.y = Math.max(c.y, 0.005); c.rv = c.dir * c.iv * 0.5; } }
        if (c.y > 0 || c.vy > 0) { c.vy -= 17 * dt; c.y += c.vy * dt; if (c.y <= 0) { c.y = 0; c.vy = c.vy < -1.3 ? -c.vy * 0.32 : 0; } }
        c.rx += (c.y * 0.9 * (c.dir || 1) - c.rx) * Math.min(1, dt * 18);
        var w = c.wig < 0.4 ? Math.sin(c.wig * 46) * 0.16 * (1 - c.wig / 0.4) : 0; o.qy.setFromAxisAngle(o.Y, c.ry + w); g.position.set(c.x + w * 0.5, c.y + 0.05, c.z); g.quaternion.copy(o.qy).multiply(o.q.setFromAxisAngle(o.X, c.rx)).multiply(o.qf); shade(c.x, c.z, c.b, c.y); return;
      }
      if (c.st === 'out') {   // のこりの札は 横へ すべって 片づく
        if (c.t < 0) { g.position.set(c.x, 0.05, c.z); shade(c.x, c.z, c.b, 0); return; } var q = Math.min(1, c.t / 0.34), d = q * q * 7; o.qy.setFromAxisAngle(o.Y, c.ry - q * 1.5); g.position.set(c.x + d, 0.05 + q * 0.5, c.z - q * 0.6); g.quaternion.copy(o.qy).multiply(o.qf); if (q >= 1) g.visible = false; else shade(g.position.x, g.position.z, c.b, q * 0.5); return;
      }
      /* take: ①ぐっと沈む ②くるっと 回りながら こちらへ ③ 一瞬 見せる ④ 手もとの山へ */
      var t = c.t, mx, my = 1.25, mz; mx = c.sx * 0.8; mz = c.sz - 0.35;
      if (t < 0.045) { g.position.set(c.sx, 0.03, c.sz); g.scale.setScalar(c.b * 1.07); g.quaternion.copy(o.qy).multiply(o.qf); shade(c.sx, c.sz, c.b * 1.1, 0); o.glow.material.opacity = 0.6; }
      else if (t < 0.5) {
        var a = Math.min(1, (t - 0.045) / 0.24), b = 1 - Math.pow(1 - a, 3); g.position.set(c.sx + (mx - c.sx) * b, 0.05 + my * b, c.sz + (mz - c.sz) * b); o.q.copy(o.qy).multiply(o.qf).slerp(C.quaternion, b); g.quaternion.copy(o.q).multiply(o.qy.setFromAxisAngle(o.Y, (1 - b) * PI * 2)); g.scale.setScalar(c.b + (1.3 - c.b) * b); shade(g.position.x, g.position.z, 1, g.position.y);
        o.glow.material.opacity = 0.6;
      } else if (t < 0.8) { var f = (t - 0.5) / 0.3, h = f * f * (3 - 2 * f), s = 1.3 + (0.5 - 1.3) * h; if (!c.fl) { c.fl = 1; k.oto('fly'); } g.position.set(mx + (px - mx) * h, 0.05 + my * (1 - h) + Math.sin(f * PI) * 0.5 + c.no * 0.022 * h, mz + (pz - mz) * h); g.quaternion.copy(C.quaternion).slerp(o.qf, h); g.scale.setScalar(s); shade(g.position.x, g.position.z, s, g.position.y); o.glow.material.opacity = 0.6 * (1 - f); }
      else { g.visible = false; if (!c.pl) { c.pl = 1; o.glow.material.opacity = 0; var p = o.pile[c.no]; p.visible = true; p.userData.f.geometry = o.faceG[c.id]; p.userData.r = ((c.no * 7) % 5 - 2) * 0.11; p.userData.t = 0; k.oto('pile', c.no); st.pileN = c.no + 1; } return; }
      if (c === st.tk) { o.glow.position.copy(g.position).addScaledVector(C.getWorldDirection(o.v), 0.9); o.glow.scale.setScalar(3.7 + Math.sin(t * 30) * 0.12); }
    });
    for (i = 0; i < ALL; i++) { var p2 = o.pile[i]; if (!p2.visible) continue; p2.userData.t += dt; var bb = Math.max(0, 1 - p2.userData.t * 6); p2.scale.setScalar(0.5 * (1 + bb * 0.22)); p2.position.set(px + ((i * 5) % 3 - 1) * 0.03, 0.05 + i * 0.022, pz); o.qy.setFromAxisAngle(o.Y, p2.userData.r); p2.quaternion.copy(o.qy).multiply(o.qf); } if (st.pileN) shade(px, pz, 0.56, 0);
    o.shade.count = sN; o.shade.instanceMatrix.needsUpdate = true;
    /* 読み札が くるっと めくれる */
    st.flip += dt; var fu = Math.min(1, st.flip / 0.26), ra; if (fu < 0.5) ra = fu * 2 * PI / 2; else { if (st.fl) { st.fl(); st.fl = null; } ra = -(1 - fu) * 2 * PI / 2; }
    o.yp = Math.max(0, (o.yp || 0) - dt * 4); var pop = st.ph === 'read' && st.t < 0.16 ? Math.sin(st.t / 0.16 * PI) * 0.07 : 0; o.yomi.rotation.set(-0.5 + (fu < 1 ? ra : 0), 0, 0); o.yomi.scale.setScalar(1 + pop + Math.sin(o.yp * PI) * 0.03);
    /* 輪 */
    o.rings.forEach(function (m, n) { if (!m.visible) return; m.userData.t += dt; var u = m.userData.t / 0.42; if (u < 0) { m.scale.setScalar(0.01); return; } if (u >= 1) { m.visible = false; return; } var e = 1 - Math.pow(1 - u, 2.4); m.scale.setScalar(0.5 + e * (1.15 + m.userData.b * 0.28 + n * 0.3)); m.material.opacity = (1 - u) * 0.85; });
    /* 6秒たったら 正しい札が 光る */
    var hc = st.ph === 'read' && st.t > hintAt() ? card(st.ans) : null; o.hint.material.opacity += ((hc ? 0.5 + Math.sin(st.t * 7) * 0.25 : 0) - o.hint.material.opacity) * Math.min(1, dt * 10); if (hc) o.hint.position.set(hc.x, 0.3, hc.z);
    for (i = 0; i < o.petN; i++) { var P = o.petP[i], tt = st.age + P[3]; P[1] -= dt * 0.42; P[0] += Math.sin(tt * 1.3) * dt * 0.35; if (P[1] < 0.03) { P[1] = 4.6; P[0] = Math.random() * 7 - 3.5; } o.E.set(tt * 1.7, tt, tt * 0.7); M.makeRotationFromEuler(o.E); M.setPosition(P[0], P[1], P[2] * 0.5 - 2.6); o.pet.setMatrixAt(i, M); } o.pet.instanceMatrix.needsUpdate = true;
  }

  window.IZGAME.register({
    id: 'karuta', title: '⚡ かるた早取り', sec: SEC, noRipple: false,
    maxScore: function () { var s = 0; for (var i = 0; i < ALL; i++) s += (100 + Math.min(20, i * 2)) * (i === ALL - 1 ? 2 : 1); return s; },
    intro: function () {
      function f(id, x, y, w, cls) { return '<i class="izd-f ' + (cls || '') + '" style="left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + w * 1.32 + 'px;background-position:' + id % 6 * 20 + '% ' + Math.floor(id / 6) * 33.333 + '%"></i>'; }
      return '<style>.izk .w{position:absolute;left:50%;top:0;width:280px;height:100%;margin-left:-140px}.izk .y{position:absolute;left:84px;top:8px;width:112px;height:92px;background:#fffaf0;border:4px solid #f3b73b;border-radius:12px}.izk .p{animation:izkp 2.8s infinite}@keyframes izkp{0%,52%{transform:none}60%,90%{transform:translateY(-10px) scale(1.14);box-shadow:0 0 0 5px #ffe27a,0 0 22px 6px #ffe27a}100%{transform:none}}.izk .izd-y{top:72%}</style>' +
        '<div class="izd izk"><div class="w"><span class="y"></span>' + f(3, 110, 13, 60) + f(4, 22, 112, 68) + f(3, 106, 112, 68, 'p') + f(0, 190, 112, 68) + '<span class="izd-o" style="left:112px;top:122px;font-size:58px;line-height:1">⭕</span></div><span class="izd-y">👆</span></div><p class="izd-t">おなじ えを タッチ!</p><p class="izd-s">はやいほど いい てん</p>';
    },
    hoshi: function () { var n = st.times.length || 1, a = st.times.reduce(function (x, y) { return x + y; }, 0) / n; return a < 2 && st.miss < 4 ? 3 : a < 3.5 ? 2 : 1; },
    init: function (k) { build(k); reset('0'); pose(k, 0); try { document.fonts.load('40px OsG', 'よみふだ').then(function () { if (S && st && st.ph === 'idle') { yomi('よみふだ', 'msg'); redraw(); } }, function () {}); } catch (e) {} },
    resize: function (k) { if (S) { S.resize(k); pose(k, 0); } },
    start: function (k, seed) { reset(seed); try { localStorage.setItem('oshogatsu-karuta-mae', JSON.stringify([].concat.apply([], st.L.map(function (w) { return w.ans; })))); } catch (e) {} st.cs.forEach(function (c) { c.st = 'gone'; o.tb[c.i].visible = false; }); st.cs = []; go('wait'); yomi('1かいせん', 'msg'); k.combo('1 / ' + ALL); pose(k, 0); if (window.__izgDebug) { window.__izgDebug.karuta = st; st.at = function (id) { var c = card(id == null ? st.ans : id), q = scr(c); return [q[0] / k.W, q[1] / k.H]; }; } },
    idle: function (k, dt) { if (st.ph === 'wait' && k.yoi < 1.0) deal(k); st.t += dt; pose(k, dt); camera(dt); },   // 「よーい…」の間に 札が 配られる
    update: function (k, dt) { if (!o.ready && st.ph === 'deal' && o.hold < 6) { o.hold += dt; return; } step(k, dt); if (k.phase !== 'play') return; pose(k, dt); camera(dt); },
    draw: function (k, g, W, H) {
      g.clearRect(-20, -20, W + 40, H + 40); if (!S) return; S.render();
      if (st.ph === 'read' || st.ph === 'got') {   // 点の のこり(金の帯)。読み札の すぐ下
        var a = S.proj({ x: -o.yw / 2 + 0.1, y: 0.13, z: -2.2 }, k), b = S.proj({ x: o.yw / 2 - 0.1, y: 0.13, z: -2.2 }, k), t = st.ph === 'read' ? st.t : st.times[st.times.length - 1], u = (point(t) - 10) / 90, h = Math.max(7, W * 0.021); g.fillStyle = 'rgba(40,10,8,.75)'; bar(g, a[0] - 3, a[1] - 3, b[0] - a[0] + 6, h + 6); g.fillStyle = u > 0.66 ? '#ffd23f' : u > 0.33 ? '#ff9d3c' : '#f2593f'; if (u > 0.02) bar(g, a[0], a[1], (b[0] - a[0]) * u, h);
        var hc = st.ph === 'read' && st.t > hintAt() ? card(st.ans) : null; if (hc) { var q = S.proj({ x: hc.x + 0.12 * hc.b, y: 0, z: hc.z + CH * 0.42 * hc.b }, k); k.emoji(g, '👆', q[0], q[1] + 10 + Math.sin(st.t * 9) * 8, Math.min(74, W * 0.17)); }   // 正しい札を 指が さす
      }
    },
    pointer: function (k, p, type) { if (type === 'down' && k.phase === 'play') tap(k, p); },
    stop: function () { if (S) { o.faceG.forEach(function (g) { g.dispose(); }); S.stop(); } S = o = st = null; },
    result: function (k) {
      var n = st.times.length || 1, a = st.times.reduce(function (x, y) { return x + y; }, 0) / n;
      return '<b class="k">' + (a < 1.1 ? '🏆 かるたの神さま!' : a < 1.5 ? '⚡ いなずま めいじん!' : a < 2.1 ? 'かるた めいじん!' : a < 3 ? 'とっても じょうず!' : 'ぜんぶ とれたね!') + '</b><br>1まい <b>' + a.toFixed(2) + 'びょう</b> ・ れんぞく ' + st.best;
    }
  });
  function bar(g, x, y, w, h) { var r = Math.min(h / 2, w / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); }
})();

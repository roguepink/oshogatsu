/* =====================================================================
   ミニゲーム「鏡もちタワー」(ノブさん 2026-12-31「年末年始用のゲーム。簡単にできて 点数を競える。3D で」)
   左右に動く おもちを、タップで落として 積む。ずれた分だけ 次のおもちが 小さくなる。
   ぴったりは おまけ点。ぴったりが 3回つづくと おもちが 大きくもどる。外したら おしまい(最後に みかんが のる)。
   1段 10点 + ぴったり 5・10・15・20点(つづくほど 大きい)。
   高くなると 町 → 雲の上 → 星 → 月 と 景色が変わる。
   2027-01-02(ノブさん「どこで ボタンを 押したら いいのか よくわからない。1回で 簡単に できる感じに」):
     下に 大きな「タッチ」ボタン。ちょうど 上に来ると 金色に光る。落ちる所に 影。1つ目は 真上で 止まって 待つ。
     落としても 3回まで 大丈夫(❤)。
   2027-01-02 夜(ノブさん「15だと 結構 いけちゃう。30ぐらいまで、すごく高く」): 30段で 完成(おまけ 100点)。
     上へ いくほど 少しずつ 速い。右の めもりで どこまで 来たか 分かる。気球 → ひこうき → ロケット → 月。
   3D の道具は games/_3d.js、スタート画面・点数・おしまい画面は js/game-kit.js。
   ===================================================================== */
(function () {
  'use strict';
  var SEC = 180, H = 0.44, MAXN = 240, RANGE = 2.25, PERFECT = 0.2, SMALL = 0.3, GOAL = 30, LIFE = 3;
  var st = null, S = null, o = null, M, Q, V3, SC;
  var PLACE = [[5, 'おやねより たかい!'], [10, 'くもの うえ!'], [15, 'ひこうき こえた!'], [20, 'おほしさまの そら!'], [25, 'おつきさまが みえた!']];
  var SKY = [[0, ['#141b46', '#4a3f7e', '#e58a5e']], [12, ['#101a4c', '#33509a', '#8f8fd0']], [26, ['#1a3f8e', '#5aa0dc', '#dceefb']], [42, ['#0a1440', '#233f8a', '#6f8fd6']], [60, ['#04061c', '#0f1640', '#2c2f6c']], [90, ['#02020e', '#170f36', '#43225e']]];

  function build(k) {
    var G = window.IZG3, T = G.T, PI = Math.PI; S = G.stage(k, 34); o = { cy: 0, zoom: 1 }; M = new T.Matrix4(); Q = new T.Quaternion(); V3 = new T.Vector3(); SC = new T.Vector3();
    var sc = S.scene, box = function (x, y, z) { return new T.BoxGeometry(x, y, z); };
    S.light('#ffffff', '#8a7aa8', 1.75, '#fff0d8', 1.7, [3, 7, 4]);
    /* 三方(おそなえの台)と 赤いもうせんの台。おもちは 台の上だけ */
    var b = G.bag(), w = '#e0b27a', w2 = '#b57f48';
    b(box(4.6, 0.5, 4.6), '#c4281f', [0, -1.95, 0], null, null, '#7d1512'); b(box(4.75, 0.06, 4.75), '#e8463a', [0, -1.68, 0]); b(box(4.62, 0.07, 4.62), '#e8b84e', [0, -2.1, 0]);
    b(box(1.75, 1.05, 1.75), w, [0, -1.12, 0], null, null, w2); [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(function (q) { b(new T.CylinderGeometry(0.3, 0.3, 0.02, 24), '#6d4522', [q[0] * 0.88, -1.12, q[1] * 0.88], [q[1] ? PI / 2 : 0, 0, q[0] ? PI / 2 : 0]); });
    b(box(2.7, 0.1, 2.7), w, [0, -0.55, 0], null, null, w2); [[0, 1], [0, -1]].forEach(function (q) { b(box(2.7, 0.26, 0.08), '#edc592', [0, -0.42, q[1] * 1.31]); b(box(0.08, 0.26, 2.7), '#edc592', [q[1] * 1.31, -0.42, 0]); });
    b(box(2.5, 0.05, 2.5), '#ffffff', [0, -0.3, 0]); b(box(1.95, 0.04, 1.95), '#e23a2a', [0, -0.27, 0], [0, PI / 4, 0]); b(box(1.8, 0.05, 1.8), '#ffffff', [0, -0.255, 0], [0, PI / 4, 0]);
    /* 町の屋根 */
    var R = window.IZGAME._rngOf('machi'); for (var i = 0; i < 46; i++) { var a = PI * 0.93 + R() * PI * 0.66, d = 9 + R() * 19, x = Math.cos(a) * d, z = Math.sin(a) * d, hh = 1 + R() * 2.4, ww = 1.6 + R() * 1.6; b(box(ww, hh, ww), '#5a4a72', [x, hh / 2 - 6, z], [0, PI / 4, 0]); b(new T.ConeGeometry(ww * 0.98, 0.9, 4), i % 4 ? '#e9eefc' : '#cfd8f2', [x, hh - 5.55, z]); for (var j = 0; j < 2; j++) b(box(0.3, 0.34, 0.05), '#ffd98a', [x + ww * 0.36 + (j ? 0.34 : 0), hh * 0.55 - 6, z + ww * 0.36 - (j ? 0.34 : 0)], [0, PI / 4, 0]); }
    b(new T.CylinderGeometry(40, 40, 0.1, 30), '#8f9cc8', [0, -6.05, 0]); 
    for (i = 0; i < 5; i++) { b(new T.ConeGeometry(2.3 - i * 0.25, 0.85, 4), '#b8443a', [-9.6, -2.1 + i * 1.35, -7.5], null, null, '#6a2430'); b(box(1.9 - i * 0.2, 0.8, 1.9 - i * 0.2), '#e8d8c4', [-9.6, -2.85 + i * 1.35, -7.5], [0, PI / 4, 0]); } b(new T.CylinderGeometry(0.05, 0.08, 2, 6), '#e8b84e', [-9.6, 4.9, -7.5]);   // 五重塔
    /* 高い所の なかま(うしろに 浮いている)。b2 = おくゆき、l = 左右、n = 何段目の あたりで 見えるか */
    var at = function (n, b2, l) { return [-b2 * 0.707 + l * 0.707, n * H + 0.9 - 0.48 * b2, -b2 * 0.707 - l * 0.707]; }, add = function (p, geo, col, q, r, s, c2) { b(geo, col, [p[0] + q[0], p[1] + q[1], p[2] + q[2]], r, s, c2); };
    [[9, 8, -2.3, '#e8463a', '#ffd23f'], [12, 11, 3.1, '#3f86dc', '#ffffff']].forEach(function (q) { var p = at(q[0], q[1], q[2]); add(p, new T.SphereGeometry(0.95, 16, 12), q[3], [0, 0, 0], null, [1, 1.12, 1], q[4]); add(p, new T.ConeGeometry(0.5, 0.5, 12, 1, true), q[3], [0, -1.1, 0], [PI, 0, 0]); add(p, box(0.42, 0.3, 0.42), '#a8682e', [0, -1.6, 0], [0, PI / 4, 0]); });   // 気球
    var ap = at(16.5, 9, 1.9), hk = function (geo, col, x, y, z, c2) { add(ap, geo.rotateY(PI / 4), col, [(x + z) * 0.707, y, (z - x) * 0.707], null, null, c2); };   // ひこうき(左むき。x = 前うしろ)
    hk(new T.CapsuleGeometry(0.27, 1.7, 5, 12).rotateZ(PI / 2), '#ffffff', 0, 0, 0, '#c6d4ee'); hk(new T.SphereGeometry(0.2, 10, 7), '#3f86dc', -0.72, 0.16, 0); hk(box(0.55, 0.07, 2.7), '#e8463a', 0, -0.05, 0); hk(box(0.34, 0.06, 1.1), '#e8463a', 0.95, 0.06, 0); hk(box(0.36, 0.55, 0.07), '#e8463a', 0.98, 0.36, 0);
    var rp = at(23, 9, -2.3); add(rp, new T.CylinderGeometry(0.34, 0.4, 1.3, 14), '#ffffff', [0, 0, 0], null, null, '#c9d2ea'); add(rp, new T.ConeGeometry(0.34, 0.6, 14), '#e8463a', [0, 0.95, 0]); add(rp, new T.SphereGeometry(0.17, 10, 8), '#3f86dc', [0.24, 0.22, 0.24]); for (i = 0; i < 4; i++) add(rp, box(0.08, 0.5, 0.42), '#e8463a', [Math.cos(i * PI / 2) * 0.42, -0.5, Math.sin(i * PI / 2) * 0.42], [0, -i * PI / 2 + PI / 2, 0]); add(rp, new T.ConeGeometry(0.24, 0.75, 10), '#ffb02e', [0, -1.05, 0], [PI, 0, 0], null, '#ff5a1e');   // ロケット
    sc.add(b.mesh());
    /* おもち: 下のふちを 少し暗くして 重なりが見えるように */
    var mg = G.bag(); mg(G.lathe([[0, 0.02], [0.72, 0.0], [0.9, 0.05], [0.985, 0.15], [1.0, 0.24], [0.955, 0.34], [0.82, 0.42], [0.55, 0.46], [0, 0.47]], 32), '#ffffff', null, null, null, '#b7a6b4');
    var geo = mg.geo(), mat = new T.MeshPhongMaterial({ vertexColors: true, shininess: 24, specular: '#554a50' });
    o.tower = new T.InstancedMesh(geo, mat, MAXN); o.tower.frustumCulled = false; o.tower.setColorAt(0, new T.Color('#fff')); sc.add(o.tower);
    o.now = new T.Mesh(geo, new T.MeshPhongMaterial({ vertexColors: true, shininess: 24, specular: '#554a50' })); sc.add(o.now);
    o.bits = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), new T.MeshLambertMaterial({ color: '#fff6ee' }), 24); o.bits.frustumCulled = false; sc.add(o.bits); o.bitL = [];
    o.shade = new T.Mesh(new T.RingGeometry(0.93, 1, 44), new T.MeshBasicMaterial({ color: '#ffb02e', transparent: true, opacity: 0.8, depthWrite: false, side: T.DoubleSide })); o.shade.rotation.x = -PI / 2; sc.add(o.shade);   // 落ちる所の しるし
    o.kage = new T.Mesh(new T.CircleGeometry(1, 36), new T.MeshBasicMaterial({ color: '#5a1a10', transparent: true, opacity: 0.34, depthWrite: false })); o.kage.rotation.x = -PI / 2; sc.add(o.kage);   // いま 落とすと ここに 落ちる
    o.ring = new T.Mesh(new T.RingGeometry(0.86, 1, 48), new T.MeshBasicMaterial({ color: '#ffd84a', transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })); o.ring.rotation.x = -PI / 2; sc.add(o.ring);
    var mk = G.bag(); mk(new T.SphereGeometry(0.36, 20, 14), '#ff9a1f', [0, 0.3, 0], null, [1, 0.86, 1], '#e06a10'); mk(new T.CylinderGeometry(0.03, 0.04, 0.1, 6), '#4a7a2a', [0, 0.63, 0]); mk(new T.SphereGeometry(0.17, 10, 6), '#4f9a3a', [0.16, 0.66, 0], [0, 0, 0.35], [1, 0.14, 0.5]); mk(new T.SphereGeometry(0.17, 10, 6), '#5fae45', [-0.15, 0.66, 0.04], [0, 0.5, -0.35], [1, 0.14, 0.5]); o.mikan = mk.mesh({ shine: 40 }); o.mikan.visible = false; sc.add(o.mikan);
    /* 雲・星・月 */
    var cg = G.bag(); [[0, 0, 0, 1], [0.95, -0.1, 0.1, 0.72], [-0.95, -0.12, 0, 0.78], [0.4, 0.35, -0.1, 0.7], [-0.45, 0.28, 0.1, 0.62], [1.6, -0.25, 0, 0.45], [-1.6, -0.26, 0, 0.45]].forEach(function (q) { cg(new T.SphereGeometry(q[3], 9, 6), '#ffffff', [q[0], q[1], q[2]], null, [1, 0.72, 0.8], '#b9cdf0'); });
    var cl = new T.InstancedMesh(cg.geo(), new T.MeshLambertMaterial({ vertexColors: true }), 18); for (i = 0; i < 18; i++) { a = PI * 0.95 + R() * PI * 0.6; d = 10 + R() * 8; M.compose(V3.set(Math.cos(a) * d, 8.6 + R() * 5 - d * 0.5, Math.sin(a) * d), Q.setFromAxisAngle(new T.Vector3(0, 1, 0), PI / 4), SC.setScalar(0.7 + R() * 0.6)); cl.setMatrixAt(i, M); } cl.frustumCulled = false; sc.add(cl);
    var n = 340, sp = new Float32Array(n * 3); for (i = 0; i < n; i++) { a = PI * 0.8 + R() * PI * 0.9; d = 20 + R() * 12; sp[i * 3] = Math.cos(a) * d; sp[i * 3 + 1] = R() * 95 - d * 0.5; sp[i * 3 + 2] = Math.sin(a) * d; } var sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3)); o.stars = new T.Points(sg, new T.PointsMaterial({ map: G.glowTex(), color: '#fff3c8', size: 0.55, transparent: true, opacity: 0, depthWrite: false })); sc.add(o.stars);
    var moon = new T.Mesh(new T.SphereGeometry(3.6, 30, 22), new T.MeshBasicMaterial({ map: G.tex(256, 128, function (g) { g.fillStyle = '#ffe9a6'; g.fillRect(0, 0, 256, 128); g.fillStyle = 'rgba(214,170,90,.45)'; for (var i = 0; i < 30; i++) { g.beginPath(); g.ellipse(R() * 256, 14 + R() * 100, 4 + R() * 13, 3 + R() * 9, 0, 0, 6.3); g.fill(); } }) })); moon.position.set(-13, 14.2, -13); sc.add(moon);
    S.onResize = function () { cam(0); }; blank();
  }
  function blank() { st = { n: 0, L: [], x: 0, z: 0, r: 1, phase: 'idle', t: 0, combo: 0, best: 0, perf: 0, jig: 99, ringT: 9, plus: 0, life: LIFE }; for (var i = 0; i < MAXN; i++) hide(o.tower, i); o.bitL = []; for (i = 0; i < 24; i++) hide(o.bits, i); o.bits.instanceMatrix.needsUpdate = true; o.mikan.visible = false; o.zoom = 1; o.cy = 0; put(0, 0, 1.12); put(0, 0, 1); st.r = 1; st.n = 0; fresh(); cam(0); }
  function hide(m, i) { M.makeScale(0, 0, 0); m.setMatrixAt(i, M); }
  function put(x, z, r) { var i = st.L.length; if (i >= MAXN) return; st.L.push({ x: x, z: z, r: r, y: -0.23 + i * H }); o.tower.setColorAt(i, new S.T.Color(i > 1 && (i - 1) % 10 === 0 ? '#ffd76a' : i % 5 === 4 ? '#ffb9c6' : i % 5 === 1 && i > 2 ? '#d3ecb4' : '#fffaf4')); o.tower.instanceColor.needsUpdate = true; }   // 紅・草もち・10段ごとに 金のおもち
  function top() { return st.L[st.L.length - 1]; }
  function fresh() { var i = st.n, t = top(); st.axis = i % 2; st.dir = i % 4 < 2 ? 1 : -1; st.per = Math.max(1.7, 3.5 - i * 0.085) + (i === 0 ? 0.6 : 0); st.hk = 0; st.t = i < 4 ? -0.5 + i * 0.1 : 0;   /* さいしょの 5つは ゆっくり。はしで 一拍 まってから 動きだす(2027-01-02 ノブさん) */ st.x = t.x; st.z = t.z; st.y = t.y + H + 0.5; st.phase = 'move'; move(); }
  function hot() { if (st.phase !== 'move' || st.t <= 0) return false; var t = top(), d = Math.abs(st.x - t.x) + Math.abs(st.z - t.z), v = 4 * RANGE / st.per, u = (st.t / st.per) % 0.5; return d < v * (u < 0.25 ? 0.15 : 0.1); }   // いま 押すと いい
  function move() { if (st.n === 0 && st.L.length < 3 && st.t > st.per / 4) st.t = st.per / 4;   /* 1つ目は 真上で 止まって 待つ */ var t = top(), u = (Math.max(0, st.t) / st.per) % 1, w = u < 0.5 ? 1 - u * 4 : u * 4 - 3, s = st.dir * w * RANGE; if (st.axis) { st.x = t.x; st.z = t.z + s; } else { st.x = t.x + s; st.z = t.z; } }
  function bit(x, y, z, vx, vz, r) { if (o.bitL.length >= 24) o.bitL.shift(); o.bitL.push({ x: x, y: y, z: z, vx: vx, vy: 1.6 + Math.random() * 1.6, vz: vz, r: r, t: 0 }); }

  function drop(k) { k.oto('furi'); k.buzz(6); st.phase = 'fall'; st.vy = 0; st.seen = true; }
  function land(k) {
    var t = top(), dx = st.x - t.x, dz = st.z - t.z, d = Math.abs(dx) + Math.abs(dz), r = st.r - Math.max(0, d - PERFECT) * 0.3, y = t.y + H, i;
    if (r < SMALL || d >= st.r * 1.25) { st.phase = 'miss'; st.t = 0; st.vx = Math.sign(dx) * 1.6; st.vz = Math.sign(dz) * 1.6; st.vy = 1.5; k.shake(1.2); k.fx(0.5, 0.3, 'おっとっと!', '#ffb0a0', 1); st.life--; st.combo = 0; k.koe('ochita'); mark(k); return; }
    st.n++; st.jig = 0; var sp = S.proj({ x: st.x, y: y + 0.1, z: st.z }, k), sx0 = sp[0] / k.W, sy0 = sp[1] / k.H;
    k.spark(sx0, sy0 + 0.02, 8, { kind: 'dot', colors: ['#ffffff', '#fff2dc'], speed: 170, size: 5, life: 0.45, grav: 120 });   // 粉が ぱふっ
    if (d < PERFECT) {
      st.combo++; st.perf++; st.best = Math.max(st.best, st.combo); r = st.r; k.oto('mochi', st.combo); k.stop(0.05); k.buzz(st.combo >= 3 ? [20, 20, 40] : 22); k.shake(0.25); k.ripple(sx0, sy0, '255,224,120', 1.6 + Math.min(1.4, st.combo * 0.2)); k.spark(sx0, sy0, 10 + Math.min(16, st.combo * 3), { speed: 250 + st.combo * 14, size: 7 }); var p = 5 * Math.min(4, st.combo); k.add(10 + p); if (st.combo % 3 === 0 && r < 1) { r = Math.min(1, r + 0.16); k.fx(0.5, 0.285, 'おもちが ふくらんだ!', '#ffd0dc'); k.koe('fukuranda'); } else if (st.n < GOAL) { if (st.combo === 1) k.koe('pittari'); else if (st.combo === 5) k.koe('sugoi'); }
      put(t.x, t.z, r); k.fx(0.5, 0.36, 'ぴったり!' + (st.combo > 1 ? ' ×' + st.combo : ''), '#ffe05a', 1); k.fx(0.5, 0.42, '+' + (10 + p), '#ffffff'); st.ringT = 0; o.ring.position.set(t.x, y + 0.08, t.z); o.ringR = r; if (st.combo >= 3) k.flash('255,220,110', 0.7);
    } else {
      st.combo = 0; k.oto('mochi', 0); k.buzz(12); k.add(10); put(t.x + dx / 2, t.z + dz / 2, r); k.fx(0.5, 0.42, '+10', '#ffe9b0');
      for (i = 0; i < Math.min(6, 2 + Math.round(d * 5)); i++) { var a = (Math.random() - 0.5) * 1.6, sx = st.axis ? Math.sin(a) : Math.sign(dx) * Math.cos(a), sz = st.axis ? Math.sign(dz) * Math.cos(a) : Math.sin(a); bit(t.x + dx / 2 + sx * st.r * 0.95, y + 0.2, t.z + dz / 2 + sz * st.r * 0.95, sx * (1.2 + Math.random()), sz * (1.2 + Math.random()), Math.min(0.24, 0.07 + d * 0.2) * (0.7 + Math.random() * 0.6)); }
    }
    st.r = r; mark(k); if (st.n >= GOAL) { k.add(100); k.fx(0.5, 0.24, 'かんせい! +100', '#ffe05a', 1); k.flash('255,220,110', 1.2); k.oto('gold'); k.koe('kansei', 0.5); finish(); return; }
    PLACE.forEach(function (q) { if (q[0] === st.n) { k.koe('takai'); k.fx(0.5, 0.24, q[1], '#bfe6ff', 1); k.flash('160,210,255', 1); } });
    if (st.L.length >= MAXN - 1) { finish(); return; } fresh();
  }
  function mark(k) { k.combo(st.n + ' / ' + GOAL + '　' + '❤️❤️❤️'.slice(0, st.life * 2) + '🤍🤍🤍'.slice(0, (LIFE - st.life) * 2)); }
  function finish() { var t = top(); st.phase = 'mikan'; st.t = 0; o.mikan.visible = true; o.mikan.position.set(t.x, t.y + H + 5, t.z); o.mikan.scale.setScalar(Math.max(0.6, Math.min(1.25, st.r * 1.3))); }

  function cam(dt) {
    var t = top(), end = st.phase === 'mikan' || st.phase === 'end', tall = t.y + 2.2, want = t.y, z = 1;
    if (end) { var u = Math.min(1, Math.max(0, st.t - 0.15) / 1.3); u = u * u * (3 - 2 * u); z = 1 + u * Math.max(0, Math.min(5.5, tall / 9.2) - 0.45); want = t.y - u * Math.max(0, t.y / 2 - 0.4); }
    o.zoom = z; o.cy += (want - o.cy) * (dt ? Math.min(1, dt * (end ? 9 : 4.5)) : 1);
    var d = S.fit(4.5, 7.2) * z, c = S.camera, sh = o.sh || 0; c.position.set(d * 0.62 + sh, o.cy + 0.5 + d * 0.42, d * 0.62); c.lookAt(sh, o.cy + 0.1, 0);
    var h = st.n * 3.1, i = 0; while (i < SKY.length - 2 && h > SKY[i + 1][0]) i++; o.h = o.h == null ? 0 : o.h + (h - o.h) * (dt ? Math.min(1, dt * 1.5) : 1); h = o.h; i = 0; while (i < SKY.length - 2 && h > SKY[i + 1][0]) i++;
    S.sky(SKY[i][1], SKY[i + 1][1], Math.max(0, Math.min(1, (h - SKY[i][0]) / (SKY[i + 1][0] - SKY[i][0])))); o.stars.material.opacity = Math.max(0, Math.min(1, (h - 36) / 14)) + (h < 14 ? 0.35 * (1 - h / 14) : 0);
  }
  function pose(dt) {
    st.jig += dt; st.ringT += dt; var i, L = st.L, n = L.length, w = Math.exp(-st.jig * 4.6) * Math.cos(st.jig * 22) * 1.35;
    for (i = Math.max(0, n - 26); i < n; i++) { var q = L[i], e = w * 0.2 * Math.max(0, 1 - (n - 1 - i) / 9); M.makeScale(q.r * (1 + e), 1 - e * 1.3, q.r * (1 + e)); M.setPosition(q.x + w * 0.012 * (i % 2 ? 1 : -1), q.y, q.z); o.tower.setMatrixAt(i, M); }   // 上のほうだけ ぷるんと ゆれる(下は もう 動かない)
    if (n < 28) for (; i < n; i++); o.tower.count = n; o.tower.instanceMatrix.needsUpdate = true;
    o.now.visible = st.phase === 'move' || st.phase === 'fall' || st.phase === 'miss'; o.now.position.set(st.x, st.y, st.z); o.now.scale.set(st.r, st.phase === 'fall' ? 1.12 : 1, st.r); if (st.phase !== 'miss') o.now.rotation.set(0, 0, 0);
    var t = top(); o.shade.visible = st.phase === 'move'; o.shade.position.set(t.x, t.y + H + 0.05, t.z); o.shade.scale.setScalar(st.r * (o.hot ? 1.12 : 1)); o.shade.material.color.set(o.hot ? '#ffffff' : '#ffb02e'); o.now.material.emissive.set(o.hot ? '#6a4a00' : '#000000');
    var od = Math.abs(st.x - t.x) + Math.abs(st.z - t.z); o.kage.visible = (st.phase === 'move' || st.phase === 'fall') && od < st.r * 1.25; o.kage.position.set(st.x, t.y + H + 0.04, st.z); o.kage.scale.setScalar(st.r * 0.97);
    o.ring.material.opacity = Math.max(0, 1 - st.ringT * 1.9); o.ring.visible = st.ringT < 0.55; o.ring.scale.setScalar((o.ringR || 1) * (1 + st.ringT * 2.4));
    for (i = 0; i < 24; i++) { var p = o.bitL[i]; if (!p || p.t > 2) { hide(o.bits, i); continue; } p.t += dt; p.vy -= 13 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; M.makeScale(p.r, p.r * 0.8, p.r); M.setPosition(p.x, p.y, p.z); o.bits.setMatrixAt(i, M); } o.bits.instanceMatrix.needsUpdate = true;
  }

  /* 右の めもり: 下が おうち、上が お月さま。いまの 高さに おもち */
  function memori(k, g, W, H2) {
    var x = W - 22, y0 = H2 * 0.66, y1 = H2 * 0.17, u = Math.min(1, (st.mm = (st.mm || 0) + (st.n - (st.mm || 0)) * 0.12) / GOAL), y = y0 + (y1 - y0) * u;
    g.globalAlpha = 1; g.lineCap = 'round'; g.strokeStyle = 'rgba(20,12,40,.45)'; g.lineWidth = 12; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke(); g.strokeStyle = '#ffd23f'; g.lineWidth = 7; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y); g.stroke();
    g.fillStyle = '#ffffff'; k.emoji(g, '🌕', x, y1 - 17, 27); k.emoji(g, '🏠', x, y0 + 17, 23); g.fillStyle = '#b7a6b4'; g.beginPath(); g.ellipse(x, y + 2, 14, 8, 0, 0, 6.3); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, y, 14, 8, 0, 0, 6.3); g.fill();
  }

  window.IZGAME.register({
    id: 'mochi', title: '🍡 鏡もちタワー', sec: SEC,
    maxScore: function () { var s = GOAL * 10 + 100; for (var i = 1; i <= GOAL; i++) s += 5 * Math.min(4, i); return s; },
    intro: function () {
      return '<style>.izm{background:linear-gradient(#2a2f6e,#e58a5e)!important}.izm u{position:absolute;left:50%;width:120px;height:34px;margin-left:-60px;border-radius:50%/60%;background:linear-gradient(#fff,#e9dcd6);box-shadow:0 3px 0 #b7a6b4}.izm .d{position:absolute;left:50%;top:132px;width:150px;height:12px;margin-left:-75px;background:#e0b27a;border-radius:4px;box-shadow:0 5px 0 #b57f48}.izm .n{top:22px;animation:izmn 2.8s infinite}@keyframes izmn{0%{transform:translateX(-120px)}44%,52%{transform:none}62%,92%{transform:translateY(25px)}97%{transform:translateY(25px);opacity:1}100%{transform:translateY(25px);opacity:0}}.izm .t{position:absolute;left:50%;bottom:6px;width:54px;height:54px;margin-left:-27px;border-radius:50%;background:#8f3f3a;box-shadow:0 4px 0 #5a2420,0 0 0 5px rgba(20,8,16,.6);animation:izmt 2.8s infinite}@keyframes izmt{0%,40%{background:#8f3f3a}44%,60%{background:#ffd23f;box-shadow:0 2px 0 #d98a00,0 0 0 6px #fff3b0,0 0 24px 9px #ffd23f;transform:scale(1.12)}68%,100%{background:#8f3f3a}}.izm .izd-y{top:80%}</style>' +
        '<div class="izd izm"><span class="d"></span><u style="top:102px"></u><u style="top:75px"></u><u class="n"></u><span class="t"></span><span class="izd-y">👆</span><span class="izd-o" style="left:50%;margin-left:-58px;top:12px;font-size:26px;color:#ffe27a">ぴったり!</span></div><p class="izd-t">ひかったら タッチ!</p><p class="izd-s">30だん! おつきさままで つもう</p>';
    },
    hoshi: function () { return st.n >= 20 ? 3 : st.n >= 10 ? 2 : 1; },
    init: function (k) { build(k); pose(0); },
    resize: function (k) { if (S) S.resize(k); },
    start: function (k) { o.h = 0; blank(); st.play = 1; pose(0); mark(k); if (window.__izgDebug) window.__izgDebug.mochi = st; },
    update: function (k, dt) {
      if (st.phase !== 'fall') st.t += dt;
      o.hot = hot(); if (st.phase === 'move') { move(); if (o.hot && !st.hk) { st.hk = 1; k.oto('ima'); } else if (!o.hot) st.hk = 0; }
      else if (st.phase === 'fall') { st.vy += 34 * dt; st.y -= st.vy * dt; if (st.y <= top().y + H) { st.y = top().y + H; land(k); } }
      else if (st.phase === 'miss') { st.vy -= 14 * dt; st.x += st.vx * dt; st.z += st.vz * dt; st.y += st.vy * dt; o.now.rotation.x += st.vz * dt * 1.6; o.now.rotation.z -= st.vx * dt * 1.6; if (st.t > 0.95) { if (st.life > 0) fresh(); else finish(); } }
      else if (st.phase === 'mikan') { var y = top().y + H - 0.03, u = Math.min(1, st.t / 0.55); o.mikan.position.y = y + (1 - u * u) * 5; if (u >= 1 && !st.done) { st.done = 1; st.jig = 0; k.shake(0.5); k.fx(0.5, 0.2, 'できあがり! ' + st.n + 'だん', '#ffe05a', 1); } if (st.t > 2.5) { st.phase = 'end'; k.end(); return; } }
      if (k.t > SEC - 4 && (st.phase === 'move' || st.phase === 'fall')) finish();
      o.sh = Math.sin(k.t * 80) * k._shake * 0.05; pose(dt); cam(dt);
    },
    draw: function (k, g, W, H2) {
      g.clearRect(-20, -20, W + 40, H2 + 40); if (!S) return; S.render();
      if (k.phase === 'play' && (st.phase === 'move' || st.phase === 'fall' || st.phase === 'miss')) { var u = Math.max(0, st.t) / st.per % 0.5; k.botan(g, W, H2, st.phase === 'move' ? (o.hot ? 1 : u < 0.25 ? u * 4 : 0) : 0, o.hot, k.t); }
      if (k.phase === 'play') memori(k, g, W, H2);
    },
    idle: function (k, dt) { pose(dt); cam(dt); },
    pointer: function (k, p, type) { if (type === 'down' && k.phase === 'play' && st.phase === 'move' && st.t > 0.12) drop(k); },
    key: function (k, key) { if ((key === ' ' || key === 'Enter') && st.phase === 'move' && st.t > 0.12) drop(k); },
    stop: function () { if (S) S.stop(); S = o = null; },
    result: function () { var n = st.n; return (n >= GOAL ? '🏆 おつきさまに とどいた!' : n >= 20 ? 'おほしさまの そらまで きたよ!' : n >= 10 ? 'くもの うえまで きたよ!' : n >= 5 ? 'おやねより たかい!' : 'かわいい かがみもち!') + '<br>' + n + 'だん ・ ぴったり ' + st.perf + 'かい'; }
  });
})();

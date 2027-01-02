/* =====================================================================
   音(お正月 ゲーム大会)。効果音は その場で作る(WebAudio)。音楽は bgm/<名前>.m4a(Flow Music で作った 歌なしの曲)。
   ・開いただけでは 鳴らない。さわった あとだけ。画面を閉じた・ほかのアプリに行った時は 止まる。
   ・右上の 🔊 で 消せる(音楽も いっしょに・覚えておく)。
   ・スマホの小さなスピーカーは 低い音(200Hz より下)が ほとんど出ない → 太鼓・鐘には かならず 上の音を 重ねる。
   ・★ パチパチ音を 出さない 工夫(ノブさん 2027-01-02「後ろで パチパチ ちっちゃな音が 鳴っている」):
     1) 効果音は 先に 1本の音に 作っておいて(yaku) 鳴らすだけ。遊んでいる時に その場で 計算しない(スマホの 音の係が 間に合わないと プチッと 切れる)。
     2) 出口で 大きさを おさえる(フタ)。声・曲・効果音が 重なっても 1を こえて 割れない。  3) 曲の 弦を はじく音の 高い所は 作る時に やわらげてある。
   window.OTO = { on, set(bool), ui(name), game(id, what, n), fx(name, a, b), bgm(name | null), duck(大きさ, 秒) }
   ===================================================================== */
(function () {
  'use strict';
  var AC = window.AudioContext || window.webkitAudioContext, OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, ac = null, out = null, wet = null, mus = null, hakari = null, on = true, NO = /[?&#]oto=0/.test(location.href);
  try { on = localStorage.getItem('oshogatsu-oto') !== '0'; } catch (e) {}
  function ctx() {
    if (!AC || NO) return null;
    if (yakiC) return yakiC;   // 先に 作っている 途中
    if (!ac) {
      try {
        ac = new AC({ latencyHint: 0.015 }); var cp = ac.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; cp.attack.value = 0.003; cp.release.value = 0.16;   // たくさん重なっても 割れないように
        var ms = ac.createGain(), sh = ac.createWaveShaper(), cu = new Float32Array(2049), q, v; ms.gain.value = 0.72 / 2;   // フタ: 0.7 までは そのまま・その上は なだらかに 0.97 で 止まる(±2 まで うけとめる)
        for (q = 0; q < 2049; q++) { v = Math.abs(q / 1024 - 1) * 2; cu[q] = (q < 1024 ? -1 : 1) * (v < 0.7 ? v : 0.7 + 0.27 * (1 - Math.exp(-(v - 0.7) / 0.27))); } sh.curve = cu; cp.connect(ms); ms.connect(sh); sh.connect(ac.destination);
        out = ac.createGain(); out.gain.value = 0.62; out.connect(cp); mus = ac.createGain(); mus.gain.value = 0; mus.connect(cp);
      } catch (e) { ac = null; return null; }
    }
    if (ac.state !== 'running' && !document.hidden) { try { var p = ac.resume(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
    return ac;
  }
  /* ---------- 効果音を 先に 作る。1つずつ 順番に・同じ物は 1回だけ ---------- */
  var yakiC = null, YAKI = {}, machi = [], yaiteru = false, IR = null;
  function hibiki(c) {   // ひびき(広い和室)
    if (!IR || IR.sampleRate !== c.sampleRate) { var n = Math.floor(c.sampleRate * 1.3), i, d; IR = c.createBuffer(1, n, c.sampleRate); d = IR.getChannelData(0); for (i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
    return IR;
  }
  function ugokasu(o, c, kara) {   // 音の注文 o を c の上で 組み立てる(kara: 長さを はかるだけ)
    var w0 = wet, o0 = out, b0 = bus, on0 = on; yakiC = c; on = true; hakari = kara ? { t: 0 } : null;
    try {
      if (!kara) { out = c.createGain(); out.connect(c.destination); var cv = c.createConvolver(); cv.buffer = hibiki(c); wet = c.createGain(); wet.gain.value = 0.16; wet.connect(cv); cv.connect(out); bus = c.createGain(); bus.gain.value = BIG[o.n] || 2; bus.connect(out); }
      o.f(o.x, o.y); return kara ? hakari.t : 0;
    } finally { yakiC = null; hakari = null; wet = w0; out = o0; bus = b0; on = on0; }
  }
  function yaku(o, isogi) {
    var k = o.k, y = YAKI[k]; if (y) return y; y = YAKI[k] = { b: null, cb: null };
    (isogi ? machi.unshift.bind(machi) : machi.push.bind(machi))([o, y]); if (!yaiteru) tsugi(); return y;
  }
  function tsugi() {
    var m = machi.shift(); if (!m || !ac) { yaiteru = false; return; } yaiteru = true;
    var o = m[0], y = m[1], sr = ac.sampleRate, L, c;
    function sumi(b) { if (b) { y.b = kiru(b); if (y.cb) y.cb(); } else delete YAKI[o.k]; y.cb = null; setTimeout(tsugi, 12); }
    try { L = ugokasu(o, ac, true); c = new OAC(1, Math.ceil(Math.max(0.1, L) * sr), sr); ugokasu(o, c, false); c.oncomplete = function (e) { sumi(e.renderedBuffer); }; var p = c.startRendering(); if (p && p.catch) p.catch(function () { sumi(null); }); } catch (e) { sumi(null); }
  }
  function kiru(b) {   // うしろの 聞こえない所を 切って、なめらかに 終わらせる
    var d = b.getChannelData(0), n = d.length, f = Math.floor(b.sampleRate * 0.02), i; while (n > f * 2 && Math.abs(d[n - 1]) < 0.0015) n--; n = Math.min(d.length, n + f);
    var r = ac.createBuffer(1, n, b.sampleRate), q = r.getChannelData(0); for (i = 0; i < n; i++) q[i] = d[i] * Math.min(1, (n - i) / f); return r;
  }
  function narasu(list, name, x, y) {
    if (!list[name] || !on || !ctx()) return; var o = chumon(list, name, x, y), t0 = ac.currentTime, s = yaku(o, true);
    function go() { if (!on || ac.currentTime - t0 > 0.18) return; var n = ac.createBufferSource(); n.buffer = s.b; n.connect(out); n.start(); }   // 間に合わなかった 古い音は 鳴らさない
    if (s.b) go(); else s.cb = go;
    if (name === 'slap') [0, 1, 2, 3].forEach(function (q) { if (q < 3 || x >= 13) yaku(chumon(list, name, x + 1, q)); });   // つぎの れんぞくの 分も 作っておく
  }
  var UE = { slap: 9, pick: 9, mochi: 11 };   // これより 上は 同じ音
  function chumon(list, name, x, y) { if (x > UE[name]) x = UE[name]; if (!y) y = null; return { n: name, k: name + ':' + (x == null ? '' : x) + ':' + (y == null ? '' : y), f: list[name], x: x, y: y }; }
  /* ゲームごとに よく使う音を 始まる前に 作っておく([名前, 1つ目の数…]) */
  function junbi(g) {
    var A = { home: [], hyosho: [], joya: ['ima', 'hazumi', ['kane', 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]], tako: ['biri', ['pick', 0, 1, 2, 3, 4, 5, 6, 7, 8, 9]], mochi: ['ima', 'furi', 'ochi', ['mochi', 0, 1, 2, 3, 4, 5, 6]], karuta: ['flip', 'reveal', 'hint', 'fly', 'miss', 'sweep', 'gold', 'hazumi', ['slap', 1], ['pile', 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14], ['deal', 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]] }[g]; if (!A || !ac || !OAC) return;
    if (g !== 'home' && g !== 'hyosho') A = ['touch', 'yoi', 'hajime', 'fin', 'owari', ['count', 0, 1, 2, 3, 4, 5]].concat(A);
    machi = machi.filter(function (m) { if (m[1].cb) return true; delete YAKI[m[0].k]; return false; }); var k = Object.keys(YAKI); if (k.length > 70) k.forEach(function (q) { if (YAKI[q].b) delete YAKI[q]; });   // ためすぎない
    A.forEach(function (a) { if (typeof a === 'string') yaku(chumon(FX, a)); else a.slice(1).forEach(function (x) { yaku(chumon(FX, a[0], x)); }); });
  }
  /* さいしょに さわった時に 音の じゅんび(iPhone は さわった時しか 始められない) */
  function wake() { if (on && ctx() && want && !now) bgm(want); }
  document.addEventListener('visibilitychange', function () { if (!ac) return; try { if (document.hidden) ac.suspend(); else if (on) ac.resume(); } catch (e) {} });
  ['pointerdown', 'touchend', 'keydown'].forEach(function (t) { window.addEventListener(t, wake, { passive: true, capture: true }); });

  /* 1つの音: 形(type)・高さ(f → f2)・長さ・大きさ・いつ(秒あと) */
  function tone(type, f, f2, dur, vol, at, att, rev) {   // rev: ひびきを つける(0〜1)
    var c = ctx(); if (!c || !on) return;
    if (hakari) { hakari.t = Math.max(hakari.t, (at || 0) + dur + 0.06 + (rev ? 0.9 : 0)); return; }
    var t = c.currentTime + (at || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2 && f2 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (att || 0.008)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus || out); if (rev) send(g, rev); o.start(t); o.stop(t + dur + 0.05);
  }
  /* 音ごとの 大きさ。2027-01-02 に 1つずつ 測って そろえた(音楽より はっきり 前に出る・割れない)。数は tools/oto.py で 測り直せる */
  var bus = null, BIG = { yoi: 4, hajime: 3, touch: 6, deal: 6, flip: 6, reveal: 5, hint: 5, slap: 4, fly: 7, pile: 7, miss: 3.6, sweep: 6, gold: 1.5, fin: 1.3, hazumi: 4, furi: 12, mochi: 3.4, pick: 4, biri: 3.6, count: 7, ima: 2.6, tap: 6, back: 5, go: 2.4, next: 2.4, rank: 2.4, drum: 1.6, win: 1.8, taiko: 2.6, kane: 1, ochi: 1, owari: 1 };
  function play(list, name, x, y) { if (OAC) return narasu(list, name, x, y); if (!list[name] || !ctx()) return; bus = ac.createGain(); bus.gain.value = BIG[name] || 2; bus.connect(out); wet = ac.createGain(); try { list[name](x, y); } finally { bus = null; } }   // うしろ: 先に作れない 古いスマホ(ひびき 無し)
  function send(g, v) { var w = (yakiC || ac).createGain(); w.gain.value = v * (bus ? bus.gain.value : 1); g.connect(w); w.connect(wet); }
  var nbuf = null;
  function noise(dur, vol, at, f, q, f2, rev) {   // しゃっ・どん の 元(ざらざらした音)
    var c = ctx(); if (!c || !on) return;
    if (hakari) { hakari.t = Math.max(hakari.t, (at || 0) + dur + 0.06 + (rev ? 0.9 : 0)); return; }
    if (!nbuf) { nbuf = c.createBuffer(1, c.sampleRate, c.sampleRate); var d = nbuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    var t = c.currentTime + (at || 0), s = c.createBufferSource(), g = c.createGain(), fl = c.createBiquadFilter();
    s.buffer = nbuf; fl.type = 'bandpass'; fl.frequency.setValueAtTime(f || 1200, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur); fl.Q.value = q || 0.8;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(bus || out); if (rev) send(g, rev); s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.05);
  }
  function bell(pow) {   // 除夜の鐘: 木が当たる「コッ」+ いろいろな高さの音が ずれて うなりながら 長く のびる
    var v = 0.1 + 0.34 * pow, L = 1.2 + 3.2 * pow;
    [[98, 1, 1], [165, 0.7, 0.9], [233, 0.85, 0.85], [234.6, 0.6, 0.85], [329, 0.5, 0.62], [330.8, 0.4, 0.62], [466, 0.34, 0.42], [622, 0.22, 0.28], [881, 0.13, 0.18], [1246, 0.07, 0.1]].forEach(function (p) { tone('sine', p[0], p[0] * 0.997, L * p[2], v * p[1], 0, 0.006, 0.7); });
    tone('triangle', 410, 190, 0.07, v * 0.9, 0, 0.002); noise(0.06, v * 0.9, 0, 900, 0.8);
    if (pow > 0.95) [1480, 1976, 2637].forEach(function (f, i) { tone('sine', f, f, 0.9, 0.035, 0.05 + i * 0.07, 0.01, 1); });
  }
  function chime(notes, step, vol, type) { notes.forEach(function (f, i) { tone(type || 'triangle', f, f, 0.28, vol || 0.22, i * (step || 0.08)); tone('sine', f * 2, f * 2, 0.2, (vol || 0.22) * 0.3, i * (step || 0.08)); }); }

  var UI = {
    tap: function () { tone('triangle', 660, 880, 0.07, 0.16); },
    go: function () { chime([523, 659, 784], 0.07, 0.2); },
    back: function () { tone('triangle', 520, 390, 0.09, 0.13); },
    next: function () { chime([587, 784], 0.09, 0.2); },                 // つぎの人へ
    rank: function () { tone('triangle', 784, 784, 0.16, 0.2); noise(0.05, 0.12, 0, 3000, 1); },   // 順位が 1つ 出る
    drum: function () { for (var i = 0; i < 14; i++) noise(0.05, 0.1 + i * 0.012, i * 0.07, 260, 1.2); },   // 発表の前の ドロロロ
    win: function () { chime([523, 659, 784, 1047], 0.12, 0.26); chime([1047, 1319, 1568], 0.1, 0.16, 'sine'); tone('triangle', 131, 131, 0.9, 0.2, 0.36); noise(0.5, 0.1, 0.4, 5000, 0.6); },   // 優勝
    taiko: function () { don(1); },       // どん
  };
  function don(v, at) { at = at || 0; tone('sine', 170, 62, 0.34, 0.5 * v, at, 0.004, 0.4); tone('triangle', 340, 128, 0.16, 0.3 * v, at, 0.003); noise(0.05, 0.34 * v, at, 420, 0.9); noise(0.018, 0.2 * v, at, 2400, 0.8); }   // 和太鼓
  function chon(v, at) { at = at || 0; tone('square', 1650, 1560, 0.045, 0.09 * v, at, 0.001, 0.9); tone('triangle', 2480, 2380, 0.07, 0.22 * v, at, 0.001, 0.9); noise(0.02, 0.24 * v, at, 3600, 1.4); }   // 拍子木(チョン)
  /* 取るたびに 1つずつ 上がる 和の音階(ヨナ抜き) */
  var SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5, 1568, 1760, 2093];
  function note(i) { return SCALE[Math.max(0, Math.min(SCALE.length - 1, i))]; }
  function koto(f, v, at, L) { tone('triangle', f * 1.012, f, L || 0.5, v, at || 0, 0.002, 0.6); tone('sine', f * 2, f * 2, (L || 0.5) * 0.5, v * 0.35, at || 0, 0.002, 0.6); tone('sawtooth', f * 3, f * 3, 0.03, v * 0.18, at || 0, 0.001); }
  var FX = {
    ima: function () { koto(1318.5, 0.1, 0, 0.16); koto(1760, 0.07, 0.03, 0.2); },   // いま!(ボタンが 光った)
    hazumi: function () { tone('triangle', 520, 780, 0.06, 0.12); noise(0.02, 0.08, 0, 2600, 1.5); },   // 札が ぴょん
    yoi: function () { chon(0.8); chon(0.5, 0.42); chon(0.35, 0.62); },                       // よーい
    hajime: function () { don(1.1); chon(1, 0.0); koto(784, 0.14, 0.02); koto(1046, 0.14, 0.08); },   // はじめ!
    touch: function () { noise(0.016, 0.1, 0, 2200, 1.2); tone('sine', 420, 300, 0.035, 0.09, 0, 0.001); },   // 指が ふれた
    count: function (i) { koto(note(2 + (i || 0) % 6), 0.07, 0, 0.14); },                     // 点が 上がっていく
    /* かるた */
    deal: function (i) { noise(0.05, 0.16, 0, 2600 + (i || 0) * 90, 1.1, 1200); tone('triangle', 260, 170, 0.045, 0.12, 0, 0.001); },   // 札を 1枚 置く
    flip: function () { noise(0.13, 0.12, 0, 900, 0.9, 3800); },
    reveal: function () { chon(0.55); koto(880, 0.08, 0.01, 0.3); },                          // 読み札が めくれた
    hint: function () { koto(1175, 0.07, 0, 0.25); koto(1568, 0.06, 0.07, 0.25); },
    slap: function (streak, tier) {                                                          // パァンッ!(畳を はたく)+ 上がっていく琴
      noise(0.028, 0.75, 0, 3200, 0.5); noise(0.11, 0.5, 0.002, 1150, 0.6, 520, 0.5); tone('triangle', 330, 120, 0.11, 0.42, 0, 0.001); tone('sine', 190, 70, 0.2, 0.4, 0, 0.002);
      var n = Math.min(8, (streak || 1) - 1); koto(note(n), 0.2, 0.05); koto(note(n + 2), 0.16, 0.11);
      if (tier >= 2) koto(note(n + 4 > 10 ? 10 : n + 4), 0.15, 0.17, 0.7); if (tier >= 3) { don(0.6, 0.02); [1568, 2093, 2637].forEach(function (f, i) { tone('sine', f, f, 0.5, 0.05, 0.2 + i * 0.05, 0.004, 1); }); }
    },
    fly: function () { noise(0.2, 0.13, 0, 700, 0.8, 3000); },
    pile: function (i) { noise(0.03, 0.2, 0, 1900, 1); tone('triangle', 300 + (i || 0) * 14, 210, 0.05, 0.16, 0, 0.001); },
    miss: function () { tone('square', 150, 98, 0.2, 0.13); tone('triangle', 233, 165, 0.24, 0.24, 0.02); noise(0.06, 0.3, 0, 500, 0.8); },   // お手つき
    sweep: function () { noise(0.42, 0.24, 0, 500, 0.7, 3600, 0.4); },
    gold: function () { don(0.9); don(0.9, 0.2); chon(0.8, 0.4); [784, 988, 1175, 1568].forEach(function (f, i) { koto(f, 0.12, 0.4 + i * 0.05, 0.7); }); },
    fin: function () { for (var i = 0; i < 9; i++) koto(SCALE[i], 0.13, i * 0.045, 0.8); don(1, 0.42); chon(1, 0.42); },
    /* ほかの3つ */
    kane: function (n) { if (n > 0) bell(n / 9); else { noise(0.22, 0.14, 0, 900, 0.5); tone('sine', 300, 120, 0.2, 0.06); } },   // 除夜の鐘
    ochi: function () { tone('sine', 600, 140, 0.45, 0.16); don(0.7, 0.42); },   // おっとっと(落ちた)
    owari: function () { chime([784, 988, 1175], 0.1, 0.2); },
    furi: function () { noise(0.14, 0.14, 0, 380, 0.8, 1500); },                              // 鐘つきの木を 引く・おもちを はなす
    mochi: function (n) { tone('sine', 300, 120, 0.14, 0.42, 0, 0.003); tone('triangle', 520, 210, 0.09, 0.22, 0, 0.002); tone('sine', 150, 300, 0.09, 0.16, 0.09, 0.01); noise(0.04, 0.2, 0, 700, 0.7); if (n > 0) { koto(note(n - 1), 0.19, 0.03); koto(note(n + 1), 0.15, 0.09); if (n > 2) koto(note(n + 3), 0.13, 0.15, 0.7); } },
    pick: function (n, big) { var i = Math.min(9, n || 0); koto(note(i), 0.19, 0, 0.35); noise(0.03, 0.12, 0, 4200, 1); if (big) { koto(note(i + 2), 0.16, 0.05, 0.5); koto(note(i + 4), 0.13, 0.1, 0.6); } },
    biri: function () { tone('sawtooth', 240, 62, 0.3, 0.2); noise(0.26, 0.3, 0, 2600, 0.6); noise(0.12, 0.22, 0.08, 4200, 0.6); don(0.6); }
  };

  /* ---------- 音楽(くり返し)。前後に 0.12秒の のりしろが ついた ファイル → loopStart・loopEnd で 切れ目なく 回る ---------- */
  var LEN = { home: 41.3237, karuta: 57.5823, joya: 42.6344, tako: 60, mochi: 48, hyosho: 40 }, PAD = 0.12, VOL = { home: 0.5, karuta: 0.62, joya: 0.62, tako: 0.55, mochi: 0.55, hyosho: 0.62 };
  var want = null, now = null, bufs = {}, order = [], src = null;
  function decode(name) {
    if (bufs[name]) return Promise.resolve(bufs[name]);
    return fetch('bgm/' + name + '.m4a').then(function (r) { if (!r.ok) throw new Error('bgm'); return r.arrayBuffer(); }).then(function (a) { return new Promise(function (ok, ng) { ac.decodeAudioData(a, ok, ng); }); }).then(function (b) {
      bufs[name] = b; order.push(name); if (order.length > 2) { var k = order[0] === now ? 1 : 0; delete bufs[order.splice(k, 1)[0]]; } return b;   // 覚えておくのは 2曲まで(スマホの記憶を 使いすぎない)
    });
  }
  function halt(sec) { if (!src) return; var s = src; src = null; now = null; try { s.g.gain.cancelScheduledValues(ac.currentTime); s.g.gain.setTargetAtTime(0, ac.currentTime, (sec || 0.5) / 4); s.n.stop(ac.currentTime + (sec || 0.5) + 0.2); } catch (e) {} }
  function bgm(name) {
    if (on && ac && !NO && name) try { junbi(name); } catch (e) {}
    want = name || null; if (!LEN[name]) { halt(0.6); return; }
    if (!on || now === name || !ac || NO) return;   // まだ 1回も さわっていない → wake() で 始まる
    decode(name).then(function (b) {
      if (want !== name || now === name || !on) return; halt(0.5);
      var n = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime; n.buffer = b; n.loop = true; n.loopStart = PAD; n.loopEnd = Math.min(b.duration, PAD + LEN[name]);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(VOL[name], t + 0.5); mus.gain.value = 1; n.connect(g); g.connect(mus); n.start(t + 0.02, PAD); src = { n: n, g: g }; now = name;
    }).catch(function () {});   // 音楽が 読めなくても ゲームは 動く
  }
  function duck(v, sec) { if (!ac || !mus || !src) return; var t = ac.currentTime; try { mus.gain.cancelScheduledValues(t); mus.gain.setTargetAtTime(v, t, 0.015); mus.gain.setTargetAtTime(1, t + (sec || 0.2), 0.12); } catch (e) {} }   // 大きい音の時だけ 音楽を 少し下げる

  /* ---------- 声(読み上げ・ほめる・説明)。koe/koe2.m4a の 1本に 全部つないである。表の数は [はじまり, 長さ](秒) ---------- */
  /*KOE*/var KOE = {"c0":[0.1,0.721],"c1":[0.941,0.888],"c2":[1.949,0.888],"c3":[2.958,0.593],"c4":[3.671,0.717],"c5":[4.508,0.746],"c6":[5.374,0.536],"c7":[6.03,0.542],"c8":[6.692,0.794],"c9":[7.606,0.794],"c10":[8.519,0.904],"c11":[9.543,0.921],"c12":[10.585,0.543],"c13":[11.247,0.525],"c14":[11.892,0.452],"c16":[12.464,0.457],"c17":[13.041,0.694],"c18":[13.855,0.826],"c19":[14.801,0.749],"c20":[15.67,0.513],"c21":[16.302,0.665],"c22":[17.088,0.842],"c23":[18.05,0.594],"yoi":[18.764,0.835],"hajime":[19.719,0.647],"h0":[20.486,1.308],"h1":[21.914,0.993],"h2":[23.027,0.778],"h3":[23.925,0.812],"omigoto":[24.858,0.91],"miss":[25.888,0.817],"saigo":[26.824,1.432],"i_karuta":[28.376,1.786],"i_joya":[30.282,2.027],"i_tako":[32.429,4.633],"i_mochi":[37.182,3.011],"owari":[40.313,2.334],"tsugi":[42.767,1.288],"kekka":[44.175,0.933],"yusho":[45.228,1.529],"ochita":[46.877,1.75],"pittari":[48.748,0.816],"biri":[49.684,1.178],"sorotta":[50.981,1.418],"t_joya":[52.52,1.065],"t_tako":[53.705,1.77],"t_mochi":[55.594,1.274],"t_karuta":[56.988,1.342],"iioto":[58.45,0.984],"oshii":[59.554,0.944],"kansei":[60.618,1.873],"fukuranda":[62.611,1.869],"takai":[64.6,1.048],"ato10":[65.768,1.082],"sugoi":[66.97,1.47],"shinkiroku":[68.56,0.929],"taikai":[69.608,2.031]};/*KOE*/
  var vb = null, vp = null, vs = null, vwant = null;
  function koeLoad() { if (vb) return Promise.resolve(vb); if (vp) return vp; if (!ctx()) return Promise.reject(); return (vp = fetch('koe/koe2.m4a').then(function (r) { if (!r.ok) throw new Error('koe'); return r.arrayBuffer(); }).then(function (a) { return new Promise(function (ok, ng) { ac.decodeAudioData(a, ok, ng); }); }).then(function (b) { vb = b; return b; }, function (e) { vp = null; throw e; })); }
  function koe(id, at) {   // 声は いつも 1人分だけ(前の声は 止める)。間に合わなかった 古い声は 言わない
    var K = KOE[id]; damare(); if (!K || !on || !ctx()) return; var tk = vwant = {}, t0 = ac.currentTime + (at || 0);
    koeLoad().then(function (b) { if (vwant !== tk || !on || ac.currentTime > t0 + 0.5) return; var n = ac.createBufferSource(), g = ac.createGain(), t = Math.max(ac.currentTime, t0); n.buffer = b; g.gain.value = 1.5; n.connect(g); g.connect(out); n.start(t, K[0], K[1]); vs = { n: n, g: g }; duck(0.38, K[1] + (t - ac.currentTime)); }).catch(function () {});
  }
  function damare() { vwant = null; if (!vs) return; var s = vs; vs = null; try { s.g.gain.setTargetAtTime(0, ac.currentTime, 0.015); s.n.stop(ac.currentTime + 0.08); } catch (e) {} }

  var GAME = {
    joya: function (what, n) { if (what === 'add') { if (n > 0) duck(n >= 7 ? 0.25 : 0.5, 0.9); play(FX, 'kane', n); } },
    tako: function () {},      // 取った音は ゲームの中で fx('pick') を 呼ぶ
    mochi: function (what, n) { if (what === 'shake' && n > 1 && n < 1.5) play(FX, 'ochi'); },   // おっとっと(落ちた)
    karuta: function () {}
  };
  window.OTO = {
    get on() { return on; },
    _hakaru: function (k, name, x, y) { return new Promise(function (ok) { ctx(); var s = yaku(chumon(k === 'ui' ? UI : FX, name, x, y), true); if (s.b) ok(s.b); else s.cb = function () { ok(s.b); }; }); },   // 大きさを はかる道具(tools/oto.py)用
    set: function (v) { on = !!v; try { localStorage.setItem('oshogatsu-oto', on ? '1' : '0'); } catch (e) {} if (on) { ctx(); UI.tap(); if (want) bgm(want); } else { halt(0.2); damare(); } },
    fx: function (name, x, y) { try { if (on) play(FX, name, x, y); } catch (e) {} },
    koe: function (id, at) { try { koe(id, at); } catch (e) {} }, damare: function () { damare(); }, koeLoad: function () { try { koeLoad().catch(function () {}); } catch (e) {} }, koeNagasa: function (id) { return KOE[id] ? KOE[id][1] : 0; },
    bgm: function (name) { try { bgm(name); } catch (e) {} }, duck: function (v, s) { duck(v, s); }, get now() { return now; },
    ui: function (name) { try { if (on) play(UI, name); } catch (e) {} },
    game: function (id, what, n) {
      try {
        if (what === 'start') return;
        if (what === 'end') return play(FX, 'owari');
        if (GAME[id]) GAME[id](what, n);
      } catch (e) {}
    }
  };
})();

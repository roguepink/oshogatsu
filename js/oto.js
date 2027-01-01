/* =====================================================================
   音(お正月 ゲーム大会)。効果音は その場で作る(WebAudio)。音楽は bgm/<名前>.m4a(Flow Music で作った 歌なしの曲)。
   ・開いただけでは 鳴らない。さわった あとだけ。画面を閉じた・ほかのアプリに行った時は 止まる。
   ・右上の 🔊 で 消せる(音楽も いっしょに・覚えておく)。
   ・スマホの小さなスピーカーは 低い音(200Hz より下)が ほとんど出ない → 太鼓・鐘には かならず 上の音を 重ねる。
   window.OTO = { on, set(bool), ui(name), game(id, what, n), fx(name, a, b), bgm(name | null), duck(大きさ, 秒) }
   ===================================================================== */
(function () {
  'use strict';
  var AC = window.AudioContext || window.webkitAudioContext, ac = null, out = null, wet = null, mus = null, on = true, NO = /[?&#]oto=0/.test(location.href);
  try { on = localStorage.getItem('oshogatsu-oto') !== '0'; } catch (e) {}
  function ctx() {
    if (!AC || NO) return null;
    if (!ac) {
      try {
        ac = new AC(); var cp = ac.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; cp.attack.value = 0.003; cp.release.value = 0.16; cp.connect(ac.destination);   // たくさん重なっても 割れないように
        out = ac.createGain(); out.gain.value = 0.62; out.connect(cp); mus = ac.createGain(); mus.gain.value = 0; mus.connect(cp);
        var n = Math.floor(ac.sampleRate * 1.3), ir = ac.createBuffer(2, n, ac.sampleRate); for (var ch = 0; ch < 2; ch++) { var d = ir.getChannelData(ch); for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }   // ひびき(広い和室)
        var cv = ac.createConvolver(); cv.buffer = ir; wet = ac.createGain(); wet.gain.value = 0.16; wet.connect(cv); cv.connect(out);
      } catch (e) { ac = null; return null; }
    }
    if (ac.state !== 'running' && !document.hidden) { try { var p = ac.resume(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
    return ac;
  }
  /* さいしょに さわった時に 音の じゅんび(iPhone は さわった時しか 始められない) */
  function wake() { if (on && ctx() && want && !now) bgm(want); }
  document.addEventListener('visibilitychange', function () { if (!ac) return; try { if (document.hidden) ac.suspend(); else if (on) ac.resume(); } catch (e) {} });
  ['pointerdown', 'touchend', 'keydown'].forEach(function (t) { window.addEventListener(t, wake, { passive: true, capture: true }); });

  /* 1つの音: 形(type)・高さ(f → f2)・長さ・大きさ・いつ(秒あと) */
  function tone(type, f, f2, dur, vol, at, att, rev) {   // rev: ひびきを つける(0〜1)
    var c = ctx(); if (!c || !on) return;
    var t = c.currentTime + (at || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2 && f2 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (att || 0.008)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); if (rev) send(g, rev); o.start(t); o.stop(t + dur + 0.05);
  }
  function send(g, v) { var w = ac.createGain(); w.gain.value = v; g.connect(w); w.connect(wet); }
  var nbuf = null;
  function noise(dur, vol, at, f, q, f2, rev) {   // しゃっ・どん の 元(ざらざらした音)
    var c = ctx(); if (!c || !on) return;
    if (!nbuf) { nbuf = c.createBuffer(1, c.sampleRate, c.sampleRate); var d = nbuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    var t = c.currentTime + (at || 0), s = c.createBufferSource(), g = c.createGain(), fl = c.createBiquadFilter();
    s.buffer = nbuf; fl.type = 'bandpass'; fl.frequency.setValueAtTime(f || 1200, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur); fl.Q.value = q || 0.8;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(out); if (rev) send(g, rev); s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.05);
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
    hazumi: function () { tone('triangle', 520, 780, 0.06, 0.12); noise(0.02, 0.08, 0, 2600, 1.5); }   // 軽く さわった
  };
  function don(v, at) { at = at || 0; tone('sine', 170, 62, 0.34, 0.5 * v, at, 0.004, 0.4); tone('triangle', 340, 128, 0.16, 0.3 * v, at, 0.003); noise(0.05, 0.34 * v, at, 420, 0.9); noise(0.018, 0.2 * v, at, 2400, 0.8); }   // 和太鼓
  function chon(v, at) { at = at || 0; tone('square', 1650, 1560, 0.045, 0.09 * v, at, 0.001, 0.9); tone('triangle', 2480, 2380, 0.07, 0.22 * v, at, 0.001, 0.9); noise(0.02, 0.24 * v, at, 3600, 1.4); }   // 拍子木(チョン)
  /* 取るたびに 1つずつ 上がる 和の音階(ヨナ抜き) */
  var SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5, 1568, 1760, 2093];
  function note(i) { return SCALE[Math.max(0, Math.min(SCALE.length - 1, i))]; }
  function koto(f, v, at, L) { tone('triangle', f * 1.012, f, L || 0.5, v, at || 0, 0.002, 0.6); tone('sine', f * 2, f * 2, (L || 0.5) * 0.5, v * 0.35, at || 0, 0.002, 0.6); tone('sawtooth', f * 3, f * 3, 0.03, v * 0.18, at || 0, 0.001); }
  var FX = {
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
    want = name || null; if (!LEN[name]) { halt(0.6); return; }
    if (!on || now === name || !ac || NO) return;   // まだ 1回も さわっていない → wake() で 始まる
    decode(name).then(function (b) {
      if (want !== name || now === name || !on) return; halt(0.5);
      var n = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime; n.buffer = b; n.loop = true; n.loopStart = PAD; n.loopEnd = Math.min(b.duration, PAD + LEN[name]);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(VOL[name], t + 0.5); mus.gain.value = 1; n.connect(g); g.connect(mus); n.start(t + 0.02, PAD); src = { n: n, g: g }; now = name;
    }).catch(function () {});   // 音楽が 読めなくても ゲームは 動く
  }
  function duck(v, sec) { if (!ac || !mus || !src) return; var t = ac.currentTime; try { mus.gain.cancelScheduledValues(t); mus.gain.setTargetAtTime(v, t, 0.015); mus.gain.setTargetAtTime(1, t + (sec || 0.2), 0.12); } catch (e) {} }   // 大きい音の時だけ 音楽を 少し下げる

  var GAME = {
    joya: function (what, n) { if (what === 'add') { if (n > 0) { duck(n >= 7 ? 0.25 : 0.5, 0.9); bell(n / 9); } else { noise(0.22, 0.14, 0, 900, 0.5); tone('sine', 300, 120, 0.2, 0.06); } } },
    tako: function () {},      // 取った音は ゲームの中で fx('pick') を 呼ぶ
    mochi: function (what, n) { if (what === 'shake' && n > 1 && n < 1.5) { tone('sine', 600, 140, 0.45, 0.16); don(0.7, 0.42); } },   // おっとっと(落ちた)
    karuta: function () {}
  };
  window.OTO = { on, set(bool), ui(name), game(id, what, n), fx(name, a, b), bgm(name | null), duck(大きさ, 秒) }
   ===================================================================== */
(function () {
  'use strict';
  var AC = window.AudioContext || window.webkitAudioContext, ac = null, out = null, wet = null, mus = null, on = true, NO = /[?&#]oto=0/.test(location.href);
  try { on = localStorage.getItem('oshogatsu-oto') !== '0'; } catch (e) {}
  function ctx() {
    if (!AC || NO) return null;
    if (!ac) {
      try {
        ac = new AC(); var cp = ac.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; cp.attack.value = 0.003; cp.release.value = 0.16; cp.connect(ac.destination);   // たくさん重なっても 割れないように
        out = ac.createGain(); out.gain.value = 0.62; out.connect(cp); mus = ac.createGain(); mus.gain.value = 0; mus.connect(cp);
        var n = Math.floor(ac.sampleRate * 1.3), ir = ac.createBuffer(2, n, ac.sampleRate); for (var ch = 0; ch < 2; ch++) { var d = ir.getChannelData(ch); for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }   // ひびき(広い和室)
        var cv = ac.createConvolver(); cv.buffer = ir; wet = ac.createGain(); wet.gain.value = 0.16; wet.connect(cv); cv.connect(out);
      } catch (e) { ac = null; return null; }
    }
    if (ac.state !== 'running' && !document.hidden) { try { var p = ac.resume(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
    return ac;
  }
  /* さいしょに さわった時に 音の じゅんび(iPhone は さわった時しか 始められない) */
  function wake() { if (on && ctx() && want && !now) bgm(want); }
  document.addEventListener('visibilitychange', function () { if (!ac) return; try { if (document.hidden) ac.suspend(); else if (on) ac.resume(); } catch (e) {} });
  ['pointerdown', 'touchend', 'keydown'].forEach(function (t) { window.addEventListener(t, wake, { passive: true, capture: true }); });

  /* 1つの音: 形(type)・高さ(f → f2)・長さ・大きさ・いつ(秒あと) */
  function tone(type, f, f2, dur, vol, at, att, rev) {   // rev: ひびきを つける(0〜1)
    var c = ctx(); if (!c || !on) return;
    var t = c.currentTime + (at || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2 && f2 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (att || 0.008)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); if (rev) send(g, rev); o.start(t); o.stop(t + dur + 0.05);
  }
  function send(g, v) { var w = ac.createGain(); w.gain.value = v; g.connect(w); w.connect(wet); }
  var nbuf = null;
  function noise(dur, vol, at, f, q, f2, rev) {   // しゃっ・どん の 元(ざらざらした音)
    var c = ctx(); if (!c || !on) return;
    if (!nbuf) { nbuf = c.createBuffer(1, c.sampleRate, c.sampleRate); var d = nbuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    var t = c.currentTime + (at || 0), s = c.createBufferSource(), g = c.createGain(), fl = c.createBiquadFilter();
    s.buffer = nbuf; fl.type = 'bandpass'; fl.frequency.setValueAtTime(f || 1200, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur); fl.Q.value = q || 0.8;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(out); if (rev) send(g, rev); s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.05);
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
    hazumi: function () { tone('triangle', 520, 780, 0.06, 0.12); noise(0.02, 0.08, 0, 2600, 1.5); }   // 軽く さわった
  };
  function don(v, at) { at = at || 0; tone('sine', 170, 62, 0.34, 0.5 * v, at, 0.004, 0.4); tone('triangle', 340, 128, 0.16, 0.3 * v, at, 0.003); noise(0.05, 0.34 * v, at, 420, 0.9); noise(0.018, 0.2 * v, at, 2400, 0.8); }   // 和太鼓
  function chon(v, at) { at = at || 0; tone('square', 1650, 1560, 0.045, 0.09 * v, at, 0.001, 0.9); tone('triangle', 2480, 2380, 0.07, 0.22 * v, at, 0.001, 0.9); noise(0.02, 0.24 * v, at, 3600, 1.4); }   // 拍子木(チョン)
  /* 取るたびに 1つずつ 上がる 和の音階(ヨナ抜き) */
  var SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5, 1568, 1760, 2093];
  function note(i) { return SCALE[Math.max(0, Math.min(SCALE.length - 1, i))]; }
  function koto(f, v, at, L) { tone('triangle', f * 1.012, f, L || 0.5, v, at || 0, 0.002, 0.6); tone('sine', f * 2, f * 2, (L || 0.5) * 0.5, v * 0.35, at || 0, 0.002, 0.6); tone('sawtooth', f * 3, f * 3, 0.03, v * 0.18, at || 0, 0.001); }
  var FX = {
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
    want = name || null; if (!LEN[name]) { halt(0.6); return; }
    if (!on || now === name || !ac || NO) return;   // まだ 1回も さわっていない → wake() で 始まる
    decode(name).then(function (b) {
      if (want !== name || now === name || !on) return; halt(0.5);
      var n = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime; n.buffer = b; n.loop = true; n.loopStart = PAD; n.loopEnd = Math.min(b.duration, PAD + LEN[name]);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(VOL[name], t + 0.5); mus.gain.value = 1; n.connect(g); g.connect(mus); n.start(t + 0.02, PAD); src = { n: n, g: g }; now = name;
    }).catch(function () {});   // 音楽が 読めなくても ゲームは 動く
  }
  function duck(v, sec) { if (!ac || !mus || !src) return; var t = ac.currentTime; try { mus.gain.cancelScheduledValues(t); mus.gain.setTargetAtTime(v, t, 0.015); mus.gain.setTargetAtTime(1, t + (sec || 0.2), 0.12); } catch (e) {} }   // 大きい音の時だけ 音楽を 少し下げる

  var GAME = {
    joya: function (what, n) {
      if (what === 'add') { if (n > 0) bell(n / 9); else { noise(0.22, 0.14, 0, 900, 0.5); tone('sine', 300, 120, 0.2, 0.06); } }
    },
    tako: function (what, n) {
      if (what !== 'add') return;
      if (n < 0) { tone('sawtooth', 220, 60, 0.32, 0.22); noise(0.3, 0.25, 0, 2400, 0.6); }
      else if (n >= 50) chime([659, 784, 988, 1319], 0.07, 0.24);
      else tone('triangle', n >= 30 ? 988 : n >= 20 ? 784 : 659, n >= 30 ? 1319 : n >= 20 ? 988 : 784, 0.14, 0.2);
    },
    mochi: function (what, n) {
      if (what === 'add') { tone('sine', 240, 110, 0.16, 0.45); noise(0.05, 0.12, 0, 400, 0.8); if (n > 10) chime([784 + (n - 15) * 12, 1047 + (n - 15) * 16], 0.07, 0.18); }
      else if (what === 'shake' && n > 1 && n < 1.5) { tone('sine', 600, 140, 0.45, 0.16); tone('sine', 110, 50, 0.3, 0.4, 0.42); }   // おっとっと(落ちた)
    }
  };
  window.OTO = {
    get on() { return on; },
    set: function (v) { on = !!v; try { localStorage.setItem('oshogatsu-oto', on ? '1' : '0'); } catch (e) {} if (on) { ctx(); UI.tap(); if (want) bgm(want); } else halt(0.2); },
    fx: function (name, x, y) { try { if (on && FX[name] && ctx()) FX[name](x, y); } catch (e) {} },
    bgm: function (name) { try { bgm(name); } catch (e) {} }, duck: function (v, s) { duck(v, s); }, get now() { return now; },
    ui: function (name) { try { if (UI[name]) UI[name](); } catch (e) {} },
    game: function (id, what, n) {
      try {
        if (what === 'start') return;
        if (what === 'end') return chime([784, 988, 1175], 0.1, 0.2);
        if (GAME[id]) GAME[id](what, n);
      } catch (e) {}
    }
  };
})();

/* =====================================================================
   音(お正月 ゲーム大会)。音のファイルは使わず、その場で作る(WebAudio)。
   ・開いただけでは 鳴らない。さわった あとだけ。
   ・右上の 🔊 で 消せる(覚えておく)。
   window.OTO = { on, set(bool), ui(name), game(id, what, n) }
   ===================================================================== */
(function () {
  'use strict';
  var AC = window.AudioContext || window.webkitAudioContext, ac = null, out = null, on = true, NO = /[?&#]oto=0/.test(location.href);
  try { on = localStorage.getItem('oshogatsu-oto') !== '0'; } catch (e) {}
  function ctx() {
    if (!AC || NO) return null;
    if (!ac) { try { ac = new AC(); out = ac.createGain(); out.gain.value = 0.5; out.connect(ac.destination); } catch (e) { ac = null; return null; } }
    if (ac.state === 'suspended') { try { ac.resume(); } catch (e) {} }
    return ac;
  }
  /* さいしょに さわった時に 音の じゅんび(iPhone は さわった時しか 始められない) */
  function wake() { if (on) ctx(); }
  ['pointerdown', 'touchend', 'keydown'].forEach(function (t) { window.addEventListener(t, wake, { passive: true, capture: true }); });

  /* 1つの音: 形(type)・高さ(f → f2)・長さ・大きさ・いつ(秒あと) */
  function tone(type, f, f2, dur, vol, at, att) {
    var c = ctx(); if (!c || !on) return;
    var t = c.currentTime + (at || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2 && f2 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (att || 0.008)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
  }
  var nbuf = null;
  function noise(dur, vol, at, f, q) {   // しゃっ・どん の 元(ざらざらした音)
    var c = ctx(); if (!c || !on) return;
    if (!nbuf) { nbuf = c.createBuffer(1, c.sampleRate, c.sampleRate); var d = nbuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    var t = c.currentTime + (at || 0), s = c.createBufferSource(), g = c.createGain(), fl = c.createBiquadFilter();
    s.buffer = nbuf; fl.type = 'bandpass'; fl.frequency.value = f || 1200; fl.Q.value = q || 0.8;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(out); s.start(t); s.stop(t + dur + 0.05);
  }
  function bell(pow) {   // 除夜の鐘: 低い音を 重ねて 長く のばす
    var v = 0.12 + 0.5 * pow, L = 1.6 + 2.6 * pow;
    tone('sine', 98, 96, L, v, 0, 0.012); tone('sine', 147, 146, L * 0.8, v * 0.55, 0, 0.012); tone('sine', 196.5, 195, L * 0.7, v * 0.4, 0, 0.012);
    tone('sine', 262, 259, L * 0.45, v * 0.22, 0, 0.01); tone('triangle', 392, 388, 0.5, v * 0.12, 0, 0.005); noise(0.09, v * 0.5, 0, 500, 0.7);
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
    taiko: function () { tone('sine', 150, 55, 0.32, 0.6); noise(0.07, 0.3, 0, 180, 1); }       // どん
  };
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
    set: function (v) { on = !!v; try { localStorage.setItem('oshogatsu-oto', on ? '1' : '0'); } catch (e) {} if (on) { ctx(); UI.tap(); } },
    ui: function (name) { try { if (UI[name]) UI[name](); } catch (e) {} },
    game: function (id, what, n) {
      try {
        if (what === 'start') return UI.taiko();
        if (what === 'end') return chime([784, 988, 1175], 0.1, 0.2);
        if (GAME[id]) GAME[id](what, n);
      } catch (e) {}
    }
  };
})();

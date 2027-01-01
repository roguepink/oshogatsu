/* =====================================================================
   お正月 ゲーム大会 — 画面と 大会の進め方(2027-01-01 ノブさん
   「3つのゲームを ひとまとめに。お正月に集まった時に 点数を競い合う。基本は 一人ずつ」)
   2027-01-02 かるた早取りを 足して 4つに。音楽(OTO.bgm)も 入れた

   ・みんなで大会: 名前を入れる → ゲームごとに 1人ずつ 順番に遊ぶ(スマホを回す)→ ゲームごとの順位で
     「お年玉ポイント」(1位100・2位70・3位50・4位40・5位30・6位20・7位10・8位5)→ さいごのゲームは 2倍(切れる)
     → 合計で 表彰式。みんな 同じ並び(seed)で遊ぶので 公平。
     かるただけは 1人ずつ ちがう並び(見ていた人が 札の場所を 覚えられるため)。
   ・ひとりで遊ぶ: 4つのゲームを 好きに遊ぶ。自分の最高を 覚える。
   ・記録は このスマホの中だけ(localStorage)。どこにも 送らない。
   ・古い iPhone でも動くように、昔ながらの書き方(var・function)だけ。
   ===================================================================== */
(function () {
  'use strict';
  var KEY = 'oshogatsu-v1', URL_ = 'https://roguepink.github.io/oshogatsu/';
  var PTS = [100, 70, 50, 40, 30, 20, 10, 5], MAXP = 8, MINP = 2;
  var FACE = ['🎍', '🐑', '🍊', '🗻', '🌸', '🍡', '🔔', '🐟', '🌅', '🎏', '🍵', '🐶', '🐱', '⭐'];
  var IRO = ['#ffd5cf', '#cfeedd', '#ffe3b8', '#d3e4fb', '#ffd6ea', '#e6dbfb', '#fff0a8', '#cdeff0'];
  var GAMES = [
    { id: 'joya', name: '除夜の鐘', how: 'ボタンが ひかったら タッチ!', unit: '点', meijin: '鐘つき名人', mijika: '鐘' },
    { id: 'tako', name: '初夢だこ', how: 'たこを うごかして あつめよう!', unit: '点', meijin: 'たこあげ名人', mijika: 'たこ' },
    { id: 'mochi', name: '鏡もちタワー', how: 'ボタンが ひかったら おとして つもう!', unit: '点', meijin: 'もちつみ名人', mijika: 'もち' },
    { id: 'karuta', name: 'かるた早取り', how: 'おなじ えを タッチ!', unit: '点', meijin: 'かるた名人', mijika: 'かるた' }
  ];
  function gdef(id) { for (var i = 0; i < GAMES.length; i++) if (GAMES[i].id === id) return GAMES[i]; return GAMES[0]; }

  /* ---------------- 絵(SVG) ---------------- */
  var KAO = function (x, y, s) { s = s || 1; return '<circle cx="' + (x - 7 * s) + '" cy="' + y + '" r="' + 2.3 * s + '" fill="#3d2b22"/><circle cx="' + (x + 7 * s) + '" cy="' + y + '" r="' + 2.3 * s + '" fill="#3d2b22"/><path d="M' + (x - 3.4 * s) + ' ' + (y + 3.6 * s) + 'q' + 3.4 * s + ' ' + 3.6 * s + ' ' + 6.8 * s + ' 0" fill="none" stroke="#3d2b22" stroke-width="' + 1.6 * s + '" stroke-linecap="round"/><ellipse cx="' + (x - 12.5 * s) + '" cy="' + (y + 4 * s) + '" rx="' + 3.6 * s + '" ry="' + 2.2 * s + '" fill="#ff9d9d" opacity=".75"/><ellipse cx="' + (x + 12.5 * s) + '" cy="' + (y + 4 * s) + '" rx="' + 3.6 * s + '" ry="' + 2.2 * s + '" fill="#ff9d9d" opacity=".75"/>'; };
  var ICON = {
    joya: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="#24305e"/><circle cx="14" cy="14" r="1.6" fill="#fff"/><circle cx="50" cy="11" r="1.3" fill="#fff"/><circle cx="54" cy="30" r="1.1" fill="#fff"/><circle cx="9" cy="34" r="1.2" fill="#fff"/><path d="M27 14q5-6 10 0" fill="none" stroke="#c98a12" stroke-width="3" stroke-linecap="round"/><path d="M17 46q0-30 15-32 15 2 15 32z" fill="#63ad95"/><path d="M17.6 38h28.8" stroke="#f3b73b" stroke-width="3"/><rect x="13" y="44" width="38" height="7" rx="3.5" fill="#3f7a66"/>' + KAO(32, 29, 0.95) + '</svg>',
    tako: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="#8fd0f2"/><ellipse cx="14" cy="47" rx="11" ry="5" fill="#fff"/><ellipse cx="50" cy="17" rx="9" ry="4" fill="#fff" opacity=".9"/><path d="M34 44q-8 6-2 10t-3 8" fill="none" stroke="#d8392b" stroke-width="2.4" stroke-linecap="round"/><path d="M34 6 54 26 34 48 14 26z" fill="#fffaf0" stroke="#d8392b" stroke-width="3" stroke-linejoin="round"/><path d="M34 6v42M14 26h40" stroke="#f0c9b6" stroke-width="1.4"/>' + KAO(34, 25, 0.95) + '</svg>',
    mochi: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="#ffe1dc"/><path d="M16 56l3-10h26l3 10z" fill="#e4bd84"/><rect x="13" y="43" width="38" height="5" rx="2" fill="#f0d3a2"/><ellipse cx="32" cy="38" rx="19" ry="9" fill="#fff" stroke="#ead9c4" stroke-width="1.2"/><ellipse cx="32" cy="27" rx="14" ry="8" fill="#fff" stroke="#ead9c4" stroke-width="1.2"/><circle cx="32" cy="15" r="6.5" fill="#f7941d"/><path d="M32 9q4-5 8-2-3 4-8 2z" fill="#2f7d5c"/>' + KAO(32, 26, 0.8) + '</svg>',
    karuta: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="#c9302a"/><g fill="#f3b73b" opacity=".55"><circle cx="11" cy="18" r="1.6"/><circle cx="53" cy="15" r="1.6"/><circle cx="55" cy="47" r="1.4"/></g><g transform="rotate(-15 24 36)"><rect x="9" y="17" width="25" height="35" rx="3.5" fill="#1f6b4a"/><rect x="11" y="19" width="21" height="31" rx="2.5" fill="#fffaf0"/><path d="M12 42l7-12q2.5-2.5 5 0l7 12z" fill="#5b8fd0"/><path d="M16.8 34l2.2-4q2.5-2.5 5 0l2.2 4-2.4 1.6-2.3-1.8-2.3 1.800z" fill="#fff"/></g><g transform="rotate(11 42 32)"><rect x="28" y="12" width="27" height="38" rx="3.5" fill="#1f6b4a"/><rect x="30" y="14" width="23" height="34" rx="2.5" fill="#fffaf0"/><circle cx="41.5" cy="33" r="10" fill="#f7941d"/><path d="M41.5 23.500q4-5 8.5-2.5-3 4.5-8.5 2.500z" fill="#2f7d5c"/>' + KAO(41.5, 33, 0.62) + '</g></svg>'
  };
  var HERO = '<svg class="e" viewBox="0 0 360 236" role="img" aria-label="鏡もち・除夜の鐘・たこ の絵"><defs><linearGradient id="hs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9c9"/><stop offset=".62" stop-color="#ffd0b0"/><stop offset="1" stop-color="#ffb59a"/></linearGradient><clipPath id="hc"><rect width="360" height="236" rx="26"/></clipPath></defs><g clip-path="url(#hc)"><rect width="360" height="236" fill="url(#hs)"/>' +
    '<circle cx="180" cy="128" r="76" fill="#ef4b35"/><circle cx="180" cy="128" r="92" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="6" stroke-dasharray="2 16" stroke-linecap="round"/>' +
    '<path d="M-10 236 96 132q10-9 20 0l34 34 26-22q8-6 16 0l178 92z" fill="#6f95cf"/><path d="M75 153 96 132q10-9 20 0l21 21-12 8-10-9-9 10-11-9z" fill="#fff"/>' +
    '<g fill="#fff" opacity=".92"><rect x="16" y="34" width="74" height="16" rx="8"/><rect x="40" y="46" width="70" height="14" rx="7"/><rect x="262" y="150" width="80" height="16" rx="8"/><rect x="240" y="162" width="62" height="14" rx="7"/></g>' +
    '<g fill="#f3b73b"><rect x="26" y="38" width="44" height="5" rx="2.5" opacity=".7"/><rect x="272" y="154" width="48" height="5" rx="2.5" opacity=".7"/></g>' +
    /* たこ */
    '<path d="M288 106q-16 14-4 26t-8 24q-10 10-2 22" fill="none" stroke="#d8392b" stroke-width="3" stroke-linecap="round"/><path d="M279 131l-9-3 4 9zM281 157l-10 1 7 7z" fill="#f3b73b"/>' +
    '<path d="M292 22 330 62 292 108 254 62z" fill="#fffaf0" stroke="#d8392b" stroke-width="5" stroke-linejoin="round"/><path d="M292 22v86M254 62h76" stroke="#f3cdbb" stroke-width="2"/><circle cx="292" cy="40" r="6" fill="#ef4b35"/>' + KAO(292, 62, 1.5) +
    /* 鐘 */
    '<path d="M52 92q12-14 24 0" fill="none" stroke="#c98a12" stroke-width="6" stroke-linecap="round"/><path d="M30 176q0-76 34-82 34 6 34 82z" fill="#63ad95"/><path d="M31 156h66" stroke="#f3b73b" stroke-width="6"/><path d="M38 118h52" stroke="#8fcdb8" stroke-width="3" stroke-linecap="round"/><rect x="22" y="172" width="84" height="15" rx="7.5" fill="#3f7a66"/>' + KAO(64, 136, 1.55) +
    '<g fill="none" stroke="#f3b73b" stroke-width="4" stroke-linecap="round"><path d="M112 118q9 12 0 26"/><path d="M123 108q15 22 0 46"/></g>' +
    /* 鏡もち */
    '<path d="M124 236l10-34h92l10 34z" fill="#e4bd84"/><rect x="116" y="192" width="128" height="14" rx="5" fill="#f0d3a2" stroke="#d5a566" stroke-width="2"/><path d="M180 206l-24 16h48z" fill="#fffaf0" stroke="#d8392b" stroke-width="2"/>' +
    '<ellipse cx="180" cy="172" rx="62" ry="28" fill="#fff" stroke="#ead9c4" stroke-width="2.5"/><ellipse cx="180" cy="136" rx="45" ry="24" fill="#fff" stroke="#ead9c4" stroke-width="2.5"/><circle cx="180" cy="100" r="19" fill="#f7941d"/><circle cx="174" cy="94" r="4.5" fill="#ffc46b"/><path d="M180 82q12-15 25-6-9 12-25 6z" fill="#2f7d5c"/>' + KAO(180, 134, 2) +
    '</g></svg>';

  /* ---------------- 保存 ---------------- */
  var DB = { names: [], solo: {}, taikai: null, rireki: [], double: true };
  try { var raw = JSON.parse(localStorage.getItem(KEY) || 'null'); if (raw && typeof raw === 'object') for (var q in raw) DB[q] = raw[q]; } catch (e) {}
  if (!DB.solo || typeof DB.solo !== 'object') DB.solo = {}; if (!(DB.rireki instanceof Array)) DB.rireki = []; if (!(DB.names instanceof Array)) DB.names = [];
  function save() { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) {} }

  /* ---------------- 道具 ---------------- */
  var app = document.getElementById('app'), scr = 'home', timers = [];
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function koe(id, at) { if (window.OTO && window.OTO.koe) window.OTO.koe(id, at); }   // 声(イレブンラボ。ノブさん 2027-01-02「使えるとこは どんどん使って」)
  function oto(n) { if (window.OTO) window.OTO.ui(n); }
  function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
  function show(name, html) {
    timers.forEach(clearTimeout); timers = []; stopKami(); if (window.OTO && window.OTO.damare) window.OTO.damare(); scr = name; music(name);
    app.innerHTML = '<div class="obi"></div>' + html; window.scrollTo(0, 0);
  }
  /* 音楽: 開いただけでは 鳴らさない(さいしょの画面は 静か)。ボタンを おして 進んだら 鳴る */
  var susunda = false;
  function music(name) { if (!window.OTO || !window.OTO.bgm) return; if (name !== 'home') susunda = true; window.OTO.bgm(!susunda ? null : name === 'final' ? 'hyosho' : 'home'); }
  function on(sel, fn) { var L = app.querySelectorAll(sel); for (var i = 0; i < L.length; i++) L[i].addEventListener('click', fn); }
  function topBar(back, title) {
    return '<div class="top"><button class="mini" data-back>' + (back || '‹ もどる') + '</button>' + (title ? '<b style="color:#8a6a50">' + title + '</b>' : '') + otoBtn() + '</div>';
  }
  function otoBtn() { return '<button class="mini" data-oto aria-label="音の 入・切">' + (window.OTO && window.OTO.on ? '🔊 音あり' : '🔇 音なし') + '</button>'; }
  function wireOto() { on('[data-oto]', function () { if (!window.OTO) return; window.OTO.set(!window.OTO.on); this.textContent = window.OTO.on ? '🔊 音あり' : '🔇 音なし'; }); }
  var toastT = 0;
  function toast(s) { var o = document.getElementById('oshirase'); if (o) o.remove(); o = document.createElement('div'); o.id = 'oshirase'; o.textContent = s; document.body.appendChild(o); clearTimeout(toastT); toastT = setTimeout(function () { o.remove(); }, 2600); }
  function maru(p, cls) { return '<span class="maru ' + (cls || '') + '" style="background:' + p.iro + '">' + p.kao + '</span>'; }
  function medal(r) { return r === 1 ? '🥇' : r === 2 ? '🥈' : r === 3 ? '🥉' : ''; }

  /* ---------------- 点数と順位 ---------------- */
  function ranks(sc) {   // 点の高い順。同じ点は 同じ順位(1位・1位・3位…)
    return sc.map(function (s) { if (s == null) return null; var r = 1; sc.forEach(function (x) { if (x != null && x > s) r++; }); return r; });
  }
  function bai(t, gi) { return t.double && t.games.length > 1 && gi === t.games.length - 1 ? 2 : 1; }
  function gameDone(t, gi) { var sc = t.scores[t.games[gi]] || []; for (var i = 0; i < t.players.length; i++) if (sc[i] == null) return false; return true; }
  function gamePts(t, gi) {   // そのゲームの お年玉ポイント(全員 終わってから)
    var sc = t.scores[t.games[gi]] || [], r = ranks(t.players.map(function (p, i) { return sc[i]; })), m = bai(t, gi);
    return r.map(function (x) { return x == null ? 0 : (PTS[x - 1] || 0) * m; });
  }
  function totals(t, upto) { var T = t.players.map(function () { return 0; }); for (var gi = 0; gi <= upto && gi < t.games.length; gi++) if (gameDone(t, gi)) gamePts(t, gi).forEach(function (p, i) { T[i] += p; }); return T; }
  function who(t) { return (t.gi + t.pi) % t.players.length; }   // 今の番の人(ゲームごとに 先頭が 1人ずつ ずれる)
  function orderOf(t, gi) { var L = []; for (var i = 0; i < t.players.length; i++) L.push((gi + i) % t.players.length); return L; }

  /* ================= ホーム ================= */
  /* 立体の部品を 先に読んでおく(1つ目のゲームが すぐ始まる)。読めないスマホ(古い機種)には、ホームで 先に知らせる */
  var no3d = false, yomi = false;
  function sakiyomi() {
    if (yomi || !window.IZGAME) return; yomi = true;
    setTimeout(function () {
      window.IZGAME.load('joya').then(function () { window.IZGAME.load('tako'); window.IZGAME.load('mochi'); window.IZGAME.load('karuta'); ['img/karuta.webp', 'img/byobu.webp'].forEach(function (u) { new Image().src = u; }); }, function (e) {
        if (navigator.onLine === false && !(e && e.no3d)) { yomi = false; return; }   // 電波がないだけ → あとで もう一度
        no3d = true; if (scr === 'home') home();
      });
    }, 900);
  }
  function home() {
    var t = DB.taikai, cont = '';
    if (t && !t.done) {
      var g = gdef(t.games[t.gi]), p = t.players[who(t)];
      cont = '<div class="card" style="text-align:center"><h2>大会の つづきが あります</h2><p style="font-weight:800">第' + (t.gi + 1) + 'ゲーム「' + g.name + '」' + (gameDone(t, t.gi) ? 'の結果' : '・' + esc(p.name) + ' さんの番') + '</p><button class="btn kin" data-tsuzuki>▶ つづきから</button></div>';
    }
    show('home',
      '<div class="top"><span></span>' + otoBtn() + '</div>' +
      '<div class="daimei"><small>新春</small><h1>お正月 <b>ゲーム大会</b></h1></div>' + HERO +
      (no3d ? '<div class="card" style="border-color:#d8392b"><h2>このスマホでは 動きません</h2><p class="chui" style="font-size:14px">4つのゲームは 立体の絵で 動きます。このスマホ(古い機種)では 立体の絵が 出せませんでした。<b>ほかのスマホで 開いてください。</b>大会は スマホ1台あれば みんなで遊べます。</p></div>' : '') +
      '<p class="hitokoto">4つのゲームで 点数しょうぶ!<br>スマホ1台を 順番に 回して遊べます</p>' +
      '<div class="mittsu">' + GAMES.map(function (g) { return '<span>' + ICON[g.id] + g.name + '</span>'; }).join('') + '</div>' + cont +
      '<button class="btn" data-taikai><span>🏆</span><span>みんなで 大会<small>2〜8人で 順番に遊んで 順位を決める</small></span></button>' +
      '<button class="btn shiro" data-solo>🎮 ひとりで 遊ぶ・れんしゅう</button>' +
      '<div class="shita">' + (DB.rireki.length ? '<button class="link" data-rireki>📜 これまでの大会</button>' : '') + '<button class="link" data-asobikata>❓ 遊び方</button></div>');
    wireOto(); sakiyomi();
    on('[data-taikai]', function () { oto('tap'); if (DB.taikai && !DB.taikai.done && !confirm('いまの大会を やめて、新しく はじめますか?')) return; koe('taikai', 0.15); setup(); });
    on('[data-tsuzuki]', function () { oto('go'); resume(); });
    on('[data-solo]', function () { oto('tap'); solo(); });
    on('[data-rireki]', function () { oto('tap'); rireki(); });
    on('[data-asobikata]', function () { oto('tap'); asobikata(); });
  }
  function resume() { var t = DB.taikai; if (!t) return home(); if (t.done) return final(true); if (gameDone(t, t.gi)) return kekka(); turn(); }

  /* ================= 遊び方 ================= */
  function rulesHtml() {
    return '<p>・ゲームごとに、<b>1人ずつ 順番に</b> 遊びます(スマホを 回してね)。</p>' +
      '<p>・ゲームの順位で <b>🧧 お年玉ポイント</b> が もらえます。</p>' +
      '<p style="padding-left:1em">1位 100 ・ 2位 70 ・ 3位 50 ・ 4位 40<br>5位 30 ・ 6位 20 ・ 7位 10 ・ 8位 5</p>' +
      '<p>・<b>さいごのゲームは ポイント2倍</b>(逆転のチャンス)。切ることも できます。</p>' +
      '<p>・ポイントの合計が いちばん多い人が <b>優勝</b> です。</p>' +
      '<p>・みんな 同じ並びで遊ぶので、あとの人が 有利になりません(かるただけは、1人ずつ 並びが 変わります)。</p>';
  }
  function asobikata() {
    show('asobikata', topBar() + '<h2 class="midashi">遊び方</h2><div class="card"><h2>🏆 みんなで 大会</h2>' + rulesHtml() + '</div>' +
      '<div class="card"><h2>4つのゲーム</h2>' + GAMES.map(function (g) { return '<div class="meijin" style="margin:8px 0"><div>' + ICON[g.id] + '<span><b>' + g.name + '</b><br><span class="chui">' + g.how + '</span></span></div></div>'; }).join('') + '</div>' +
      '<div class="card"><h2>記録について</h2><p class="chui">名前や点数は、このスマホの中だけに 覚えます。どこにも 送りません。</p></div>');
    wireOto(); on('[data-back]', function () { oto('back'); home(); });
  }

  /* ================= 大会の じゅんび ================= */
  var draft = null;
  function setup() {
    if (!draft) {
      var n = DB.names.length >= MINP ? DB.names : ['', ''];
      draft = { players: n.slice(0, MAXP).map(function (x, i) { return typeof x === 'string' ? { name: x, kao: FACE[i % FACE.length] } : { name: x.name || '', kao: x.kao || FACE[i % FACE.length] }; }), games: { joya: 1, tako: 1, mochi: 1, karuta: 1 }, double: DB.double !== false };
    }
    var d = draft;
    show('setup', topBar() + '<h2 class="midashi">だれが 遊ぶ?</h2>' +
      '<div class="card"><h2>なまえ(' + MINP + '〜' + MAXP + '人)</h2><p class="chui">まるい絵を おすと、絵が 変わります</p>' +
      d.players.map(function (p, i) { return '<div class="hito"><button class="maru" data-kao="' + i + '" style="background:' + IRO[i % IRO.length] + '" aria-label="絵を変える">' + p.kao + '</button><input type="text" data-name="' + i + '" maxlength="8" placeholder="' + (i + 1) + 'ばん' + '" value="' + esc(p.name) + '" autocomplete="off" autocapitalize="off" enterkeyhint="done">' + (d.players.length > MINP ? '<button class="kesu" data-kesu="' + i + '" aria-label="この人を けす">×</button>' : '') + '</div>'; }).join('') +
      (d.players.length < MAXP ? '<button class="btn shiro" data-fuyasu style="margin-top:12px">＋ ひとり ふやす</button>' : '') + '</div>' +
      '<div class="card"><h2>遊ぶゲーム</h2><div class="chips">' + GAMES.map(function (g) { return '<button class="chip' + (d.games[g.id] ? ' on' : '') + '" data-g="' + g.id + '">' + ICON[g.id] + g.name + '</button>'; }).join('') + '</div>' +
      '<div style="margin-top:12px"><button class="kirikae' + (d.double ? ' on' : '') + '" data-double><i></i><span>さいごのゲームは ポイント2倍(逆転チャンス)</span></button></div>' +
      '<details><summary>ルールを見る</summary>' + rulesHtml() + '</details></div>' +
      '<button class="btn" data-hajime>🎍 大会を はじめる</button>');
    wireOto();
    function keep() { var L = app.querySelectorAll('[data-name]'); for (var i = 0; i < L.length; i++) d.players[+L[i].getAttribute('data-name')].name = L[i].value; }
    on('[data-back]', function () { keep(); oto('back'); home(); });
    on('[data-kao]', function () { var i = +this.getAttribute('data-kao'), p = d.players[i]; p.kao = FACE[(FACE.indexOf(p.kao) + 1) % FACE.length]; this.textContent = p.kao; oto('tap'); });
    on('[data-kesu]', function () { keep(); d.players.splice(+this.getAttribute('data-kesu'), 1); oto('back'); setup(); });
    on('[data-fuyasu]', function () { keep(); var used = d.players.map(function (p) { return p.kao; }), k = FACE.filter(function (f) { return used.indexOf(f) < 0; })[0] || FACE[d.players.length % FACE.length]; d.players.push({ name: '', kao: k }); oto('tap'); setup(); var L = app.querySelectorAll('[data-name]'); if (L.length) L[L.length - 1].focus(); });
    on('[data-g]', function () { var id = this.getAttribute('data-g'), n = 0; for (var k in d.games) if (d.games[k]) n++; if (d.games[id] && n <= 1) { toast('ゲームは 1つ以上 えらんでください'); return; } d.games[id] = d.games[id] ? 0 : 1; this.className = 'chip' + (d.games[id] ? ' on' : ''); oto('tap'); });
    on('[data-double]', function () { d.double = !d.double; this.className = 'kirikae' + (d.double ? ' on' : ''); oto('tap'); });
    on('[data-hajime]', function () {
      keep();
      var seen = {}, P = d.players.map(function (p, i) { var nm = (p.name || '').replace(/\s+/g, ' ').trim() || (i + 1) + 'ばん'; if (seen[nm]) { seen[nm]++; nm = nm + seen[nm]; } else seen[nm] = 1; return { name: nm, kao: p.kao, iro: IRO[i % IRO.length] }; });
      var G = GAMES.filter(function (g) { return d.games[g.id]; }).map(function (g) { return g.id; });
      DB.names = d.players.map(function (p) { return { name: (p.name || '').trim(), kao: p.kao }; }); DB.double = d.double;
      DB.taikai = { id: 't' + Date.now().toString(36), at: Date.now(), players: P, games: G, double: d.double, scores: {}, gi: 0, pi: 0, done: false };
      G.forEach(function (g) { DB.taikai.scores[g] = []; });
      save(); draft = null; oto('go'); turn();
    });
  }

  /* ================= 番(スマホを わたす 画面) ================= */
  function susumiHtml(t) {
    var g = gdef(t.games[t.gi]);
    return '<div class="susumi">' + ICON[g.id] + '<span><small>第 ' + (t.gi + 1) + ' / ' + t.games.length + ' ゲーム</small>' + g.name + (bai(t, t.gi) > 1 ? '<span class="bai">ポイント2倍!</span>' : '') + '</span></div>';
  }
  function narabiHtml(t, cur) {
    var sc = t.scores[t.games[t.gi]] || [], u = gdef(t.games[t.gi]).unit;
    return '<div class="narabi">' + orderOf(t, t.gi).map(function (i) { var p = t.players[i], done = sc[i] != null; return '<span class="' + (i === cur ? 'ima' : done ? '' : 'mada') + '">' + maru(p, 'sho') + esc(p.name) + (done ? ' <b>' + sc[i] + u + '</b>' : '') + '</span>'; }).join('') + '</div>';
  }
  function turn() {
    var t = DB.taikai; if (!t) return home();
    if (gameDone(t, t.gi)) return kekka();
    var g = gdef(t.games[t.gi]), me = who(t), p = t.players[me], T = totals(t, t.gi - 1), any = t.gi > 0;
    show('turn', topBar('‹ ホーム') + susumiHtml(t) +
      '<div class="ban">' + maru(p, 'dai') + '<h2>' + esc(p.name) + ' <small>さんの番</small></h2><p>スマホを わたしてね</p></div>' +
      '<button class="btn" data-honban>▶ 本番 スタート</button>' +
      '<button class="btn shiro" data-renshu>れんしゅう する(点に 入りません)</button>' +
      '<div class="card"><h2>このゲームの 順番</h2>' + narabiHtml(t, me) + '<p class="chui" style="margin-top:8px;text-align:center">' + g.how + '</p></div>' +
      (any ? '<div class="card"><h2>ここまでの 🧧 お年玉ポイント</h2>' + standHtml(t, T) + '</div>' : '') +
      '<div class="shita">' + (t.pi > 0 ? '<button class="link" data-modosu>↩ ひとつ前の人を やり直す</button>' : '') + '<button class="link" data-yameru>大会を やめる</button></div>');
    wireOto();
    on('[data-back]', function () { oto('back'); home(); });
    koe(t.pi > 0 ? 'tsugi' : 't_' + g.id, 0.35);
    on('[data-honban]', function () { play(false); });
    on('[data-renshu]', function () { play(true); });
    on('[data-modosu]', function () { var prev = (t.gi + t.pi - 1) % t.players.length; if (!confirm(t.players[prev].name + ' さんの点を 消して、やり直しますか?')) return; t.scores[t.games[t.gi]][prev] = null; t.pi--; save(); oto('back'); turn(); });
    on('[data-yameru]', function () { if (!confirm('大会を やめますか?(ここまでの点は 消えます)')) return; DB.taikai = null; save(); oto('back'); home(); });
  }
  function standHtml(t, T) {
    var r = ranks(T), idx = t.players.map(function (p, i) { return i; }).sort(function (a, b) { return T[b] - T[a] || a - b; });
    return idx.map(function (i) { return '<div class="jun"><span class="i' + (medal(r[i]) ? ' m' : '') + '">' + (medal(r[i]) || r[i] + '位') + '</span><span class="n">' + esc(t.players[i].name) + '</span><span class="s"><b>' + T[i] + '</b></span></div>'; }).join('');
  }

  /* ---------------- ゲームを 開く ---------------- */
  function play(renshu) {
    var t = DB.taikai, gid = t.games[t.gi], g = gdef(gid), me = who(t), p = t.players[me], last = t.pi === t.players.length - 1, saved = false;
    oto('go'); susunda = true; window.OTO.bgm(gid);
    window.IZGAME.open({
      game: gid, seed: renshu ? 'r' + Math.random() : t.id + ':' + gid + (gid === 'karuta' ? ':' + me : ''),
      badge: renshu ? 'れんしゅう(点に 入りません)' : esc(p.kao + ' ' + p.name) + ' さんの 本番',
      onEnd: function (score, aborted) {
        if (renshu || aborted) return renshu && !aborted ? 'れんしゅうでした。本番は これから!' : '';
        t.scores[gid][me] = score; t.pi++; saved = true; save();
        var sc = t.scores[gid], n = 0, r = 1; sc.forEach(function (x, i) { if (x != null) { n++; if (x > score) r++; } });
        return n > 1 ? 'いまのところ ' + n + '人中 ' + r + '位!' : 'さいしょの 記録です!';
      },
      endButtons: function (score, api) {
        if (renshu) return [['もう一回 れんしゅう', api.again], ['本番へ もどる', api.close, 'izg-no']];
        return [[last ? '結果を 見る ▶' : 'つぎの人へ ▶', api.close]];
      },
      onClose: function () { if (saved) oto('next'); if (DB.taikai) turn(); else home(); }
    });
  }

  /* ================= ゲームごとの 結果 ================= */
  function kekka() {
    var t = DB.taikai, gi = t.gi, g = gdef(t.games[gi]), sc = t.scores[g.id], r = ranks(sc), pts = gamePts(t, gi), T = totals(t, gi), lastG = gi === t.games.length - 1;
    var idx = t.players.map(function (p, i) { return i; }).sort(function (a, b) { return sc[b] - sc[a] || a - b; }), nx = lastG ? null : gdef(t.games[gi + 1]);
    show('kekka', topBar('‹ ホーム') + susumiHtml(t) + '<h2 class="midashi" style="margin-top:6px">結果 はっぴょう</h2>' +
      '<div class="card">' + idx.map(function (i) { return '<div class="jun kakushi' + (r[i] === 1 ? ' ichi' : '') + '"><span class="i' + (medal(r[i]) ? ' m' : '') + '">' + (medal(r[i]) || r[i] + '位') + '</span><span class="n">' + esc(t.players[i].kao + ' ' + t.players[i].name) + '<small>' + sc[i] + g.unit + '</small></span><span class="s">🧧<b>+' + pts[i] + '</b></span></div>'; }).join('') + '</div>' +
      '<div id="ato" style="visibility:hidden">' + (t.games.length > 1 ? '<div class="card"><h2>ここまでの 合計</h2>' + standHtml(t, T) + '</div>' : '') +
      '<button class="btn' + (lastG ? ' kin' : '') + '" data-tsugi>' + (lastG ? '🏆 表彰式へ ▶' : '<span style="display:flex;align-items:center;gap:8px">つぎは ' + '<span class="ic" style="display:inline-block">' + ICON[nx.id] + '</span>' + nx.name + ' ▶</span>') + '</button>' +
      '<div class="shita"><button class="link" data-modosu>↩ さいごの人を やり直す</button></div></div>');
    wireOto();
    var rows = app.querySelectorAll('.jun.kakushi'), n = rows.length, k = 0;
    function reveal() {   // 下の順位から 1つずつ 出す
      if (k >= n) { var a = document.getElementById('ato'); if (a) a.style.visibility = ''; return; }
      var row = rows[n - 1 - k]; row.classList.remove('kakushi'); row.classList.add('deru'); oto(k === n - 1 ? 'go' : 'rank'); k++; later(reveal, k === n - 1 ? 750 : 340);
    }
    koe('kekka', 0.1); later(reveal, 350);
    on('[data-back]', function () { oto('back'); home(); });
    on('[data-tsugi]', function () { if (lastG) { oto('tap'); final(false); } else { t.gi++; t.pi = 0; save(); oto('go'); turn(); } });
    on('[data-modosu]', function () { var prev = (t.gi + t.players.length - 1) % t.players.length; if (!confirm(t.players[prev].name + ' さんの点を 消して、やり直しますか?')) return; sc[prev] = null; t.pi = t.players.length - 1; save(); oto('back'); turn(); });
  }

  /* ================= 表彰式 ================= */
  function meijinOf(t) {   // ゲームごとの いちばん(同点は みんな)
    return t.games.map(function (gid) { var sc = t.scores[gid], mx = Math.max.apply(null, sc); return { g: gdef(gid), score: mx, who: t.players.filter(function (p, i) { return sc[i] === mx; }).map(function (p) { return p.name; }) }; });
  }
  function final(quiet) {
    var t = DB.taikai; if (!t) return home();
    var T = totals(t, t.games.length - 1), r = ranks(T), idx = t.players.map(function (p, i) { return i; }).sort(function (a, b) { return T[b] - T[a] || a - b; });
    var win = t.players.filter(function (p, i) { return r[i] === 1; }), first = !t.done;
    if (first) {
      t.done = true;
      DB.rireki.unshift({ at: t.at, games: t.games, double: t.double, players: t.players.map(function (p, i) { return { name: p.name, kao: p.kao, iro: p.iro, total: T[i], rank: r[i], sc: t.games.map(function (g) { return t.scores[g][i]; }) }; }) });
      DB.rireki = DB.rireki.slice(0, 20); save();
    }
    var M = meijinOf(t);
    show('final', topBar('‹ ホーム') + '<h2 class="midashi">🎍 表彰式 🎍</h2>' +
      '<div class="yusho" id="yusho" style="visibility:hidden"><div class="kan">👑</div><p>' + (win.length > 1 ? '同点 優勝!' : '優勝') + '</p><h2>' + win.map(function (p) { return esc(p.kao + ' ' + p.name); }).join('<br>') + '</h2><p>おめでとう!</p></div>' +
      '<div class="card">' + idx.map(function (i) { return '<div class="jun kakushi' + (r[i] === 1 ? ' ichi' : '') + '"><span class="i' + (medal(r[i]) ? ' m' : '') + '">' + (medal(r[i]) || r[i] + '位') + '</span><span class="n">' + esc(t.players[i].kao + ' ' + t.players[i].name) + '<small>' + t.games.map(function (g) { return '<span style="white-space:nowrap">' + gdef(g).mijika + ' ' + t.scores[g][i] + '</span>'; }).join(' ・ ') + '</small></span><span class="s">🧧<b>' + T[i] + '</b></span></div>'; }).join('') + '</div>' +
      '<div id="ato" style="visibility:hidden"><div class="card"><h2>ゲームごとの 名人</h2><div class="meijin">' + M.map(function (m) { return '<div>' + ICON[m.g.id] + '<span><b>' + m.g.meijin + '</b> ' + esc(m.who.join('・')) + '(' + m.score + m.g.unit + ')</span></div>'; }).join('') + '</div></div>' +
      '<button class="btn kin" data-okuru>📤 結果を 送る・のこす</button>' +
      '<button class="btn" data-mou>🔁 同じメンバーで もう一度</button>' +
      '<button class="btn shiro" data-owari>おわる</button></div>');
    wireOto();
    var rows = app.querySelectorAll('.jun.kakushi'), n = rows.length, k = 0, still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    function done() { var y = document.getElementById('yusho'), a = document.getElementById('ato'); if (y) y.style.visibility = ''; if (a) a.style.visibility = ''; if (!quiet) { oto('win'); koe('yusho', 0.5); if (!still) kami(); } }
    function reveal() {
      if (k >= n) return done();
      var row = rows[n - 1 - k], top = n - 1 - k === 0 || row.classList.contains('ichi');
      if (top && !quiet && k === n - 1) { oto('drum'); later(function () { row.classList.remove('kakushi'); row.classList.add('deru'); k++; later(reveal, 500); }, 1100); return; }
      row.classList.remove('kakushi'); row.classList.add('deru'); if (!quiet) oto('rank'); k++; later(reveal, quiet ? 0 : 650);
    }
    if (quiet || still) { for (var i = 0; i < n; i++) rows[i].classList.remove('kakushi'); k = n; done(); } else later(reveal, 500);
    on('[data-back]', function () { oto('back'); home(); });
    on('[data-okuru]', function () { oto('tap'); okuru(t, T, r, idx); });
    on('[data-mou]', function () {
      oto('go');
      var nt = { id: 't' + Date.now().toString(36), at: Date.now(), players: idx.slice().reverse().map(function (i) { return t.players[i]; }), games: t.games.slice(), double: t.double, scores: {}, gi: 0, pi: 0, done: false };   // こんどは 下の順位の人から
      nt.games.forEach(function (g) { nt.scores[g] = []; }); DB.taikai = nt; save(); turn();
    });
    on('[data-owari]', function () { oto('back'); DB.taikai = null; save(); home(); });
  }

  /* ---------------- 結果を 送る(画像か 文) ---------------- */
  function ymd(at) { var d = new Date(at); return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日'; }
  function kekkaText(t, T, r, idx) {
    return '🎍 お正月 ゲーム大会 の結果(' + ymd(t.at) + ')\n' + idx.map(function (i) { return (medal(r[i]) || r[i] + '位') + ' ' + t.players[i].name + ' ' + T[i] + 'ポイント'; }).join('\n') + '\n\n▼ いっしょに 遊ぼう\n' + URL_;
  }
  function kekkaImage(t, T, r, idx) {
    var W = 1080, rowH = 118, H = 470 + idx.length * rowH + 150, c = document.createElement('canvas'), g = c.getContext('2d'), F = '"Hiragino Maru Gothic ProN","Hiragino Sans","Yu Gothic UI","Meiryo","Noto Sans JP",sans-serif', EF = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",';
    c.width = W; c.height = H;
    g.fillStyle = '#fff6e6'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#f3dcc0'; for (var y = 18; y < H; y += 36) for (var x = 18; x < W; x += 36) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
    g.fillStyle = '#d8392b'; g.fillRect(0, 0, W, 250);
    g.fillStyle = '#a92419'; for (x = 0; x < W; x += 48) { g.fillRect(x, 0, 24, 24); g.fillRect(x + 24, 226, 24, 24); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = '900 78px ' + F; g.fillText('お正月 ゲーム大会', W / 2, 112);
    g.font = '700 38px ' + F; g.fillStyle = '#ffe9c9'; g.fillText(ymd(t.at) + ' の 結果', W / 2, 186);
    var win = idx.filter(function (i) { return r[i] === 1; }).map(function (i) { return t.players[i].name; }).join('・');
    g.fillStyle = '#c98a12'; g.font = '900 44px ' + EF + F; g.fillText('👑 優勝', W / 2, 318);
    g.fillStyle = '#a92419'; g.font = '900 84px ' + F; fit(g, win, W - 120, 84, F, 900); g.fillText(win, W / 2, 400);
    idx.forEach(function (i, n) {
      var y0 = 470 + n * rowH, p = t.players[i];
      g.fillStyle = r[i] === 1 ? '#fff1c9' : '#fffaf0'; rr(g, 50, y0, W - 100, rowH - 16, 26); g.fill(); g.strokeStyle = '#f0dcbc'; g.lineWidth = 3; g.stroke();
      g.textAlign = 'center'; g.fillStyle = '#8a6a50'; g.font = '900 ' + (medal(r[i]) ? 62 : 40) + 'px ' + EF + F; g.fillText(medal(r[i]) || r[i] + '位', 118, y0 + 52);
      g.fillStyle = p.iro; g.beginPath(); g.arc(220, y0 + 51, 38, 0, 7); g.fill(); g.font = '44px ' + EF + F; g.fillStyle = '#3d2b22'; g.fillText(p.kao, 220, y0 + 55);
      g.textAlign = 'left'; g.fillStyle = '#3d2b22'; g.font = '900 50px ' + F; fit(g, p.name, 440, 50, F, 900); g.fillText(p.name, 280, y0 + 52);
      g.textAlign = 'right'; g.fillStyle = '#a92419'; g.font = '900 62px ' + F; g.fillText(String(T[i]), W - 150, y0 + 52); g.fillStyle = '#8a6a50'; g.font = '700 28px ' + F; g.fillText('P', W - 88, y0 + 62);
    });
    g.textAlign = 'center'; g.fillStyle = '#8a6a50'; g.font = '700 32px ' + F; g.fillText(t.games.map(function (x) { return gdef(x).name; }).join(' ・ '), W / 2, H - 100);
    g.font = '700 30px ' + F; g.fillText('roguepink.github.io/oshogatsu', W / 2, H - 50);
    return c;
  }
  function fit(g, s, w, px, F, wt) { while (px > 24 && g.measureText(s).width > w) { px -= 4; g.font = wt + ' ' + px + 'px ' + F; } }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function okuru(t, T, r, idx) {
    var text = kekkaText(t, T, r, idx);
    function byText() {
      if (navigator.share) { navigator.share({ text: text }).catch(function () {}); return; }
      if (/\bLine\//i.test(navigator.userAgent)) { location.href = 'https://line.me/R/share?text=' + encodeURIComponent(text); return; }
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(function () { toast('結果の文を コピーしました。LINE などに はりつけてね'); }, function () { prompt('この文を コピーして 送ってね', text); }); return; }
      prompt('この文を コピーして 送ってね', text);
    }
    try {
      var c = kekkaImage(t, T, r, idx);
      if (!c.toBlob || !navigator.canShare || typeof File !== 'function') return byText();
      c.toBlob(function (b) {
        try {
          var f = new File([b], 'oshogatsu-kekka.png', { type: 'image/png' });
          if (b && navigator.canShare({ files: [f] })) navigator.share({ files: [f], text: text }).catch(function (e) { if (e && e.name !== 'AbortError') byText(); }); else byText();
        } catch (e) { byText(); }
      }, 'image/png');
    } catch (e) { byText(); }
  }

  /* ---------------- 紙ふぶき(4秒で 止まる) ---------------- */
  var kamiRaf = 0;
  function stopKami() { cancelAnimationFrame(kamiRaf); kamiRaf = 0; var c = document.getElementById('kami'); if (c) c.hidden = true; }
  function kami() {
    var c = document.getElementById('kami'), g = c && c.getContext && c.getContext('2d'); if (!g) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight, COL = ['#d8392b', '#f3b73b', '#ffffff', '#2f7d5c', '#ff9db0'], P = [], t0 = performance.now(), last = t0;
    c.hidden = false; c.width = W * dpr; c.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (var i = 0; i < 90; i++) P.push({ x: Math.random() * W, y: -20 - Math.random() * H * 0.6, vx: (Math.random() - 0.5) * 60, vy: 120 + Math.random() * 160, s: 6 + Math.random() * 7, a: Math.random() * 6, va: (Math.random() - 0.5) * 8, c: COL[i % COL.length] });
    (function loop(now) {
      var dt = Math.min(0.05, (now - last) / 1000), el = (now - t0) / 1000; last = now; g.clearRect(0, 0, W, H);
      g.globalAlpha = el > 3.2 ? Math.max(0, 1 - (el - 3.2) / 0.8) : 1;
      P.forEach(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66 * Math.abs(Math.cos(p.a * 1.3)) + 1); g.restore(); });
      if (el < 4) kamiRaf = requestAnimationFrame(loop); else stopKami();
    })(t0);
  }

  /* ================= ひとりで 遊ぶ ================= */
  function solo() {
    show('solo', topBar() + '<h2 class="midashi">ひとりで 遊ぶ</h2><p class="hitokoto" style="margin-top:4px">遊びたい ゲームを えらんでね</p>' +
      GAMES.map(function (g) { var b = DB.solo[g.id]; return '<button class="g1" data-g="' + g.id + '">' + ICON[g.id] + '<span><b>' + g.name + '</b><span>' + g.how + '</span></span>' + (b ? '<em>最高<i>' + b + '</i></em>' : '') + '</button>'; }).join('') +
      '<div class="shita"><button class="link" data-taikai>🏆 みんなで 大会を する</button></div>');
    wireOto();
    on('[data-back]', function () { oto('back'); home(); });
    on('[data-taikai]', function () { oto('tap'); if (DB.taikai && !DB.taikai.done) resume(); else setup(); });
    on('[data-g]', function () {
      var gid = this.getAttribute('data-g'); oto('go'); susunda = true; window.OTO.bgm(gid);
      window.IZGAME.open({
        game: gid, seed: 's' + Date.now(), best: DB.solo[gid] || 0, bestLabel: '自分の最高',
        onEnd: function (score, aborted) { if (aborted) return ''; var old = DB.solo[gid] || 0; if (score > old) { DB.solo[gid] = score; save(); return old ? '🎉 新記録!(前は ' + old + ')' : '🎉 はじめての 記録!'; } return '自分の最高は ' + old; },
        onClose: function () { if (scr === 'solo') solo(); }
      });
    });
  }

  /* ================= これまでの大会 ================= */
  function rireki() {
    show('rireki', topBar() + '<h2 class="midashi">これまでの大会</h2>' +
      (DB.rireki.length ? DB.rireki.map(function (h) {
        var P = h.players.slice().sort(function (a, b) { return a.rank - b.rank; });
        return '<div class="card"><h2>' + ymd(h.at) + '</h2>' + P.map(function (p) { return '<div class="jun' + (p.rank === 1 ? ' ichi' : '') + '"><span class="i' + (medal(p.rank) ? ' m' : '') + '">' + (medal(p.rank) || p.rank + '位') + '</span><span class="n">' + esc((p.kao || '') + ' ' + p.name) + '<small>' + h.games.map(function (g, j) { return gdef(g).mijika + ' ' + p.sc[j]; }).join(' ・ ') + '</small></span><span class="s">🧧<b>' + p.total + '</b></span></div>'; }).join('') + '</div>';
      }).join('') + '<div class="shita"><button class="link" data-zenbu>記録を ぜんぶ 消す</button></div>' : '<p class="hitokoto">まだ 記録が ありません</p>'));
    wireOto();
    on('[data-back]', function () { oto('back'); home(); });
    on('[data-zenbu]', function () { if (!confirm('これまでの大会の 記録を ぜんぶ 消しますか?')) return; DB.rireki = []; save(); home(); });
  }

  /* 確認用: ためしの大会を 入れる(#demo=turn / kekka / final) */
  function demo(kind) {
    var N = ['おじいちゃん', 'ママ', 'はると', 'パパ'], P = N.map(function (n, i) { return { name: n, kao: FACE[i], iro: IRO[i] }; });
    var t = { id: 'demo', at: Date.now(), players: P, games: ['joya', 'tako', 'mochi', 'karuta'], double: true, scores: { joya: [88, 96, 71, 80], tako: [310, 240, 380, 270], mochi: [340, 260, 395, 330], karuta: [905, 1180, 1324, 1042] }, gi: 3, pi: 4, done: false };
    if (kind === 'turn') { t.gi = 1; t.pi = 2; t.scores.tako = [null, 240, 380, null]; t.scores.mochi = []; t.scores.karuta = []; }
    if (kind === 'kekka') { t.gi = 0; t.scores.tako = []; t.scores.mochi = []; t.scores.karuta = []; }
    DB.taikai = t; if (kind === 'turn') turn(); else if (kind === 'kekka') kekka(); else final(kind === 'final2');
  }
  var m = /demo=(\w+)/.exec(location.hash);
  if (m) { save = function () {}; demo(m[1]); } else home();
  window.__taikai = { demo: demo, DB: DB, HERO: HERO, ICON: ICON, KAO: KAO, image: function () { var t = DB.taikai, T = totals(t, t.games.length - 1), r = ranks(T), idx = t.players.map(function (p, i) { return i; }).sort(function (a, b) { return T[b] - T[a]; }); return kekkaImage(t, T, r, idx).toDataURL('image/png'); } };
})();

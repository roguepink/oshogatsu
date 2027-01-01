/* =====================================================================
   ★ お正月 ゲーム大会 用に 少し直した写し(元は 居酒屋ノブ の js/game-kit.js)。
     直した所: 音の合図(OTO)・おしまい画面のボタンを 呼ぶ側で決められる(opts.endButtons)・札(opts.badge)・言葉。
     2027-01-02(ノブさん「触り心地・タップした時の気持ちよさを 全部のゲームで」「始まりは 一拍 置いてから」):
       ・「よーい… はじめ!」の一拍(k.yoi の間は 遊びは止まっている。ゲームに idle があれば 呼ぶ)
       ・さわった所に 輪が広がる(ripple)・きらきら(spark)・一瞬止める 手ごたえ(stop)・ふるえ(buzz。Android だけ)
       ・点数の文字は ぽんっと はずんで出る。上の点数は くるくる増える。おしまいの点も 数え上がる
   ミニゲームの「わく」(ノブさん 2026-11-22「簡単なゲームを何個も作って、今日のゲームはこれ、と出したい」)

   ・ゲームの一覧は config.js の SHOP.GAMES。1本 = games/<id>.js の1ファイル。
   ・ゲームのファイルは「遊ぶときだけ」読みこむ。何本ふやしても、お店の重さは変わらない。
   ・スタート画面・点数・残り時間・おしまい画面・もう一回・やめる・ゆれ・光る・点数の文字 は ここで共通。
     ゲームのファイルには「遊ぶところ」だけを書く(作り方は games/_template.js)。
   ・今日のゲーム: 大将が決めたもの(state.todayGame)。決めていなければ 日がわり(日付で自動。みんな同じ)。

   window.IZGAME = {
     list(),                    … 出せるゲームの一覧(SHOP.GAMES の off でないもの)
     today(override),           … 今日のゲーム(一覧の1つ)。override = 大将が決めた id
     def(id),                   … 一覧の1つ
     load(id) -> Promise,       … ゲームのファイルを読みこむ(1回だけ)
     open({ game, seed, best, onStart(), onEnd(score, aborted) -> 結果の文, onClose() }),
     abort(), isOpen(),
     maxScore(id, seed),        … その並びで取れる いちばん高い点(読みこみ前は null)
     sec(id),                   … 1回の秒数
     register(game)             … ゲームのファイルが 自分を登録する(game.ready に Promise を入れると、絵の読みこみを待ってから始める)
   }
   ===================================================================== */
(function () {
  'use strict';
  var GAMES = {}, loading = {};
  /* 季節のゲーム(2026-12-31): from・to('12-26'〜'01-11' のような 月-日)を書いたゲームは、その間だけ 一覧に出る(年をまたいでもよい)。
     その間の「日がわり」は 季節のゲームだけで回す。day に書いた日は、かならず そのゲーム。日付は 朝5時で変わる */
  function md() { var t = new Date(Date.now() - 5 * 3600 * 1000); return ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2); }
  function inSeason(x) { if (!x.from || !x.to) return true; var d = md(); return x.from <= x.to ? d >= x.from && d <= x.to : d >= x.from || d <= x.to; }
  function cfg() { return ((window.SHOP && SHOP.GAMES) || []).filter(function (x) { return x && x.id && !x.off && inSeason(x); }); }
  function def(id, any) { var L = any ? ((window.SHOP && SHOP.GAMES) || []) : cfg(); for (var i = 0; i < L.length; i++) if (L[i] && L[i].id === id) return L[i]; return null; }   // any: off のものも(ためしのページ用)
  function dayIndex(d) {   // 日がわりの番号(朝5時で日がかわる。お店は夜なので 夜中の0時で変わらないように)
    d = d || new Date(); var t = new Date(d.getTime() - 5 * 3600 * 1000);
    return Math.floor(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 86400000);
  }
  function today(override) {
    var L = cfg(); if (!L.length) return null;
    if (override && def(override)) return def(override);
    var S = L.filter(function (x) { return x.from; }), d = md(), only = S.filter(function (x) { return (x.day || []).indexOf(d) >= 0; })[0];
    if (only) return only;
    if (S.length) L = S;
    return L[dayIndex() % L.length];
  }
  var tool3d = null;
  function load3d() {   // 立体のゲームの 共通の道具(遊ぶときだけ 1回)
    return tool3d || (tool3d = new Promise(function (ok, ng) {
      var s = document.createElement('script'); s.src = (window.IZGAME_BASE || '') + 'games/_3d.js'; s.onload = ok; s.onerror = function () { tool3d = null; s.remove(); ng(new Error('読めない: _3d')); }; document.head.appendChild(s);
    }).then(function () { return window.IZG3.ready(); }).catch(function (e) { tool3d = null; throw e; }));
  }
  function load(id) { var d = def(id, true); return d && d.three ? load3d().then(function () { return loadGame(id); }) : loadGame(id); }
  function loadGame(id) {
    if (GAMES[id]) return Promise.resolve(GAMES[id]);
    if (loading[id]) return loading[id];
    var d = def(id, true) || { file: 'games/' + id + '.js' };
    loading[id] = new Promise(function (ok, ng) {
      var s = document.createElement('script'); s.src = d.file || ('games/' + id + '.js'); s.async = true;
      if (window.IZGAME_BASE) s.src = IZGAME_BASE + s.getAttribute('src');   // tools/ から開くとき
      s.onload = function () { if (GAMES[id]) Promise.resolve(GAMES[id].ready).then(function () { ok(GAMES[id]); }, function () { ok(GAMES[id]); }); else { delete loading[id]; ng(new Error('登録されていない: ' + id)); } };   // ready: 絵などの読みこみを 待つ(ゲームが Promise を渡したとき)
      s.onerror = function () { delete loading[id]; s.remove(); ng(new Error('読めない: ' + id)); };
      document.head.appendChild(s);
    });
    return loading[id];
  }

  /* ---------- 見た目(全部のゲームで共通) ---------- */
  var css = document.createElement('style');
  css.textContent = [
    '@font-face{font-family:"OsG";src:url("' + (window.IZGAME_BASE || '') + 'font/rocknroll.woff") format("woff");font-display:swap}',
    '#izg{position:fixed;inset:0;z-index:100000;background:#241330;color:#fff8ea;display:flex;flex-direction:column;font-family:"OsG","Hiragino Maru Gothic ProN",inherit;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;overflow:hidden}',
    '#izg .izg-top{position:relative;z-index:2;display:flex;justify-content:space-between;align-items:center;padding:calc(7px + env(safe-area-inset-top,0px)) 12px 7px;font-size:15px;gap:8px;background:linear-gradient(#a92419,#8c1b12);border-bottom:3px solid #f3b73b;box-shadow:0 3px 10px rgba(0,0,0,.35)}',
    '#izg .izg-top b{font-size:26px;line-height:1;font-weight:400;font-variant-numeric:tabular-nums;display:inline-block;color:#fff}',
    '#izg .izg-top b.pon{animation:izgpon .26s cubic-bezier(.2,1.6,.4,1)}@keyframes izgpon{0%{transform:scale(1)}35%{transform:scale(1.34);color:#ffe27a}100%{transform:scale(1)}}',
    '#izg .izg-top>span{white-space:nowrap}#izg .izg-top .izg-u{font-size:13px;margin-left:2px}#izg .izg-top .izg-combo{flex:1;text-align:right;overflow:hidden;text-overflow:ellipsis;font-size:17px}',
    '#izg .izg-combo{color:#ffe08a;min-width:4em}',
    '#izg canvas{flex:1;width:100%;min-height:0;display:block}',
    '#izg .izg-panel{position:absolute;z-index:3;left:50%;top:50%;transform:translate(-50%,-50%);width:min(90vw,370px);max-height:calc(100% - 24px);overflow:auto;background:#fffaf0;color:#3d2b22;border:4px solid #d8392b;border-radius:26px;padding:18px 16px;text-align:center;box-shadow:0 0 0 4px #f3b73b,0 14px 40px rgba(0,0,0,.45);animation:izgin .34s cubic-bezier(.2,1.4,.4,1)}',
    '@keyframes izgin{from{transform:translate(-50%,-46%) scale(.8);opacity:0}to{transform:translate(-50%,-50%) scale(1);opacity:1}}',
    '#izg .izg-panel h2{margin:0 0 6px;font-size:27px;font-weight:400;color:#a92419;line-height:1.3}',
    '#izg .izg-panel p{margin:6px 0;font-size:16px;line-height:1.65}#izg .izg-panel b{font-weight:400;color:#d8392b}#izg .izg-panel b.k{color:#b9770a}',
    '#izg .izg-today{display:inline-block;background:#2f7d5c;color:#fff;font-size:14px;border-radius:99px;padding:3px 14px;margin-bottom:8px}',
    '#izg .izg-leg{margin:8px 0 4px;text-align:left}',
    '#izg .izg-leg div{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;padding:7px 10px;border-radius:14px;margin:6px 0;font-size:15px;line-height:1.5}',
    '#izg .izg-leg span{flex:1 1 9em;min-width:0}',
    '#izg .izg-leg img{width:40px;height:40px;flex:none}',
    '@media (max-width:360px){#izg .izg-leg img{width:34px;height:34px}#izg .izg-panel h2{font-size:23px}#izg .izg-panel p{font-size:14px}}',
    '#izg .izg-leg .g{background:#fff0c8}',
    '#izg .izg-leg .b{background:#ffe1dc}',
    '#izg .izg-leg .o{background:#e2f3e6}',
    '#izg .izg-e{display:flex;justify-content:center;align-items:center;gap:10px;margin:8px 0}#izg .izg-e img,#izg .izg-e svg{width:74px;height:auto;flex:none}',
    '#izg .izg-big{font-size:58px;line-height:1.15;color:#d8392b;font-variant-numeric:tabular-nums;text-shadow:0 3px 0 #ffe1b0}#izg .izg-big.pon{animation:izgpon2 .4s cubic-bezier(.2,1.6,.4,1)}@keyframes izgpon2{0%{transform:scale(1)}40%{transform:scale(1.22)}100%{transform:scale(1)}}',
    '#izg .izg-btns{display:flex;gap:10px;justify-content:center;margin-top:12px;flex-wrap:wrap;position:sticky;bottom:-18px;background:#fffaf0;padding:8px 0 12px;margin-bottom:-10px}',
    '#izg button{font:inherit;font-size:19px;border:0;border-radius:18px;padding:13px 24px;cursor:pointer;touch-action:manipulation;transition:transform .06s,box-shadow .06s}',
    '#izg .izg-go{background:#d8392b;color:#fff;box-shadow:0 5px 0 #a92419}#izg .izg-go:active{transform:translateY(4px);box-shadow:0 1px 0 #a92419}',
    '#izg .izg-no{background:#f3e2c6;color:#7a5a42;box-shadow:0 5px 0 #dcc39c}#izg .izg-no:active{transform:translateY(4px);box-shadow:0 1px 0 #dcc39c}',
    '#izg .izg-x{position:absolute;z-index:2;left:10px;bottom:calc(10px + env(safe-area-inset-bottom,0px));background:rgba(36,19,48,.72);color:#fff3dc;padding:7px 13px;font-size:13px;border-radius:99px;border:1.5px solid rgba(255,243,220,.4)}',
    '#izg .izg-res{color:#2f7d5c;font-size:18px}',
    '#izg .izg-hoshi{line-height:1;margin:2px 0 4px}#izg .izg-hoshi i{font-style:normal;font-size:52px;color:#eadcc4;margin:0 3px;display:inline-block}#izg .izg-hoshi i.on{color:#ffbe1a;text-shadow:0 3px 0 #d98a00;animation:izghoshi .5s cubic-bezier(.2,1.7,.4,1) both}@keyframes izghoshi{from{transform:scale(0) rotate(-90deg)}to{transform:none}}',
    /* あそびかたの 動く絵(字が 読めなくても わかる) */
    '#izg .izd{position:relative;height:214px;margin:6px 0 8px;border-radius:20px;overflow:hidden;background:#c42a20;box-shadow:inset 0 0 0 4px #f3b73b;cursor:pointer}#izg .izd *{box-sizing:border-box}',
    '#izg .izd-koe{position:absolute;right:8px;top:8px;padding:0;width:44px;height:44px;border-radius:50%;background:#fffaf0;font-size:22px;box-shadow:0 3px 0 rgba(0,0,0,.3)}',
    '#izg .izd-f{position:absolute;display:block;background:url("' + (window.IZGAME_BASE || '') + 'img/karuta.webp") 0 0/600% 400%;border-radius:9px;box-shadow:0 3px 0 rgba(0,0,0,.28)}',
    '#izg .izd-y{position:absolute;left:50%;top:60%;font-size:50px;line-height:1;z-index:5;animation:izdy 2.8s infinite}@keyframes izdy{0%,12%{transform:translate(70px,60px)}42%,48%{transform:translate(-22px,0)}54%{transform:translate(-22px,-5px) scale(.82)}62%,84%{transform:translate(-22px,4px)}100%{transform:translate(70px,60px)}}',
    '#izg .izd-o{position:absolute;z-index:4;animation:izdo 2.8s infinite}@keyframes izdo{0%,53%{transform:scale(0);opacity:0}62%{transform:scale(1.25);opacity:1}70%,88%{transform:scale(1);opacity:1}96%,100%{transform:scale(1);opacity:0}}',
    '@media (max-width:360px){#izg .izd .w{transform:scale(.86);transform-origin:50% 10%}}',
    '#izg .izg-panel p.izd-t{font-size:22px;color:#a92419;margin:2px 0 0;line-height:1.4}#izg .izg-panel p.izd-s{font-size:14px;color:#8a6a50;margin:2px 0 0}',
    '#izg .izg-wait{position:absolute;left:50%;top:45%;transform:translate(-50%,-50%);font-size:18px;opacity:.85}'
  ].join('\n');
  document.head.appendChild(css);

  function snd(a, b) { try { if (window.OTO && D) window.OTO.game(D.id, a, b); } catch (e) {} }   // 音の合図(js/oto.js)。無くても動く
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  var FONT = '"OsG","Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif', YOI = 1.35;
  function oto(a, b, c) { try { if (window.OTO) window.OTO.fx(a, b, c); } catch (e) {} }
  function koe(id, at) { try { if (window.OTO) window.OTO.koe(id, at); } catch (e) {} }
  /* ★ 大きな「タッチ」ボタン(ノブさん 2027-01-02「どこで ボタンを押したらいいのか よくわからない」)
     near: 0〜1(まわりの 金の帯が のびて、いっぱいで ちょうど)。hot: いま押す時 → 金色に光って 指が おす。画面の どこを さわっても よい */
  function botan(x, W, H, near, hot, t, label) {
    var R = Math.min(W * 0.155, H * 0.093, 78), cx = W / 2, cy = H - R - Math.max(13, H * 0.02), b = hot ? 1.13 + Math.sin(t * 26) * 0.03 : 1, i, r = R * b;
    x.save();
    if (hot) { x.fillStyle = 'rgba(255,226,110,.9)'; x.beginPath(); for (i = 0; i < 32; i++) { var rr = i % 2 ? r * 1.2 : r * 1.52, a = i * 0.19635 + t * 1.6; x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); }
    x.fillStyle = 'rgba(30,10,16,.72)'; x.beginPath(); x.arc(cx, cy, r * 1.2, 0, 6.3); x.fill();
    x.lineCap = 'round'; x.lineWidth = r * 0.14; x.strokeStyle = hot ? '#fff6c8' : '#ffc83a'; if (near > 0.01) { x.beginPath(); x.arc(cx, cy, r * 1.08, -1.5708, -1.5708 + 6.2832 * Math.min(1, near)); x.stroke(); }
    x.fillStyle = hot ? '#d98a00' : '#6e2a2a'; x.beginPath(); x.arc(cx, cy + r * 0.07, r * 0.94, 0, 6.3); x.fill();
    var q = x.createRadialGradient(cx - r * 0.3, cy - r * 0.4, r * 0.1, cx, cy, r); if (hot) { q.addColorStop(0, '#fffbe0'); q.addColorStop(1, '#ffc21a'); } else { q.addColorStop(0, '#c98278'); q.addColorStop(1, '#8f3f3a'); }
    x.fillStyle = q; x.beginPath(); x.arc(cx, cy - (hot ? 0 : r * 0.05), r * 0.92, 0, 6.3); x.fill();
    if (hot) moji(x, label || 'いま!', cx, cy + r * 0.04, r * 0.62, '#d8392b', '#ffffff', r * 0.16); else { x.globalAlpha = 0.9; x.fillStyle = '#000'; x.font = Math.round(r * 0.9) + 'px ' + EMOJI_FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('👆', cx, cy + r * 0.02); x.globalAlpha = 1; }
    x.restore();
    if (hot) { x.fillStyle = '#000'; x.font = Math.round(R * 1.15) + 'px ' + EMOJI_FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('👆', cx + R * 0.95, cy + R * 0.62 + Math.sin(t * 20) * 5); }
  }
  /* 文字に ふちを つけて描く(どの背景でも 読める) */
  function moji(x, s, cx, cy, size, fill, edge, w) { x.font = Math.round(size) + 'px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = w || Math.max(4, size * 0.2); x.strokeStyle = edge || 'rgba(60,20,20,.9)'; x.strokeText(s, cx, cy); x.fillStyle = fill; x.fillText(s, cx, cy); }
  var EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  function hash(str) { var h = 2166136261; str = String(str); for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var s = (typeof seed === 'number' ? seed : hash(seed)) >>> 0 || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

  var root = null, cv = null, g = null, opts = null, G = null, raf = 0, kit = null, D = null;

  /* ゲームに渡す道具箱。ゲームのファイルは これだけ使えば 作れる */
  function makeKit() {
    var cache = {};
    var k = {
      W: 1, H: 1, t: 0, score: 0, phase: 'ready', seed: '', g: null,
      rng: rng, hash: hash, EMOJI_FONT: EMOJI_FONT,
      add: function (n) { k.score += n; snd('add', n); },   // 点数を足す(マイナスもOK)。途中は 0より下にもなる(0点のときに −10 を取っても 減らないのは 不公平だった 11-22)。おしまいの点は 0より下にはしない
      combo: function (s) { var c = root && root.querySelector('.izg-combo'); if (c) c.textContent = s || ''; },   // 上のまん中の文字(「🔥 5れんぞく」など)
      fx: function (x, y, s, color, big) { k._fx.forEach(function (f) { if (f.t > 0.1 && Math.abs(f.x - x) < 0.22 && Math.abs(f.y - y) < 0.09) f.a = Math.min(f.a, 0.16); }); k._fx.push({ x: x, y: y, s: s, c: color || '#ffe08a', a: big ? 1.6 : 1.1, t: 0, big: big || 0 }); if (k._fx.length > 9) k._fx.shift(); },   // 点数の文字が ふわっと出る(x,y は 0〜1)
      flash: function (color, power) { k._flash = { c: color || '220,40,30', a: power || 1 }; },   // 画面が光る(色は 'r,g,b')
      shake: function (power) { k._shake = Math.max(k._shake, power || 1); snd('shake', power || 1); },   // 画面がゆれる
      oto: oto, koe: koe, botan: botan, moji: moji, FONT: FONT,
      buzz: function (ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} },   // ふるえ(Android。iPhone の Safari には 無い)
      stop: function (sec) { k._stop = Math.max(k._stop, sec); },   // 一瞬 止める(当たった時の 手ごたえ)
      ripple: function (x, y, color, big) { k._rp.push({ x: x, y: y, t: 0, c: color || '255,236,190', b: big || 1 }); if (k._rp.length > 6) k._rp.shift(); },   // さわった所の 輪
      spark: function (x, y, n, o2) {   // きらきら(x,y は 0〜1)。kind: 'star' 'dot' 'petal'
        o2 = o2 || {}; var C = o2.colors || ['#fff3b0', '#ffd23f', '#ff9a5a', '#ffffff'], i, a, v;
        for (i = 0; i < n; i++) { a = o2.up ? -Math.PI / 2 + (Math.random() - 0.5) * o2.up : Math.random() * 6.283; v = (o2.speed || 260) * (0.35 + Math.random() * 0.9); k._pt.push({ x: x * k.W, y: y * k.H, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, l: (o2.life || 0.6) * (0.6 + Math.random() * 0.7), s: (o2.size || 7) * (0.5 + Math.random() * 0.9), c: C[i % C.length], r: Math.random() * 6.3, g: o2.grav == null ? 420 : o2.grav, k: o2.kind || 'star' }); }
        if (k._pt.length > 150) k._pt.splice(0, k._pt.length - 150);
      },
      emoji: function (x, e, cx, cy, size) { x.font = Math.round(size) + 'px ' + EMOJI_FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, cx, cy + size * 0.06); },
      sprite: function (id, w, h, drawFn) {   // 絵を先に1回だけ描いて 使い回す(軽くするため)
        var key = id + ':' + w + 'x' + h; if (cache[key]) return cache[key];
        var c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); drawFn(c.getContext('2d'), c.width, c.height); return (cache[key] = c);
      },
      icon: function (canvas) { try { return '<img alt="" src="' + canvas.toDataURL() + '">'; } catch (e) { return ''; } },
      end: function () { finish(false); },   // 時間の前に おしまいにしたいとき
      _fx: [], _rp: [], _pt: [], _flash: null, _shake: 0, _stop: 0, yoi: 0, _say: 9
    };
    return k;
  }

  function resize() {
    if (!cv) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (kit) { kit.W = w; kit.H = h; if (G && G.resize) G.resize(kit); if (kit.phase !== 'play') { try { draw(); } catch (e) {} } }   // 向きを変えたとき、スタート画面・おしまい画面の うしろも 描き直す
  }
  function panel(html, btns) {
    var old = root.querySelector('.izg-panel'); if (old) old.remove();
    if (html == null) return null;
    var p = el('div', 'izg-panel', html), b = el('div', 'izg-btns');
    btns.forEach(function (x) { var bt = el('button', x[2] || 'izg-go', x[0]); bt.onclick = x[1]; b.appendChild(bt); });
    p.appendChild(b); root.appendChild(p); return p;
  }
  function secOf() { return (G && G.sec) || (D && D.sec) || 30; }
  function startScreen() {
    kit.phase = 'ready';
    var intro = ''; try { intro = G.intro ? G.intro(kit) : ''; } catch (e) {}
    var say = function () { koe('i_' + D.id, 0.25); };
    var pn = panel((opts.badge ? '<div class="izg-today">' + opts.badge + '</div>' : '') +
      '<h2>' + (G.title || D.name) + (G.ver ? ' <small style="font-size:13px;opacity:.7">' + G.ver + '</small>' : '') + '</h2>' + intro +
      (opts.best ? '<p>' + (opts.bestLabel || 'これまでの最高') + ': <b>' + opts.best + (D.unit || '点') + '</b></p>' : ''),
      [['▶ スタート', begin], ['やめる', close, 'izg-no']]);
    var de = pn.querySelector('.izd'); if (de) { de.insertAdjacentHTML('beforeend', '<button class="izd-koe" aria-label="もういちど 聞く">🔊</button>'); de.onclick = say; } say();
  }
  function begin() {
    panel(null); koe('yoi', 0.12);
    kit.t = 0; kit.score = 0; kit._fx = []; kit._rp = []; kit._pt = []; kit._flash = null; kit._shake = 0; kit._stop = 0; kit._shown = 0; kit.yoi = YOI; kit._say = 9; kit.phase = 'play'; kit.seed = opts.seed; oto('yoi');
    kit.combo('');
    snd('start', 0);
    G.start(kit, opts.seed);
    if (opts.onStart) opts.onStart();
    kit._last = performance.now(); loop();
  }
  function finish(aborted) {
    if (!kit || kit.phase !== 'play') { if (aborted) close(); return; }
    kit.phase = 'end'; cancelAnimationFrame(raf); draw();
    var score = Math.max(0, Math.round(kit.score)), mx = maxScore(D.id, opts.seed); if (mx != null) score = Math.min(score, mx);
    var msg = ''; try { msg = opts.onEnd ? opts.onEnd(score, !!aborted) || '' : ''; } catch (e) {}
    if (aborted) { close(); return; }
    var extra = ''; try { extra = G.result ? G.result(kit) || '' : ''; } catch (e) {}
    var neg = Math.round(kit.score) < 0 ? '<p style="opacity:.8;font-size:14px">(マイナスは 0' + (D.unit || '点') + 'になります)</p>' : '';   // 上の帯は −949点、おしまいは 0点 で 食いちがって見えた(11-23)
    var hs = 0; try { hs = G.hoshi ? G.hoshi(kit, score) : 0; } catch (e) {}
    koe(/新記録/.test(msg) ? 'shinkiroku' : 'owari', 0.9);
    var big = panel('<h2>おしまい!</h2>' + (hs ? '<div class="izg-hoshi">' + [1, 2, 3].map(function (i) { return '<i class="' + (i <= hs ? 'on' : '') + '" style="animation-delay:' + (0.25 + i * 0.22) + 's">★</i>'; }).join('') + '</div>' : '') + '<div class="izg-big" data-score="' + score + '"><span>' + score + '</span><small style="font-size:20px">' + (D.unit || '点') + '</small></div>' + neg +
      (extra ? '<p>' + extra + '</p>' : '') + (msg ? '<p class="izg-res">' + msg + '</p>' : ''),
      opts.endButtons ? opts.endButtons(score, { again: function () { begin(); }, close: close }) : [['もう一回', function () { opts.best = Math.max(opts.best || 0, score); begin(); }], ['もどる', close, 'izg-no']]);
    countUp(big.querySelector('.izg-big'), score);
  }
  function countUp(el2, score) {   // おしまいの点が 0から 数え上がる
    var sp = el2.querySelector('span'), t0 = performance.now(), L = Math.min(900, 300 + score * 3), lastI = -1; if (!score) { snd('end', 0); return; }
    (function f() {
      if (!document.body.contains(el2)) return; var u = Math.min(1, (performance.now() - t0) / L), v = Math.round(score * (1 - Math.pow(1 - u, 2.4))), i = Math.floor(u * 9); sp.textContent = v;
      if (i !== lastI && u < 1) { lastI = i; oto('count', i); } if (u < 1) requestAnimationFrame(f); else { el2.classList.add('pon'); snd('end', score); }
    })();
    setTimeout(function () { if (document.body.contains(el2)) sp.textContent = score; }, L + 400);
  }
  function loop() {
    raf = requestAnimationFrame(loop);
    var now = performance.now(), dt = Math.min(0.25, (now - kit._last) / 1000); kit._last = now;   // 遅いスマホでも 30秒は30秒
    if (document.hidden) return;
    if (kit.yoi > 0) { kit.yoi -= dt; if (G.idle) G.idle(kit, dt); if (kit.yoi <= 0) { kit.yoi = 0; kit._say = 0; oto('hajime'); koe('hajime'); kit.buzz(25); kit.shake(0.4); } }   // よーい… はじめ!(この間は 遊びは 進まない)
    else if (kit._stop > 0) kit._stop -= dt;
    else { kit.t += dt; G.update(kit, dt); }
    if (!kit) return; kit._say += dt;
    kit._fx.forEach(function (f) { f.t += dt; if (f.t > 0.14) f.y -= dt * 0.075; f.a -= dt * 1.4; }); kit._fx = kit._fx.filter(function (f) { return f.a > 0; });
    kit._rp.forEach(function (r) { r.t += dt; }); kit._rp = kit._rp.filter(function (r) { return r.t < 0.38; });
    kit._pt.forEach(function (q) { q.t += dt; q.vy += q.g * dt; q.vx *= 1 - dt * 1.8; q.vy *= 1 - dt * 1.2; q.x += q.vx * dt; q.y += q.vy * dt; q.r += dt * 5; }); kit._pt = kit._pt.filter(function (q) { return q.t < q.l; });
    if (kit._flash) { kit._flash.a -= dt * (kit._flash.a > 1 ? 2 : 3); if (kit._flash.a <= 0) kit._flash = null; }
    kit._shake = Math.max(0, kit._shake - dt * (kit._shake > 1 ? 2.5 : 5));
    var sb = root.querySelector('#izgScore'), sc = Math.round(kit.score); if (kit._shown !== sc) { var df = sc - kit._shown; kit._shown = Math.abs(df) < 2 ? sc : kit._shown + (df > 0 ? Math.ceil(df * Math.min(1, dt * 14)) : Math.floor(df * Math.min(1, dt * 14))); sb.textContent = kit._shown; }   // 点数は くるくる増える
    if (kit._sc !== sc) { if (kit._sc != null && sc > kit._sc) { sb.classList.remove('pon'); void sb.offsetWidth; sb.classList.add('pon'); } kit._sc = sc; if (!sc) sb.textContent = kit._shown = 0; }
    root.querySelector('#izgTime').textContent = Math.max(0, Math.ceil(secOf() - kit.t));
    draw();
    if (kit.phase === 'play' && kit.t >= secOf()) finish(false);
  }
  function draw() {
    var W = kit.W, H = kit.H, sx = kit._shake ? Math.sin(kit.t * 90) * 6 * kit._shake : 0, sy = kit._shake > 1 ? Math.cos(kit.t * 70) * 5 * (kit._shake - 1) : 0;
    g.save(); g.translate(sx, sy);
    G.draw(kit, g, W, H);
    kit._rp.forEach(function (r) { var u = r.t / 0.38, e = 1 - (1 - u) * (1 - u); g.strokeStyle = 'rgba(' + r.c + ',' + (1 - u) * 0.9 + ')'; g.lineWidth = 7 * (1 - u) + 1; g.beginPath(); g.arc(r.x * W, r.y * H, (10 + 46 * e) * r.b, 0, 6.3); g.stroke(); if (u < 0.35) { g.fillStyle = 'rgba(' + r.c + ',' + (0.35 - u) + ')'; g.beginPath(); g.arc(r.x * W, r.y * H, 26 * r.b, 0, 6.3); g.fill(); } });
    kit._pt.forEach(function (q) {
      var u = q.t / q.l, s2 = q.s * (1 - u * u); g.globalAlpha = Math.min(1, (1 - u) * 2.2); g.fillStyle = q.c; g.beginPath();
      if (q.k === 'dot') g.arc(q.x, q.y, s2, 0, 6.3);
      else if (q.k === 'petal') g.ellipse(q.x, q.y, s2, s2 * (0.35 + 0.4 * Math.abs(Math.sin(q.r))), q.r, 0, 6.3);
      else { for (var i = 0; i < 8; i++) { var rr = i % 2 ? s2 * 0.38 : s2 * 1.25, a = q.r + i * 0.7854; g[i ? 'lineTo' : 'moveTo'](q.x + Math.cos(a) * rr, q.y + Math.sin(a) * rr); } g.closePath(); }
      g.fill();
    }); g.globalAlpha = 1;
    kit._fx.forEach(function (f) {
      var sz = f.big === 2 ? 50 : f.big ? 35 : 25, pop = f.t < 0.09 ? 0.45 + f.t / 0.09 * 0.85 : f.t < 0.2 ? 1.3 - (f.t - 0.09) / 0.11 * 0.3 : 1; g.globalAlpha = Math.max(0, Math.min(1, f.a * 1.6)); g.font = sz + 'px ' + FONT;
      var wd = g.measureText(f.s).width; var mx = (W / 2 - 12) / 0.57; if (wd > mx) { sz *= mx / wd; wd = mx; } var hw = wd * 0.57 + 14, x = Math.max(hw, Math.min(W - hw, f.x * W));
      g.save(); g.translate(x, f.y * H); g.scale(pop, pop); moji(g, f.s, 0, 0, sz, f.c, 'rgba(70,20,16,.92)', f.big ? 9 : 6.5); g.restore(); g.globalAlpha = 1;
    });
    if (kit.phase === 'play' && kit.yoi > 0) {
      var ty = YOI - kit.yoi, en = Math.min(1, ty / 0.18); g.fillStyle = 'rgba(169,36,25,' + 0.82 * en + ')'; g.fillRect(-20, H * 0.43 - 46 * en, W + 40, 92 * en); g.fillStyle = 'rgba(243,183,59,' + en + ')'; g.fillRect(-20, H * 0.43 - 46 * en - 4, W + 40, 4); g.fillRect(-20, H * 0.43 + 46 * en, W + 40, 4);
      g.save(); g.translate(W / 2, H * 0.43); var q2 = ty < 0.16 ? 0.5 + ty / 0.16 * 0.65 : 1.15 - Math.min(0.15, (ty - 0.16) * 0.5); g.scale(q2, q2); moji(g, 'よーい…', 0, 2, 50, '#fff8ea', '#6d130b', 9); g.restore();
    } else if (kit.phase === 'play' && kit._say < 0.55) { var q3 = kit._say < 0.1 ? 0.6 + kit._say * 8 : 1.4 + (kit._say - 0.1) * 0.5; g.save(); g.globalAlpha = Math.min(1, (0.55 - kit._say) * 4); g.translate(W / 2, H * 0.43); g.scale(q3, q3); moji(g, 'はじめ!', 0, 0, 50, '#ffe27a', '#a92419', 11); g.restore(); g.globalAlpha = 1; }
    g.restore();
    if (kit._flash) { g.fillStyle = 'rgba(' + kit._flash.c + ',' + (Math.min(1, kit._flash.a) * 0.3 + Math.max(0, kit._flash.a - 1) * 0.2) + ')'; g.fillRect(0, 0, W, H); }
  }
  function pos(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; }

  function open(o) {
    if (root) return;
    opts = o || {};
    D = def(opts.game, opts.any) || today(opts.game) || null;
    if (!D) return;
    root = el('div', null, '<div class="izg-top"><span>' + (D.icon || '🎮') + ' <b id="izgScore">0</b><span class="izg-u">' + (D.unit || '点') + '</span></span><span class="izg-combo"></span><span' + (D.noTimer ? ' style="display:none"' : '') + '>残り <b id="izgTime">' + (D.sec || 30) + '</b>秒</span></div><canvas></canvas><div class="izg-wait">じゅんび中…</div>');
    root.id = 'izg';
    var x = el('button', 'izg-x', '✕ やめる'); x.onclick = function () { if (kit && kit.phase === 'play') finish(true); else close(); }; root.appendChild(x);
    document.body.appendChild(root);
    cv = root.querySelector('canvas'); g = cv.getContext('2d');
    var mine = root;
    load(D.id).then(function (game) {
      if (root !== mine) return;   // 読みこみ中に やめた
      G = game; kit = makeKit(); kit.g = g; kit.root = root; kit.canvas = cv;
      var w = root.querySelector('.izg-wait'); if (w) w.remove();
      resize(); window.addEventListener('resize', resize);
      cv.addEventListener('pointerdown', function (e) {
        try { cv.setPointerCapture(e.pointerId); } catch (e2) {} if (!kit || kit.phase !== 'play') return; var q = pos(e);
        if (kit.yoi > 0) { kit.ripple(q.x, q.y); oto('touch'); return; }   // よーい の間は まだ 始まらない
        if (!G.noRipple) kit.ripple(q.x, q.y); if (G && G.pointer) G.pointer(kit, q, 'down', e);
      });   // 指が 画面の外に出ても はなした所まで 受け取る
      cv.addEventListener('pointermove', function (e) { if (G && G.pointer && !kit.yoi && (e.buttons || e.pointerType === 'touch')) G.pointer(kit, pos(e), 'move', e); });
      cv.addEventListener('pointerup', function (e) { if (G && G.pointer) G.pointer(kit, pos(e), 'up', e); });
      cv.addEventListener('pointercancel', function (e) { if (G && G.pointer) G.pointer(kit, pos(e), 'cancel', e); });   // スマホの 通知・ホームのスワイプで 指が とりけされたとき(11-22 ボウリングが「はなすと投げる」のまま止まっていた)
      window.addEventListener('keydown', onKey);
      try { if (document.fonts && document.fonts.load) document.fonts.load('30px OsG', 'あア1').then(function () { if (kit && kit.phase !== 'play') try { draw(); } catch (e) {} }, function () {}); } catch (e) {}
      if (G.init) G.init(kit);
      draw(); startScreen();
    }).catch(function (e) {
      if (root !== mine) return;
      var w = root.querySelector('.izg-wait'); if (!w) { w = el('div', 'izg-wait'); root.appendChild(w); } w.style.cssText = 'width:80%;text-align:center;line-height:1.8';
      w.textContent = e && e.no3d ? 'このスマホでは 立体のゲームが 動きませんでした。ほかのスマホで おためしください' : 'ゲームを読みこめませんでした。電波を たしかめて、もう一度 おためしください';
    });
  }
  function onKey(e) { if (kit && kit.phase === 'play' && !kit.yoi && G && G.key) G.key(kit, e.key); }
  function close() {
    if (!root) return;
    try { if (window.OTO) window.OTO.damare(); } catch (e) {}
    cancelAnimationFrame(raf); window.removeEventListener('resize', resize); window.removeEventListener('keydown', onKey);
    if (G && G.stop) { try { G.stop(kit); } catch (e) {} }
    root.remove(); root = cv = g = null; kit = null; G = null; var o = opts; opts = null; D = null;
    if (o && o.onClose) o.onClose();
  }
  function maxScore(id, seed) { var gm = GAMES[id]; if (!gm || !gm.maxScore) return gm ? 99999 : null; try { return gm.maxScore(seed); } catch (e) { return null; } }

  window.IZGAME = {
    list: cfg, today: today, def: def, load: load, open: open,
    abort: function () { if (!root) return; if (kit && kit.phase === 'play') finish(true); else close(); },
    isOpen: function () { return !!root; },
    maxScore: maxScore,
    sec: function (id) { var d = def(id); return (GAMES[id] && GAMES[id].sec) || (d && d.sec) || 30; },
    register: function (game) { if (game && game.id) GAMES[game.id] = game; },
    _games: GAMES, _dayIndex: dayIndex, _rngOf: rng
  };
})();

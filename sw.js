'use strict';
/* オフラインでも遊べるようにする(ホーム画面に入れたあと、電波がなくても起動する)。
   画面(index.html・js/)・4つのゲーム(games/)・絵(img/)・字(font/)・立体の部品(vendor/three)・アイコン類を覚えておく。
   ゲームを直しただけなら VERSION は そのままでいい(開くたびに、まずネットで最新を取りにいくので)。
   音楽(bgm/)は 重いので 先には 覚えない。1回 鳴った曲から 覚える。
   FILES(覚えるファイル)を変えたときだけ VERSION を 1つ上げる(古い覚えを 一斉に捨てる)。 */
const VERSION = 'oshogatsu-v3';
const FILES = ['./', 'index.html', 'install.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'maskable-512.png', 'apple-touch-icon.png',
  'js/oto.js', 'js/game-kit.js', 'js/taikai.js', 'games/_3d.js', 'games/joya.js', 'games/tako.js', 'games/mochi.js', 'games/karuta.js', 'img/karuta.webp', 'img/byobu.jpg', 'font/rocknroll.woff', 'koe/koe.m4a',
  'vendor/three/build/three.module.js', 'vendor/three/build/three.core.js', 'shots/1.jpg', 'shots/2.jpg', 'shots/3.jpg', 'shots/4.jpg', 'shots/5.jpg'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

/* 開くときは まずネットで最新を取りにいく。つながらなければ 覚えているものを出す。 */
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('index.html')))
  );
});

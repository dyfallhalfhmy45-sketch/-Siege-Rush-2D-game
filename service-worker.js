'use strict';
/* عامل الخدمة: يخزّن ملفات اللعبة لتعمل دون اتصال. ارفع رقم VERSION عند كل تحديث. */
const VERSION = 'qantara-v5-7';
const FILES = [
  './',
  'index.html',
  'legal.html',
  'manifest.json',
  'css/style.css',
  'js/art.js',
  'js/battle.js',
  'js/cloud.js',
  'js/core.js',
  'js/data.js',
  'js/duel.js',
  'js/engine.js',
  'js/gen.js',
  'js/interior.js',
  'js/main.js',
  'js/modes.js',
  'js/modes2.js',
  'js/modes3.js',
  'js/net.js',
  'js/puzzles.js',
  'js/race.js',
  'js/social.js',
  'js/tutorial.js',
  'js/views.js',
  'js/village.js',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return; // الخطوط وPeerJS وSupabase تمر مباشرة للشبكة
  e.respondWith(
    fetch(r)
      .then(res => {
        const cp = res.clone();
        caches.open(VERSION).then(c => c.put(r, cp));
        return res;
      })
      .catch(() => caches.match(r).then(m => m || caches.match('./index.html')))
  );
});

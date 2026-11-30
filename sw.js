/* 聊天手帐的 service worker：把程序存在设备上，没网也能打开。
   每次发布新版本都要改 VERSION（日期加序号），设备才会发现有更新。 */
const VERSION = '2026-11-30-6';
const CACHE = 'chat-notebook-' + VERSION;
const FONTS = 'chat-notebook-fonts';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon.svg', './icons/apple-touch-icon.png', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))));
});

// 页面上点了「有新版本，点一下更新」才换成新版本，不会在用的时候突然变
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('chat-notebook-') && k !== CACHE && k !== FONTS).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    // 程序本身：先用存好的，没有再上网拿
    if (r.mode === 'navigate') {
      e.respondWith(caches.match('./index.html', { cacheName: CACHE }).then(x => x || fetch(r)));
    } else {
      e.respondWith(caches.match(r, { ignoreSearch: true }).then(x => x || fetch(r)));
    }
    return;
  }
  // 标题用的中文字体被切成很多小块：用到哪块存哪块，下次没网也能显示
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith((async () => {
      const c = await caches.open(FONTS);
      const hit = await c.match(r, { ignoreVary: true });
      if (hit) return hit;
      const res = await fetch(r);
      if (res.ok || res.type === 'opaque') c.put(r, res.clone()).catch(() => {});
      return res;
    })());
  }
});

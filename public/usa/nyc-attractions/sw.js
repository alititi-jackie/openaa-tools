// Retire the old address PWA in its original scope. Other tools keep their own caches.
const scope = new URL(self.registration.scope);
const offlinePage = '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>纽约地址导航已迁移</title><h1>纽约地址导航已迁移</h1><p>当前离线。恢复联网后会打开新的导航页。</p><a href="./">重新连接</a><script>addEventListener("online",()=>location.reload())</script></html>';
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(key => key.startsWith('openaa-nyc-attractions-')).map(key => caches.delete(key)));
  await self.clients.claim();

})()));
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.mode === 'navigate' && url.origin === scope.origin && url.pathname === scope.pathname) {
    event.respondWith(fetch(event.request,{cache:'no-store'}).catch(() =>
      new Response(offlinePage,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})));
  }
});

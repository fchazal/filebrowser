// Service worker of the installed app: the interface opens at once, and a clear page is shown without a connection.
// Your files are never kept here.
const CACHE = 'files-@V@';
self.addEventListener('install', e => { e.waitUntil(self.skipWaiting()); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('files-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const offline = () => new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>No connection</title><style>:root{color-scheme:light dark}body{font:16px/1.5 system-ui,sans-serif;display:grid;place-items:center;height:100vh;margin:0;text-align:center}h1{font-size:22px;font-weight:600}a{display:inline-block;margin-top:12px;padding:10px 24px;border-radius:20px;background:#0b5fc4;color:#fff;text-decoration:none;font-weight:600}</style><div><h1>The server cannot be reached</h1><p>Check your connection, then try again.</p><a href="">Try again</a></div>`, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode === 'navigate') { if (!/\/(api|dav)\//.test(u.pathname)) e.respondWith(fetch(e.request).catch(offline)); return; }
  // Files of the interface: their address changes with each version, so the copy is always right.
  if (u.pathname.includes('/public/static/drive/') && u.searchParams.get('v')) e.respondWith(caches.open(CACHE).then(async c => (await c.match(e.request)) || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })));
});

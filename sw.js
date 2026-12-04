/* sw.js — permite instalar o app e abrir sem internet. Nenhum dado financeiro passa por aqui.
   Arquivos do app: busca na rede primeiro (pega atualizações) e usa a cópia guardada se estiver sem internet.
   SheetJS (Excel, versão fixa): guardado no primeiro uso. */
const VERSAO = 'financas-v1.0.1';
const ARQUIVOS = ['./', './index.html', './manifest.webmanifest', './icone.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSAO) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    e.respondWith((async () => {
      try {
        const r = await fetch(req, { cache: 'no-cache' });
        if (r.ok) (await caches.open(VERSAO)).put(req, r.clone());
        return r;
      } catch (err) {
        const c = await caches.match(req, { ignoreSearch: true });
        if (c) return c;
        if (req.mode === 'navigate') return caches.match('./index.html');
        throw err;
      }
    })());
  } else if (url.hostname === 'cdn.sheetjs.com') {
    e.respondWith((async () => {
      const c = await caches.match(req);
      if (c) return c;
      const r = await fetch(req);
      if (r.ok) (await caches.open(VERSAO)).put(req, r.clone());
      return r;
    })());
  }
});

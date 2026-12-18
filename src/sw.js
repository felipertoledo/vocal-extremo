/* Service worker do Curso de vocal extremo: deixa o site abrir sem internet depois da primeira visita.
   A página (index.html) é buscada na rede primeiro, para receber atualizações, e cai no cache quando não há conexão.
   Ícones, manifesto e fontes vão do cache primeiro.
   Este arquivo é o modelo: build.py preenche a versão e a lista de arquivos e grava sw.js na raiz. */
const CACHE = 'vocal-extremo-/*VERSAO*/';
const NUCLEO = /*ARQUIVOS*/;

self.addEventListener('install', ev => {
  ev.waitUntil(caches.open(CACHE).then(c => c.addAll(NUCLEO)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', ev => {
  ev.waitUntil(
    caches.keys()
      .then(nomes => Promise.all(nomes.filter(n => n.startsWith('vocal-extremo-') && n !== CACHE).map(n => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', ev => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const guardar = resp => {
    if (resp && resp.ok) {
      const copia = resp.clone();
      caches.open(CACHE).then(c => c.put(req, copia));
    }
    return resp;
  };

  if (req.mode === 'navigate' || /\/(index\.html)?$/.test(url.pathname)) {
    ev.respondWith(fetch(req).then(guardar).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
    return;
  }
  ev.respondWith(caches.match(req).then(r => r || fetch(req).then(guardar)));
});

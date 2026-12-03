/* Service worker do Helper.
   Estratégia: rede primeiro (para teres sempre a versão mais recente) e
   cache como reserva, para o site abrir mesmo sem internet.
   Ao publicar alterações, muda a versão em CACHE. */
const CACHE = 'helper-v16';
const PRECACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/css/style.css',
  './assets/css/melhorias.css',
  './assets/css/novidades.css',
  './assets/css/minigames.css',
  './assets/js/app.js',
  './assets/js/extras.js',
  './assets/js/dados.js',
  './assets/js/ferramentas.js',
  './assets/js/novidades.js',
  './assets/js/financas.js',
  './assets/js/minigames.js',
  './assets/js/router.js',
  './assets/js/ui.js',
  './assets/img/favicon.svg'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (_) { return; }
  // Só tratamos ficheiros do próprio site; as APIs externas seguem diretas à rede.
  if (url.origin !== self.location.origin) return;

  e.respondWith(
    fetch(req, { cache: 'reload' })
      .then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => {
        const acceptsHTML = (req.headers.get('accept') || '').indexOf('text/html') !== -1;
        if (req.mode === 'navigate' || acceptsHTML) {
          return caches.match(req).then((hit) => hit || caches.match('./index.html'));
        }
        // Nunca devolver HTML no lugar de CSS, JS ou imagens: isso parte a página.
        return Response.error();
      })
  );
});

// ===== Service Worker: cache offline do English Path =====
// Estratégia: "rede primeiro, cache como reserva". Com internet você recebe a versão nova;
// sem internet, o app abre do cache (depois da primeira visita).
const CACHE_NAME = "english-path-v4";
const CORE_FILES = [
  "./", "./index.html", "./style.css", "./terminal.css", "./path.css",
  "./app.js", "./path.js", "./course.js", "./talk.js", "./course.css", "./speak.js", "./terminal.js", "./audio.js", "./mobilenav.js",
  "./manifest.webmanifest", "./icon-192.png", "./icon-512.png",
];
const DATA_FILES = [
  "test", "a1", "a2", "b1", "b2", "c1", "us", "phr", "tips",
].flatMap((id) => [
  `./data/${id}.json`, `./data/${id}-study.json`, `./data/${id}-deep.json`, `./data/${id}-terminal.json`,
]).concat([
  "./data/daily-tips.json", "./data/course.json", "./data/talk.json", "./data/phr-extra.json", "./data/phr-sections-extra.json", "./data/phr-terminal-extra.json",
]);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      // Cada arquivo é buscado individualmente: um 404 isolado (arquivo opcional que não existe)
      // não deve impedir a instalação do restante do cache.
      Promise.all(
        CORE_FILES.concat(DATA_FILES).map((url) =>
          cache.add(url).catch(() => { /* arquivo opcional ausente, ignora */ })
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Rede primeiro (conteúdo novo aparece na hora); sem internet, usa o cache.
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET" || !event.request.url.startsWith(self.location.origin)) return;
  event.respondWith(
    fetch(event.request)
      .then((resp) => {
        if (resp && resp.ok) {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return resp;
      })
      .catch(() => caches.match(event.request).then((c) => c || new Response("offline", { status: 503 })))
  );
});

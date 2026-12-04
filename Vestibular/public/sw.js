/* Service worker do Rumo à UFRGS (etapa 8).
 * - Arquivos do build (/_next/static), fontes e imagens: cache primeiro (nunca mudam de nome).
 * - Páginas: rede primeiro; sem internet, a última cópia salva ou a página /offline.
 * - Nada de outros domínios (Supabase, Gemini) passa por aqui.
 * Para forçar todos os aparelhos a limparem o cache, mude VERSAO. */
const VERSAO = "v1";
const ESTATICO = `estatico-${VERSAO}`;
const PAGINAS = `paginas-${VERSAO}`;
const MAX_PAGINAS = 80;

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(PAGINAS).then((c) => c.addAll(["/offline", "/manifest.webmanifest", "/icon.svg"])).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n !== ESTATICO && n !== PAGINAS).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

async function limitar(nome, max) {
  const cache = await caches.open(nome);
  const chaves = await cache.keys();
  for (let i = 0; i < chaves.length - max; i++) await cache.delete(chaves[i]);
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/auth") || url.pathname === "/login") return;

  const estatico =
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icones/") ||
    url.pathname.startsWith("/aulas/") ||
    /\.(?:woff2?|svg|png|jpg|jpeg|webp|gif)$/.test(url.pathname);

  if (estatico) {
    e.respondWith(
      caches.open(ESTATICO).then(async (cache) => {
        const salvo = await cache.match(req);
        if (salvo) return salvo;
        const resp = await fetch(req);
        if (resp.ok) cache.put(req, resp.clone());
        return resp;
      }),
    );
    return;
  }

  // Navegação entre páginas (HTML) e dados do React Server Components.
  const pagina = req.mode === "navigate";
  const rsc = req.headers.get("RSC") === "1";
  if (!pagina && !rsc) return;

  e.respondWith(
    (async () => {
      try {
        const resp = await fetch(req);
        // Só guarda páginas que abriram de verdade (não redirecionamentos para o login).
        if (pagina && resp.ok && !resp.redirected) {
          const cache = await caches.open(PAGINAS);
          await cache.put(req, resp.clone());
          limitar(PAGINAS, MAX_PAGINAS);
        }
        return resp;
      } catch (erro) {
        if (!pagina) throw erro;
        const cache = await caches.open(PAGINAS);
        return (await cache.match(req, { ignoreSearch: true })) || (await cache.match("/offline")) || Response.error();
      }
    })(),
  );
});

// Service worker do Reciclaki.
// - Páginas: sempre a rede primeiro; sem internet, a última cópia das telas públicas ou a tela offline.
// - Arquivos do build (/_next/static): têm hash no nome, então o cache nunca fica velho.
// - Consultas públicas (pontos, materiais, painel): rede primeiro, cópia local sem internet.
// Nunca guarda telas nem respostas da conta (perfil, descartes, resgates, denúncias, sessão).
const VERSAO = 'v2';
const CACHE_PAGINAS = `reciclaki-paginas-${VERSAO}`;
const CACHE_ESTATICOS = `reciclaki-estaticos-${VERSAO}`;
const CACHE_DADOS = 'reciclaki-dados';
const CACHES = [CACHE_PAGINAS, CACHE_ESTATICOS, CACHE_DADOS];

const PAGINA_OFFLINE = '/offline.html';
const PAGINAS_PUBLICAS = ['/mapa', '/materiais', '/painel', '/recompensas'];
const DADOS_PUBLICOS = /^\/api\/(pontos|pontos\/[a-f\d]{24}|materiais|painel|recompensas)$/;
const MAX_ESTATICOS = 200;

async function preparar() {
  const paginas = await caches.open(CACHE_PAGINAS);

  await paginas.add(PAGINA_OFFLINE);

  // O início abre sem internet já na primeira instalação. Se falhar, a tela offline cobre.
  try {
    const resposta = await fetch('/mapa');

    if (!resposta.ok) return;

    const html = await resposta.clone().text();
    const arquivos = new Set(html.match(/\/_next\/static\/[^"'\\ ]+\.(?:js|css|woff2)/g));
    const estaticos = await caches.open(CACHE_ESTATICOS);

    await paginas.put('/mapa', resposta);
    await Promise.allSettled([...arquivos, '/logo-reciclaki-simbolo.png'].map((url) => estaticos.add(url)));
  } catch {
    // Sem rede durante a instalação.
  }
}

self.addEventListener('install', (evento) => {
  evento.waitUntil(preparar());
  self.skipWaiting();
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((nomes) =>
        Promise.all(nomes.filter((n) => !CACHES.includes(n)).map((n) => caches.delete(n))),
      )
      .then(() => self.clients.claim()),
  );
});

async function abrirPagina(evento, caminho) {
  const cache = await caches.open(CACHE_PAGINAS);

  try {
    const resposta = await fetch(evento.request);

    if (resposta.ok && !resposta.redirected && PAGINAS_PUBLICAS.includes(caminho)) {
      evento.waitUntil(cache.put(caminho, resposta.clone()));
    }

    return resposta;
  } catch {
    return (await cache.match(caminho)) ?? (await cache.match(PAGINA_OFFLINE));
  }
}

async function buscarEstatico(evento) {
  const cache = await caches.open(CACHE_ESTATICOS);
  const guardado = await cache.match(evento.request);

  if (guardado) return guardado;

  const resposta = await fetch(evento.request);

  if (resposta.ok) {
    const copia = resposta.clone();

    evento.waitUntil(
      cache.put(evento.request, copia).then(async () => {
        const chaves = await cache.keys();

        // Cada publicação traz arquivos novos: descarta os mais antigos.
        await Promise.all(
          chaves.slice(0, Math.max(0, chaves.length - MAX_ESTATICOS)).map((c) => cache.delete(c)),
        );
      }),
    );
  }

  return resposta;
}

async function buscarDados(evento, caminho) {
  const cache = await caches.open(CACHE_DADOS);

  try {
    const resposta = await fetch(evento.request);

    // A chave é só o caminho: as coordenadas da pessoa não ficam gravadas no aparelho.
    if (resposta.ok) evento.waitUntil(cache.put(caminho, resposta.clone()));

    return resposta;
  } catch (erro) {
    const guardado = await cache.match(caminho);

    if (guardado) return guardado;
    throw erro;
  }
}

self.addEventListener('fetch', (evento) => {
  const { request } = evento;
  const url = new URL(request.url);

  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') evento.respondWith(abrirPagina(evento, url.pathname));
  else if (/^\/(_next\/static\/|icones\/|marcadores\/|logo-)/.test(url.pathname)) {
    evento.respondWith(buscarEstatico(evento));
  } else if (DADOS_PUBLICOS.test(url.pathname)) {
    evento.respondWith(buscarDados(evento, url.pathname));
  }
});

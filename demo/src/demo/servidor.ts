import { ROTAS } from './rotas';
import { guardarCookie, lerCookies } from './sessao';

type Handler = (req: Request, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>;

// Endereço de faz de conta: nada sai do navegador. Precisa ser https porque o app exige foto em https.
const ORIGEM = 'https://demonstracao.reciclaki';

function encontrar(caminho: string) {
  const partes = caminho.replace(/\/$/, '').split('/');
  // Trechos fixos vêm antes dos variáveis: /denuncias/minhas não pode cair em /denuncias/[protocolo].
  const rotas = Object.keys(ROTAS).sort((a, b) => a.split('[').length - b.split('[').length);

  for (const rota of rotas) {
    const molde = rota.split('/');

    if (molde.length !== partes.length) continue;

    const params: Record<string, string> = {};
    const bate = molde.every((trecho, i) => {
      if (!trecho.startsWith('[')) return trecho === partes[i];
      params[trecho.slice(1, -1)] = decodeURIComponent(partes[i]);

      return true;
    });

    if (bate) return { carregar: ROTAS[rota], params };
  }

  return null;
}

const erro = (status: number, codigo: string, mensagem: string) =>
  Response.json({ erro: { codigo, mensagem, campos: {} } }, { status });

async function responder(caminho: string, init: RequestInit = {}): Promise<Response> {
  const { abrirBanco, conferirOutrasAbas } = await import('./banco-local');

  conferirOutrasAbas();
  await abrirBanco();

  const req = new Request(`${ORIGEM}${caminho}`, { method: init.method, body: init.body, headers: init.headers });
  const headers = new Headers(req.headers);
  const cookies = Object.entries(lerCookies()).map(([nome, valor]) => `${nome}=${valor}`);

  if (cookies.length > 0) headers.set('cookie', cookies.join('; '));
  Object.defineProperty(req, 'headers', { value: headers });

  const rota = encontrar(new URL(req.url).pathname);
  const handler = rota && ((await rota.carregar())[req.method] as Handler | undefined);

  if (!rota || !handler) return erro(404, 'NAO_ENCONTRADO', 'Rota não encontrada.');

  const resposta = await handler(req, { params: Promise.resolve(rota.params) });

  guardarCookie(resposta.headers.get('set-cookie'));

  return resposta;
}

let instalado = false;

/** As chamadas do app a /api passam a ser respondidas pelas próprias rotas, dentro da página. */
export function instalarServidor(): void {
  if (instalado || typeof window === 'undefined') return;
  instalado = true;

  const fetchDaRede = window.fetch.bind(window);

  window.fetch = async (entrada, init) => {
    if (typeof entrada !== 'string' || !entrada.startsWith('/api/')) return fetchDaRede(entrada, init);
    try {
      return await responder(entrada, init);
    } catch (e) {
      console.error('[demo] falha no servidor do navegador:', e);

      return erro(
        500,
        'ERRO_INTERNO',
        'A demonstração não conseguiu abrir os dados neste navegador. Recarregue a página.',
      );
    }
  };
}

instalarServidor();

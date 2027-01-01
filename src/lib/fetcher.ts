// src/lib/fetcher.ts
export class ApiErro extends Error {
  readonly codigo: string;
  readonly campos: Record<string, string>;
  readonly status: number;

  constructor(codigo: string, mensagem: string, campos: Record<string, string>, status: number) {
    super(mensagem);
    this.name = 'ApiErro';
    this.codigo = codigo;
    this.campos = campos;
    this.status = status;
  }
}

export interface OpcoesApi {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  corpo?: unknown;
  formData?: FormData;
  redirecionarSeNaoAutenticado?: boolean;
}

const MENSAGEM_REDE = 'Não foi possível conectar. Verifique sua internet e tente novamente.';
const MENSAGEM_INESPERADA = 'Erro inesperado. Tente novamente em instantes.';

function irParaLogin(): void {
  if (typeof window === 'undefined') return;

  const { pathname, search } = window.location;

  if (pathname === '/entrar') return;

  const proxima = encodeURIComponent(`${pathname}${search}`);

  window.location.assign(`/entrar?proxima=${proxima}`);
}

async function lerErro(resposta: Response): Promise<ApiErro> {
  try {
    const json = (await resposta.json()) as {
      erro?: { codigo?: string; mensagem?: string; campos?: Record<string, string> };
    };

    return new ApiErro(
      json.erro?.codigo ?? 'ERRO_INTERNO',
      json.erro?.mensagem ?? MENSAGEM_INESPERADA,
      json.erro?.campos ?? {},
      resposta.status,
    );
  } catch {
    return new ApiErro('ERRO_INTERNO', MENSAGEM_INESPERADA, {}, resposta.status);
  }
}

export async function api<T>(url: string, opcoes: OpcoesApi = {}): Promise<T> {
  const { method = 'GET', corpo, formData, redirecionarSeNaoAutenticado = true } = opcoes;
  const temJson = corpo !== undefined && formData === undefined;

  let resposta: Response;

  try {
    resposta = await fetch(url, {
      method,
      credentials: 'same-origin',
      headers: temJson ? { 'Content-Type': 'application/json' } : undefined,
      body: formData ?? (temJson ? JSON.stringify(corpo) : undefined),
    });
  } catch {
    throw new ApiErro('REDE', MENSAGEM_REDE, {}, 0);
  }

  if (resposta.status === 204) return undefined as T;
  if (!resposta.ok) {
    const erro = await lerErro(resposta);

    if (erro.status === 401 && erro.codigo === 'NAO_AUTENTICADO' && redirecionarSeNaoAutenticado) {
      irParaLogin();
    }
    throw erro;
  }

  return (await resposta.json()) as T;
}

export function ehApiErro(valor: unknown): valor is ApiErro {
  return valor instanceof ApiErro;
}

export function montarQuery(
  parametros: Record<string, string | number | boolean | null | undefined>,
): string {
  const query = new URLSearchParams();

  for (const [chave, valor] of Object.entries(parametros)) {
    if (valor !== undefined && valor !== null && valor !== '') query.set(chave, String(valor));
  }

  const texto = query.toString();

  return texto ? `?${texto}` : '';
}

const MENSAGEM_PADRAO = 'Não foi possível concluir agora. Tente novamente.';

/** Mensagem em português para mostrar ao usuário; usa a da API quando houver. */
export function mensagemDeErro(erro: unknown): string {
  return ehApiErro(erro) ? erro.message : MENSAGEM_PADRAO;
}

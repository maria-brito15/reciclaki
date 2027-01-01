// src/lib/restheart.ts
import { ObjectId } from '@/models/comum';
import { config } from './config';

export type Documento = Record<string, unknown> & { _id?: unknown };

type DefinicaoIndice = {
  nome: string;
  chaves: Record<string, 1 | -1 | '2dsphere'>;
  unico?: boolean;
};

const INDICES: Record<string, DefinicaoIndice[]> = {
  tiposMateriais: [{ nome: 'nome_1', chaves: { nome: 1 }, unico: true }],
  organizacoes: [{ nome: 'cnpj_1', chaves: { cnpj: 1 }, unico: true }],
  usuarios: [
    { nome: 'cpf_1', chaves: { cpf: 1 }, unico: true },
    { nome: 'email_1', chaves: { email: 1 }, unico: true },
  ],
  pontosColeta: [
    { nome: 'localizacao_2dsphere', chaves: { localizacao: '2dsphere' } },
    {
      nome: 'situacao_1_materiaisAceitos.tipoMaterialId_1',
      chaves: { situacao: 1, 'materiaisAceitos.tipoMaterialId': 1 },
    },
  ],
  descartes: [
    { nome: 'usuarioId_1_dataHora_-1', chaves: { usuarioId: 1, dataHora: -1 } },
    { nome: 'pontoColetaId_1', chaves: { pontoColetaId: 1 } },
    { nome: 'dataHora_1', chaves: { dataHora: 1 } },
  ],
  resgates: [
    { nome: 'codigo_1', chaves: { codigo: 1 }, unico: true },
    { nome: 'usuarioId_1_dataHora_-1', chaves: { usuarioId: 1, dataHora: -1 } },
  ],
  recolhimentos: [
    { nome: 'pontoColetaId_1', chaves: { pontoColetaId: 1 } },
    { nome: 'dataHora_1', chaves: { dataHora: 1 } },
  ],
  denuncias: [
    { nome: 'protocolo_1', chaves: { protocolo: 1 }, unico: true },
    { nome: 'usuarioId_1', chaves: { usuarioId: 1 } },
    { nome: 'situacao_1', chaves: { situacao: 1 } },
    { nome: 'localizacao_2dsphere', chaves: { localizacao: '2dsphere' } },
  ],
  sugestoesPontos: [
    { nome: 'localizacao_2dsphere', chaves: { localizacao: '2dsphere' } },
    { nome: 'situacao_1', chaves: { situacao: 1 } },
  ],
  apoiosSugestoes: [
    {
      nome: 'sugestaoPontoId_1_usuarioId_1',
      chaves: { sugestaoPontoId: 1, usuarioId: 1 },
      unico: true,
    },
  ],
};

export class RestHeartError extends Error {
  readonly code?: number;

  constructor(
    message: string,
    public readonly status: number,
    public readonly responseBody?: unknown,
  ) {
    super(message);
    this.name = 'RestHeartError';
    if (status === 409 && /duplicate key/i.test(JSON.stringify(responseBody ?? '')))
      this.code = 11000;
  }
}

export interface OpcoesListagem {
  filtro?: Record<string, unknown>;
  ordenar?: Record<string, 1 | -1>;
  limite?: number;

  pagina?: number;

  projecao?: Record<string, 0 | 1>;
}

const TAMANHO_MAXIMO_PAGINA = 1000;
const MAX_TENTATIVAS_TRANSACAO = 8;
const ESPERA_TRANSACAO_MS = 25;

function ehConflitoTransitorio(e: unknown): boolean {
  if (!(e instanceof RestHeartError) || e.code === 11000) return false;

  const detalhe = JSON.stringify(e.responseBody ?? '');

  return (
    e.status === 409 ||
    e.status === 500 ||
    /WriteConflict|TransientTransactionError|NoSuchTransaction|write conflict/i.test(detalhe)
  );
}

function caminhoDaColecao(colecao: string): string {
  return `/${encodeURIComponent(config.restheartDatabase)}/${encodeURIComponent(colecao)}`;
}

function parametrosDeListagem(opcoes: OpcoesListagem): Record<string, string> {
  return {
    pagesize: String(opcoes.limite ?? 1000),
    ...(opcoes.pagina ? { page: String(opcoes.pagina) } : {}),
    rep: 's',
    ...(opcoes.filtro && Object.keys(opcoes.filtro).length > 0
      ? { filter: serializar(opcoes.filtro) }
      : {}),
    ...(opcoes.ordenar ? { sort: JSON.stringify(opcoes.ordenar) } : {}),
    ...(opcoes.projecao ? { keys: JSON.stringify(opcoes.projecao) } : {}),
  };
}

function paraExtendedJson(valor: unknown): unknown {
  if (valor instanceof Date) return { $date: valor.getTime() };
  if (Array.isArray(valor)) return valor.map(paraExtendedJson);
  if (valor && typeof valor === 'object') {
    if (valor instanceof ObjectId || valor.constructor?.name === 'ObjectId')
      return { $oid: valor.toString() };

    return Object.fromEntries(
      Object.entries(valor).map(([chave, item]) => [chave, paraExtendedJson(item)]),
    );
  }

  return valor;
}

function serializar(value: unknown): string {
  return JSON.stringify(paraExtendedJson(value));
}

function normalizarResposta(valor: unknown): unknown {
  if (Array.isArray(valor)) {
    return valor.map(normalizarResposta);
  }

  if (!valor || typeof valor !== 'object') {
    return valor;
  }

  const objeto = valor as Record<string, unknown>;
  const chaves = Object.keys(objeto);

  if (chaves.length === 1 && typeof objeto.$oid === 'string') {
    return objeto.$oid;
  }

  if (chaves.length === 1 && '$date' in objeto) {
    const data = objeto.$date;

    if (typeof data === 'number' || typeof data === 'string') {
      return new Date(data);
    }

    if (data && typeof data === 'object' && '$numberLong' in data) {
      return new Date(Number((data as { $numberLong: string }).$numberLong));
    }
  }

  return Object.fromEntries(
    Object.entries(objeto).map(([chave, item]) => [chave, normalizarResposta(item)]),
  );
}

function extrairDocumentos(payload: unknown): Documento[] {
  if (Array.isArray(payload)) {
    return payload as Documento[];
  }

  if (!payload || typeof payload !== 'object') {
    return [];
  }

  const objeto = payload as {
    value?: unknown;
    _embedded?: unknown;
  };

  if (Array.isArray(objeto.value)) {
    return objeto.value as Documento[];
  }

  if (Array.isArray(objeto._embedded)) {
    return objeto._embedded as Documento[];
  }

  if (objeto._embedded && typeof objeto._embedded === 'object') {
    return Object.values(objeto._embedded).flatMap((valor) =>
      Array.isArray(valor) ? (valor as Documento[]) : [],
    );
  }

  return [];
}

class ClienteRestHeart {
  private get baseUrl(): string {
    return config.restheartUrl.replace(/\/+$/, '');
  }

  private get auth(): string {
    return `Basic ${Buffer.from(`${config.restheartUsername}:${config.restheartPassword}`).toString('base64')}`;
  }

  private caminho(colecao: string): string {
    return caminhoDaColecao(colecao);
  }

  async requisitar<T = unknown>(
    caminho: string,
    init: RequestInit = {},
    parametros?: Record<string, string>,
  ): Promise<{ dados: T; resposta: Response }> {
    const url = new URL(`${this.baseUrl}${caminho}`);

    for (const [chave, valor] of Object.entries(parametros ?? {})) {
      url.searchParams.set(chave, valor);
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), config.restheartTimeoutMs);

    try {
      const headers = new Headers(init.headers);

      headers.set('Authorization', this.auth);
      headers.set('Accept', 'application/json');
      if (init.body) headers.set('Content-Type', 'application/json');

      const resposta = await fetch(url, {
        ...init,
        signal: init.signal ?? controller.signal,
        headers,
        cache: 'no-store',
      });

      const texto = await resposta.text();
      let dados: unknown = undefined;

      if (texto) {
        try {
          dados = normalizarResposta(JSON.parse(texto));
        } catch {
          dados = texto;
        }
      }

      if (!resposta.ok) {
        throw new RestHeartError(
          `RESTHeart respondeu HTTP ${resposta.status} em ${caminho}.`,
          resposta.status,
          dados,
        );
      }

      return { dados: dados as T, resposta };
    } catch (erro) {
      if (erro instanceof RestHeartError) throw erro;

      const detalhe = erro instanceof Error ? erro.message : 'erro desconhecido';
      throw new Error(`Não foi possível acessar o RESTHeart (${caminho}): ${detalhe}`);
    } finally {
      clearTimeout(timeout);
    }
  }

  async verificarDisponibilidade(): Promise<void> {
    await this.requisitar('/ping');
    try {
      await this.requisitar(`/${encodeURIComponent(config.restheartDatabase)}`);
    } catch (erro) {
      if (!(erro instanceof RestHeartError) || erro.status !== 404) throw erro;
      await this.requisitar(`/${encodeURIComponent(config.restheartDatabase)}`, {
        method: 'PUT',
        body: serializar({ descr: 'Banco de dados do ReciclaKi' }),
      });
    }
  }

  async prepararColecoes(nomes: string[]): Promise<void> {
    for (const nome of nomes) {
      try {
        await this.requisitar(this.caminho(nome), {
          method: 'PUT',
          body: serializar({}),
        });
      } catch (erro) {
        if (!(erro instanceof RestHeartError) || ![409, 406].includes(erro.status)) throw erro;
      }

      const { dados } = await this.requisitar<unknown>(`${this.caminho(nome)}/_indexes`);
      const existentes = Array.isArray(dados)
        ? dados
            .map((indice) =>
              indice && typeof indice === 'object' ? (indice as { _id?: unknown })._id : undefined,
            )
            .filter((id): id is string => typeof id === 'string')
        : [];

      for (const indice of INDICES[nome] ?? []) {
        if (existentes.includes(indice.nome)) continue;
        try {
          await this.requisitar(
            `${this.caminho(nome)}/_indexes/${encodeURIComponent(indice.nome)}`,
            {
              method: 'PUT',
              body: serializar({
                keys: indice.chaves,
                ...(indice.unico ? { ops: { unique: true } } : {}),
              }),
            },
          );
        } catch (erro) {
          if (!(erro instanceof RestHeartError) || ![409, 406].includes(erro.status)) throw erro;

          if (indice.unico)
            throw new Error(
              `Não foi possível criar o índice único ${nome}.${indice.nome}. Verifique se há dados duplicados.`,
            );
        }
      }
    }
  }

  /** Lê a coleção inteira. O RESTHeart devolve no máximo 1000 documentos por página. */
  async listar(colecao: string, paginaTamanho = TAMANHO_MAXIMO_PAGINA): Promise<Documento[]> {
    return this.listarTodos(colecao, {}, paginaTamanho);
  }

  /** Percorre todas as páginas do filtro; use quando o total pode passar de uma página. */
  async listarTodos(
    colecao: string,
    opcoes: Pick<OpcoesListagem, 'filtro' | 'projecao'> = {},
    paginaTamanho = TAMANHO_MAXIMO_PAGINA,
  ): Promise<Documento[]> {
    const documentos: Documento[] = [];

    for (let pagina = 1; ; pagina++) {
      const lote = await this.listarFiltrado(colecao, {
        ...opcoes,
        ordenar: { _id: 1 },
        limite: paginaTamanho,
        pagina,
      });

      documentos.push(...lote);
      if (lote.length < paginaTamanho) return documentos;
    }
  }

  async listarFiltrado(colecao: string, opcoes: OpcoesListagem = {}): Promise<Documento[]> {
    const { dados } = await this.requisitar<unknown>(
      this.caminho(colecao),
      {},
      parametrosDeListagem(opcoes),
    );

    return extrairDocumentos(dados);
  }

  async contar(colecao: string, filtro?: Record<string, unknown>): Promise<number> {
    const { dados } = await this.requisitar<{ _size?: unknown }>(
      `${this.caminho(colecao)}/_size`,
      {},
      filtro ? { filter: serializar(filtro) } : {},
    );

    return typeof dados?._size === 'number' ? dados._size : 0;
  }

  async obter(colecao: string, id: string): Promise<Documento | null> {
    try {
      const { dados } = await this.requisitar<Documento>(
        `${this.caminho(colecao)}/${encodeURIComponent(id)}`,
      );

      return dados ?? null;
    } catch (e) {
      if (e instanceof RestHeartError && e.status === 404) return null;
      throw e;
    }
  }

  async atualizarPorId(
    colecao: string,
    id: string,
    atualizacao: Record<string, unknown>,
  ): Promise<Documento | null> {
    await this.requisitar(`${this.caminho(colecao)}/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: serializar({ $set: atualizacao }),
    });

    return this.obter(colecao, id);
  }

  async transacao<T>(fn: (tx: TransacaoRestHeart) => Promise<T>): Promise<T> {
    for (let tentativa = 1; ; tentativa++) {
      try {
        return await this.executarTransacao(fn);
      } catch (e) {
        if (!ehConflitoTransitorio(e) || tentativa >= MAX_TENTATIVAS_TRANSACAO) throw e;
        await new Promise((resolver) =>
          setTimeout(resolver, Math.random() * ESPERA_TRANSACAO_MS * tentativa),
        );
      }
    }
  }

  private async executarTransacao<T>(fn: (tx: TransacaoRestHeart) => Promise<T>): Promise<T> {
    const { resposta: sessao } = await this.requisitar('/_sessions', { method: 'POST' });
    const sid = sessao.headers.get('Location')?.split('/').filter(Boolean).at(-1);

    if (!sid) throw new Error('RESTHeart não devolveu o identificador da sessão.');

    const base = `/_sessions/${encodeURIComponent(sid)}/_txns`;
    const { resposta: inicio } = await this.requisitar(base, { method: 'POST' });
    const txn = inicio.headers.get('Location')?.split('/').filter(Boolean).at(-1) ?? '1';
    const tx = new TransacaoRestHeart(this, sid, txn);

    try {
      const resultado = await fn(tx);

      await this.requisitar(`${base}/${encodeURIComponent(txn)}`, { method: 'PATCH' });

      return resultado;
    } catch (e) {
      await this.requisitar(`${base}/${encodeURIComponent(txn)}`, { method: 'DELETE' }).catch(
        () => undefined,
      );
      throw e;
    }
  }

  async substituirPorId(colecao: string, documento: Documento): Promise<void> {
    if (!documento._id) throw new Error(`Documento de ${colecao} sem _id.`);

    const id = String(documento._id);
    const corpo = { ...documento };

    delete corpo._id;

    await this.requisitar(
      `${this.caminho(colecao)}/${encodeURIComponent(id)}`,
      { method: 'PUT', body: serializar(corpo) },
      { wm: 'upsert' },
    );
  }

  async criar(colecao: string, documento: Documento): Promise<Documento> {
    const { dados, resposta } = await this.requisitar<Documento>(this.caminho(colecao), {
      method: 'POST',
      body: serializar(documento),
    });
    const location = resposta.headers.get('Location');
    const id = location?.split('/').filter(Boolean).at(-1);

    return { ...documento, ...(dados ?? {}), ...(id ? { _id: id } : {}) };
  }

  async atualizarCondicional(
    colecao: string,
    filtro: Record<string, unknown>,
    atualizacao: Record<string, unknown>,
  ): Promise<{ modificados: number }> {
    const { dados } = await this.requisitar<{ modified?: number }>(
      `${this.caminho(colecao)}/*`,
      { method: 'PATCH', body: serializar(atualizacao) },
      { filter: serializar(filtro) },
    );

    return { modificados: dados?.modified ?? 0 };
  }

  async excluir(colecao: string, id: unknown): Promise<void> {
    await this.requisitar(`${this.caminho(colecao)}/${encodeURIComponent(String(id))}`, {
      method: 'DELETE',
    });
  }

  async limparColecao(colecao: string): Promise<void> {
    const documentos = await this.listar(colecao);

    for (const documento of documentos) {
      if (documento._id === undefined || documento._id === null) continue;

      const id =
        typeof documento._id === 'object' && '$oid' in documento._id
          ? (documento._id as { $oid: string }).$oid
          : documento._id;

      await this.excluir(colecao, id);
    }
  }
}

export class TransacaoRestHeart {
  constructor(
    private readonly cliente: ClienteRestHeart,
    private readonly sid: string,
    private readonly txn: string,
  ) {}

  private parametros(extra: Record<string, string> = {}): Record<string, string> {
    return { ...extra, sid: this.sid, txn: this.txn };
  }

  async listar(colecao: string, opcoes: OpcoesListagem = {}): Promise<Documento[]> {
    const { dados } = await this.cliente.requisitar<unknown>(
      caminhoDaColecao(colecao),
      {},
      this.parametros(parametrosDeListagem(opcoes)),
    );

    return extrairDocumentos(dados);
  }

  async obter(colecao: string, id: string): Promise<Documento | null> {
    try {
      const { dados } = await this.cliente.requisitar<Documento>(
        `${caminhoDaColecao(colecao)}/${encodeURIComponent(id)}`,
        {},
        this.parametros(),
      );

      return dados ?? null;
    } catch (e) {
      if (e instanceof RestHeartError && e.status === 404) return null;
      throw e;
    }
  }

  async criar(colecao: string, documento: Documento): Promise<Documento> {
    const { dados, resposta } = await this.cliente.requisitar<Documento>(
      caminhoDaColecao(colecao),
      { method: 'POST', body: serializar(documento) },
      this.parametros(),
    );
    const id = resposta.headers.get('Location')?.split('/').filter(Boolean).at(-1);

    return { ...documento, ...(dados ?? {}), ...(id ? { _id: id } : {}) };
  }

  async atualizarCondicional(
    colecao: string,
    filtro: Record<string, unknown>,
    atualizacao: Record<string, unknown>,
  ): Promise<{ modificados: number }> {
    const { dados } = await this.cliente.requisitar<{ modified?: number }>(
      `${caminhoDaColecao(colecao)}/*`,
      { method: 'PATCH', body: serializar(atualizacao) },
      this.parametros({ filter: serializar(filtro) }),
    );

    return { modificados: dados?.modified ?? 0 };
  }
}

export function emTransacao<T>(fn: (tx: TransacaoRestHeart) => Promise<T>): Promise<T> {
  return restheart.transacao(fn);
}

let cliente: ClienteRestHeart | undefined;
export const restheart = (cliente ??= new ClienteRestHeart());

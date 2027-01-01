// Banco da demonstração: responde ao mesmo protocolo HTTP do RESTHeart, com os documentos em memória.
// O cliente do app (src/lib/restheart.ts) não sabe a diferença. Cobre só o que o app usa do MongoDB;
// um operador desconhecido falha em vez de devolver um resultado errado.

type Valor = unknown;
export type Doc = Record<string, Valor>;
type Indice = { _id: string; key: Record<string, unknown>; unique?: boolean };
export type Colecoes = Record<string, { docs: Doc[]; indices: Indice[] }>;

const ehObjeto = (v: Valor): v is Doc => typeof v === 'object' && v !== null && !Array.isArray(v);
const ehOperador = (v: Valor): v is Doc =>
  ehObjeto(v) && Object.keys(v).some((k) => k.startsWith('$') && k !== '$oid' && k !== '$date');
const iguais = (a: Valor, b: Valor): boolean => JSON.stringify(a) === JSON.stringify(b);

/** Data e id viram valores comparáveis; o tipo vai junto porque o MongoDB não compara tipos diferentes. */
function comparavel(v: Valor): [number, string | number] {
  if (v === undefined || v === null) return [0, 0];
  if (typeof v === 'number') return [1, v];
  if (typeof v === 'string') return [2, v];
  if (ehObjeto(v) && typeof v.$oid === 'string') return [5, v.$oid];
  if (typeof v === 'boolean') return [6, Number(v)];
  if (ehObjeto(v) && '$date' in v) return [7, new Date(v.$date as number | string).getTime()];

  return [3, JSON.stringify(v)];
}

function comparar(a: Valor, b: Valor): number {
  const [tipoA, valorA] = comparavel(a);
  const [tipoB, valorB] = comparavel(b);

  if (tipoA !== tipoB) return tipoA - tipoB;

  return valorA < valorB ? -1 : valorA > valorB ? 1 : 0;
}

/** Valores de um caminho com pontos. Dentro de lista, o índice escolhe o item; sem índice, valem todos. */
function valoresEm(alvo: Valor, partes: string[]): Valor[] {
  if (partes.length === 0) return [alvo];

  const [parte, ...resto] = partes;

  if (Array.isArray(alvo)) {
    return /^\d+$/.test(parte)
      ? valoresEm(alvo[Number(parte)], resto)
      : alvo.flatMap((item) => valoresEm(item, partes));
  }

  return ehObjeto(alvo) ? valoresEm(alvo[parte], resto) : [undefined];
}

function distanciaMetros([lng1, lat1]: number[], [lng2, lat2]: number[]): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lng2 - lng1) * rad) / 2) ** 2;

  // Raio que o MongoDB usa nas consultas esféricas.
  return 2 * 6378100 * Math.asin(Math.sqrt(h));
}

function atendeOperador(valores: Valor[], operador: string, esperado: Valor): boolean {
  const algum = (teste: (v: Valor) => boolean) =>
    valores.some((v) => teste(v) || (Array.isArray(v) && v.some(teste)));
  const ordem = (teste: (n: number) => boolean) =>
    algum((v) => comparavel(v)[0] === comparavel(esperado)[0] && teste(comparar(v, esperado)));

  switch (operador) {
    case '$eq':
      return algum((v) => iguais(v ?? null, esperado));
    case '$ne':
      return !algum((v) => iguais(v ?? null, esperado));
    case '$in':
      return (esperado as Valor[]).some((item) => algum((v) => iguais(v ?? null, item)));
    case '$gte':
      return ordem((n) => n >= 0);
    case '$gt':
      return ordem((n) => n > 0);
    case '$lte':
      return ordem((n) => n <= 0);
    case '$lt':
      return ordem((n) => n < 0);
    case '$exists':
      return valores.some((v) => v !== undefined) === esperado;
    case '$regex':
      return algum((v) => typeof v === 'string' && new RegExp(esperado as string).test(v));
    case '$near': {
      const { $geometry, $maxDistance } = esperado as {
        $geometry: { coordinates: number[] };
        $maxDistance?: number;
      };

      return valores.some(
        (v) =>
          ehObjeto(v) &&
          distanciaMetros(v.coordinates as number[], $geometry.coordinates) <=
            ($maxDistance ?? Infinity),
      );
    }
    default:
      throw new Error(`Operador de consulta não suportado: ${operador}`);
  }
}

export function atende(doc: Doc, filtro: Doc): boolean {
  return Object.entries(filtro).every(([campo, condicao]) => {
    if (campo === '$or') return (condicao as Doc[]).some((f) => atende(doc, f));
    if (campo === '$and') return (condicao as Doc[]).every((f) => atende(doc, f));
    if (campo.startsWith('$')) throw new Error(`Operador de consulta não suportado: ${campo}`);

    const valores = valoresEm(doc, campo.split('.'));

    return ehOperador(condicao)
      ? Object.entries(condicao).every(([op, v]) => atendeOperador(valores, op, v))
      : atendeOperador(valores, '$eq', condicao);
  });
}

/** Chega ao dono do último trecho do caminho, criando os objetos que faltam. */
function donoDe(doc: Doc, caminho: string): [Doc, string] {
  const partes = caminho.split('.');
  const ultimo = partes.pop()!;
  let dono = doc;

  for (const parte of partes) {
    dono[parte] ??= {};
    dono = dono[parte] as Doc;
  }

  return [dono, ultimo];
}

export function atualizar(original: Doc, mudanca: Doc): Doc {
  const doc = structuredClone(original);
  const temOperador = Object.keys(mudanca).some((k) => k.startsWith('$'));
  const operacoes = temOperador ? mudanca : { $set: mudanca };

  for (const [operador, campos] of Object.entries(operacoes)) {
    for (const [caminho, valor] of Object.entries(campos as Doc)) {
      const [dono, chave] = donoDe(doc, caminho);

      if (operador === '$set') dono[chave] = valor;
      else if (operador === '$unset') delete dono[chave];
      else if (operador === '$inc') dono[chave] = Number(dono[chave] ?? 0) + Number(valor);
      else if (operador === '$push') dono[chave] = [...((dono[chave] as Valor[]) ?? []), valor];
      else throw new Error(`Operador de atualização não suportado: ${operador}`);
    }
  }

  return doc;
}

class ErroHttp extends Error {
  constructor(
    readonly status: number,
    mensagem: string,
  ) {
    super(mensagem);
  }
}

const novoId = (): string =>
  Math.floor(Date.now() / 1000)
    .toString(16)
    .padStart(8, '0') +
  Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('');
const idDaUrl = (texto: string): Valor =>
  /^[a-f\d]{24}$/i.test(texto) ? { $oid: texto.toLowerCase() } : texto;
const textoDoId = (id: Valor): string => (ehObjeto(id) ? String(id.$oid) : String(id));

interface Transacao {
  copia: Colecoes;
  liberar: () => void;
}

export class BancoDaDemonstracao {
  private fila: Promise<void> = Promise.resolve();
  private transacoes = new Map<string, Transacao>();

  constructor(
    public colecoes: Colecoes = {},
    private readonly aoGravar: (colecoes: Colecoes) => Promise<void> = async () => {},
  ) {}

  /** Uma gravação por vez: quem chega depois espera a transação aberta terminar. */
  private async entrarNaFila(): Promise<() => void> {
    const anterior = this.fila;
    let liberar!: () => void;

    this.fila = new Promise((resolver) => (liberar = resolver));
    await anterior;

    return liberar;
  }

  async atender(entrada: string | URL, init: RequestInit = {}): Promise<Response> {
    const url = new URL(entrada);
    const partes = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
    const metodo = (init.method ?? 'GET').toUpperCase();
    const corpo = init.body ? (JSON.parse(String(init.body)) as Doc) : {};

    try {
      if (partes[0] === '_sessions') return await this.sessoes(metodo, partes);

      const transacao = this.transacoes.get(url.searchParams.get('txn') ?? '');

      if (transacao) return this.executar(transacao.copia, metodo, partes, url.searchParams, corpo);
      if (metodo === 'GET') {
        return this.executar(this.colecoes, metodo, partes, url.searchParams, corpo);
      }

      const liberar = await this.entrarNaFila();

      try {
        const resposta = this.executar(this.colecoes, metodo, partes, url.searchParams, corpo);

        await this.aoGravar(this.colecoes);

        return resposta;
      } finally {
        liberar();
      }
    } catch (e) {
      if (!(e instanceof ErroHttp)) throw e;

      return Response.json({ message: e.message }, { status: e.status });
    }
  }

  private async sessoes(metodo: string, partes: string[]): Promise<Response> {
    if (partes.length === 1) return this.criado(`/_sessions/${novoId()}`);
    if (metodo === 'POST') {
      const liberar = await this.entrarNaFila();
      const txn = novoId();

      this.transacoes.set(txn, { copia: structuredClone(this.colecoes), liberar });

      return this.criado(`/_sessions/${partes[1]}/_txns/${txn}`);
    }

    const transacao = this.transacoes.get(partes[3]);

    if (!transacao) throw new ErroHttp(404, 'NoSuchTransaction');
    this.transacoes.delete(partes[3]);
    try {
      if (metodo === 'PATCH') {
        this.colecoes = transacao.copia;
        await this.aoGravar(this.colecoes);
      }
    } finally {
      transacao.liberar();
    }

    return new Response(null, { status: 204 });
  }

  private criado(local: string): Response {
    return new Response(null, { status: 201, headers: { Location: `http://banco${local}` } });
  }

  private executar(
    colecoes: Colecoes,
    metodo: string,
    partes: string[],
    parametros: URLSearchParams,
    corpo: Doc,
  ): Response {
    const [, nome, alvo, indice] = partes;

    if (partes.length <= 1) return Response.json({});

    const colecao = (colecoes[nome] ??= { docs: [], indices: [] });
    const filtro = JSON.parse(parametros.get('filter') ?? '{}') as Doc;

    if (alvo === undefined) {
      if (metodo === 'GET') return Response.json(this.listar(colecao.docs, filtro, parametros));
      if (metodo === 'PUT') return new Response(null, { status: 201 });

      const doc: Doc = { _id: corpo._id ?? { $oid: novoId() }, ...corpo };

      this.gravar(colecao, doc);

      return this.criado(`/${partes[0]}/${nome}/${textoDoId(doc._id)}`);
    }
    if (alvo === '_size') {
      return Response.json({ _size: colecao.docs.filter((d) => atende(d, filtro)).length });
    }
    if (alvo === '_indexes') {
      if (metodo === 'GET') return Response.json(colecao.indices);

      const { keys, ops } = corpo as { keys: Doc; ops?: { unique?: boolean } };

      colecao.indices.push({ _id: indice, key: keys, unique: ops?.unique });

      return new Response(null, { status: 201 });
    }
    if (alvo === '*') {
      let modified = 0;
      const achados = colecao.docs.filter((d) => atende(d, filtro));

      for (const antigo of achados) {
        const novo = atualizar(antigo, corpo);

        if (iguais(antigo, novo)) continue;
        this.gravar(colecao, novo);
        modified++;
      }

      return Response.json({ matched: achados.length, modified });
    }

    const id = idDaUrl(alvo);
    const atual = colecao.docs.find((d) => iguais(d._id, id));

    if (metodo === 'PUT') {
      this.gravar(colecao, { _id: id, ...corpo });

      return new Response(null, { status: atual ? 200 : 201 });
    }
    if (!atual) throw new ErroHttp(404, 'Documento não encontrado');
    if (metodo === 'GET') return Response.json(atual);
    if (metodo === 'PATCH') this.gravar(colecao, atualizar(atual, corpo));
    else colecao.docs = colecao.docs.filter((d) => d !== atual);

    return new Response(null, { status: metodo === 'DELETE' ? 204 : 200 });
  }

  private listar(docs: Doc[], filtro: Doc, parametros: URLSearchParams): Doc[] {
    const achados = docs.filter((d) => atende(d, filtro));
    const ordem = Object.entries(
      JSON.parse(parametros.get('sort') ?? '{"_id":-1}') as Record<string, number>,
    );
    const tamanho = Number(parametros.get('pagesize') ?? 100);
    const inicio = (Number(parametros.get('page') ?? 1) - 1) * tamanho;
    const campos = JSON.parse(parametros.get('keys') ?? 'null') as Record<string, number> | null;

    achados.sort((a, b) => {
      for (const [campo, sentido] of ordem) {
        const partes = campo.split('.');
        const n = comparar(valoresEm(a, partes)[0], valoresEm(b, partes)[0]) * sentido;

        if (n !== 0) return n;
      }

      return 0;
    });

    const pagina = achados.slice(inicio, inicio + tamanho);

    if (!campos) return pagina;

    return pagina.map((d) =>
      Object.fromEntries(Object.entries(d).filter(([k]) => k === '_id' || campos[k] === 1)),
    );
  }

  private gravar(colecao: Colecoes[string], doc: Doc): void {
    for (const { _id: nome, key, unique } of colecao.indices) {
      if (!unique) continue;

      const chave = (d: Doc) => Object.keys(key).map((c) => valoresEm(d, c.split('.'))[0] ?? null);
      const repetido = colecao.docs.some(
        (d) => !iguais(d._id, doc._id) && iguais(chave(d), chave(doc)),
      );

      if (repetido) throw new ErroHttp(409, `E11000 duplicate key error collection index ${nome} dup key: { ${Object.keys(key).join()}: … }`);
    }

    const posicao = colecao.docs.findIndex((d) => iguais(d._id, doc._id));

    if (posicao < 0) colecao.docs.push(doc);
    else colecao.docs[posicao] = doc;
  }
}

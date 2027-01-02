import { COLECOES } from '@/models';
import { apagarTudo, gravar, ler } from './armazem';
import { BancoDaDemonstracao, type Colecoes, type Doc } from './banco';
import { SUFIXO } from './idioma';

// Aumente quando os dados de exemplo mudarem de formato: quem já visitou recomeça do zero.
const VERSAO = 1;
const CHAVE = `colecoes-v${VERSAO}`;
const MARCA = `reciclaki-demo:marca${SUFIXO}`;

let pronto: Promise<BancoDaDemonstracao> | undefined;
let marca: string | null = null;

/** As datas de exemplo andam até hoje, para os dados parecerem recentes em qualquer visita. */
function atualizarDatas(colecoes: Record<string, Doc[]>, geradoEm: number, ultimaData: number): void {
  const agora = Date.now();
  const andar = (valor: unknown, chave = ''): unknown => {
    if (Array.isArray(valor)) return valor.map((v) => andar(v));
    if (typeof valor !== 'object' || valor === null) return valor;
    if ('$date' in valor) {
      const data = valor.$date as number;

      if (chave === 'dataNascimento' || chave === 'dataInstalacao') return valor;

      return { $date: data + agora - (data > geradoEm ? geradoEm : ultimaData) };
    }

    return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, andar(v, k)]));
  };

  for (const nome of Object.keys(colecoes)) colecoes[nome] = andar(colecoes[nome]) as Doc[];
}

async function salvar(colecoes: Colecoes): Promise<void> {
  await gravar('dados', CHAVE, colecoes);
  marca = String(Math.random());
  localStorage.setItem(MARCA, marca);
}

async function abrir(): Promise<BancoDaDemonstracao> {
  const guardado = await ler<Colecoes>('dados', CHAVE);

  marca = localStorage.getItem(MARCA);
  if (guardado) return new BancoDaDemonstracao(guardado, salvar);

  const { default: dados } = await import('./dados.json');
  const documentos = structuredClone(dados.colecoes) as unknown as Record<string, Doc[]>;

  atualizarDatas(documentos, dados.geradoEm, dados.ultimaData);

  const banco = new BancoDaDemonstracao(
    Object.fromEntries(COLECOES.map(({ nome }) => [nome, { docs: documentos[nome], indices: [] }])),
  );

  // Os índices únicos são os do app: quem os cria é o próprio cliente do RESTHeart.
  pronto = Promise.resolve(banco);

  const { restheart } = await import('@/lib/restheart');

  await restheart.prepararColecoes(COLECOES.map(({ nome }) => nome));
  await salvar(banco.colecoes);

  return new BancoDaDemonstracao(banco.colecoes, salvar);
}

export async function fetchDoBanco(url: string | URL, init?: RequestInit): Promise<Response> {
  return (await abrirBanco()).atender(url, init);
}

export function abrirBanco(): Promise<BancoDaDemonstracao> {
  if (!pronto) {
    const abertura = abrir();

    pronto = abertura;
    abertura.then(
      (banco) => (pronto = Promise.resolve(banco)),
      () => (pronto = undefined),
    );
  }

  return pronto;
}

/** Outra aba gravou: relê antes de responder, para as duas verem os mesmos dados. */
export function conferirOutrasAbas(): void {
  if (marca !== null && localStorage.getItem(MARCA) !== marca) pronto = undefined;
}

export async function apagarBanco(): Promise<void> {
  await apagarTudo();
  localStorage.removeItem(MARCA);
}

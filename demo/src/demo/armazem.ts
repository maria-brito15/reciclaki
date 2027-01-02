// IndexedDB com o mínimo: ler, gravar e apagar tudo.
import { SUFIXO } from './idioma';

const LOJAS = ['dados', 'fotos'] as const;
type Loja = (typeof LOJAS)[number];
let aberto: Promise<IDBDatabase> | undefined;

function abrir(): Promise<IDBDatabase> {
  aberto ??= new Promise((resolver, rejeitar) => {
    const pedido = indexedDB.open(`reciclaki-demonstracao${SUFIXO}`, 1);

    pedido.onupgradeneeded = () => LOJAS.forEach((loja) => pedido.result.createObjectStore(loja));
    pedido.onsuccess = () => resolver(pedido.result);
    pedido.onerror = () => rejeitar(pedido.error);
  });

  return aberto;
}

async function operar<T>(
  loja: Loja,
  modo: IDBTransactionMode,
  acao: (s: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const transacao = (await abrir()).transaction(loja, modo);
  const pedido = acao(transacao.objectStore(loja));

  return new Promise((resolver, rejeitar) => {
    transacao.oncomplete = () => resolver(pedido.result);
    transacao.onerror = transacao.onabort = () => rejeitar(transacao.error);
  });
}

export const ler = <T>(loja: Loja, chave: string) =>
  operar<T | undefined>(loja, 'readonly', (s) => s.get(chave));
export const gravar = (loja: Loja, chave: string, valor: unknown) =>
  operar(loja, 'readwrite', (s) => s.put(valor, chave));

export async function apagarTudo(): Promise<void> {
  for (const loja of LOJAS) await operar(loja, 'readwrite', (s) => s.clear());
}

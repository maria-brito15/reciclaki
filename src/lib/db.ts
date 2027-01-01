// src/lib/db.ts
import { restheart } from './restheart';

let verificacao: Promise<void> | null = null;

/**
 * Confere o RESTHeart (e cria o banco, se faltar) uma vez por processo. Sem isso, cada
 * requisição gastaria duas idas extras ao banco. Uma falha não fica guardada: a próxima tenta de novo.
 */
export async function conectar(): Promise<typeof restheart> {
  verificacao ??= restheart.verificarDisponibilidade().catch((e: unknown) => {
    verificacao = null;
    throw e;
  });
  await verificacao;

  return restheart;
}

export async function desconectar(): Promise<void> {
  verificacao = null;
}

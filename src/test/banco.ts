// src/test/banco.ts
import { conectar, desconectar } from '@/lib/db';
import { restheart } from '@/lib/restheart';
import { COLECOES } from '@/models';

const HOSTS_LOCAIS = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

/** Os testes esvaziam todas as coleções; só rodam em RESTHeart local (ou liberado de propósito) e em banco "_test". */
export function garantirBancoDeTeste(): void {
  const banco = process.env.RESTHEART_DATABASE ?? '';

  if (!banco.endsWith('_test')) {
    throw new Error(
      `Teste recusado: o banco "${banco || '(RESTHEART_DATABASE ausente)'}" não termina em "_test", ` +
        'e os testes apagam todas as coleções. Use RESTHEART_DATABASE=reciclaki_test.',
    );
  }

  if (process.env.PERMITIR_TESTES_EM_BANCO_REMOTO === '1') return;

  let host = '';

  try {
    host = new URL(process.env.RESTHEART_URL ?? '').hostname;
  } catch {
    // URL ausente ou inválida: tratada como remota.
  }

  if (!HOSTS_LOCAIS.has(host)) {
    throw new Error(
      `Teste recusado: ${process.env.RESTHEART_URL ?? '(RESTHEART_URL ausente)'} não é um RESTHeart local, ` +
        'e os testes apagam todas as coleções. Suba o banco com "docker compose up -d --wait" e use ' +
        'RESTHEART_URL=http://localhost:8080. Para rodar no banco remoto de propósito, ' +
        'defina PERMITIR_TESTES_EM_BANCO_REMOTO=1.',
    );
  }
}

export async function iniciarBanco(): Promise<string> {
  garantirBancoDeTeste();
  await conectar();
  await restheart.prepararColecoes(COLECOES.map(({ nome }) => nome));
  await limparBanco();

  return `${process.env.RESTHEART_URL}/${process.env.RESTHEART_DATABASE}`;
}

export async function limparBanco(): Promise<void> {
  garantirBancoDeTeste();
  for (const { nome } of [...COLECOES].reverse()) await restheart.limparColecao(nome);
}

export async function encerrarBanco(): Promise<void> {
  await desconectar();
}

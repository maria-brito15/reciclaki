// src/lib/upload.ts
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { put } from '@vercel/blob';
import { config } from './config';
import { erro } from './erros';
import {
  MSG_TAMANHO_INVALIDO,
  MSG_TIPO_INVALIDO,
  TAMANHO_MAXIMO_BYTES,
  TIPOS_ACEITOS,
  tipoAceito,
  tipoPeloConteudo,
} from './foto';

const EXTENSAO: Record<(typeof TIPOS_ACEITOS)[number], string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export function validarArquivo(arquivo: File): void {
  if (!tipoAceito(arquivo.type)) throw erro('ARQUIVO_INVALIDO', MSG_TIPO_INVALIDO);
  if (arquivo.size <= 0 || arquivo.size > TAMANHO_MAXIMO_BYTES) {
    throw erro('ARQUIVO_INVALIDO', MSG_TAMANHO_INVALIDO);
  }
}

export const PASTA_UPLOADS_LOCAL = path.join(process.cwd(), '.uploads');

async function salvarLocal(arquivo: File, extensao: string, origem: string): Promise<string> {
  const nome = `${crypto.randomUUID()}.${extensao}`;

  await mkdir(PASTA_UPLOADS_LOCAL, { recursive: true });
  await writeFile(path.join(PASTA_UPLOADS_LOCAL, nome), Buffer.from(await arquivo.arrayBuffer()));

  return `${origem}/api/upload/arquivo/${nome}`;
}

export const PASTA_BLOB = 'fotos';

export const PADRAO_NOME_FOTO = /^[\w-]+\.(jpg|png|webp)$/;

export function temBlobConfigurado(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

/** O store do Blob é privado: as fotos são gravadas lá e servidas por `/api/upload/arquivo/[nome]`. */
export async function enviarFoto(arquivo: File, origem: string): Promise<string> {
  validarArquivo(arquivo);

  const tipo = tipoPeloConteudo(new Uint8Array(await arquivo.slice(0, 12).arrayBuffer()));

  if (!tipo) throw erro('ARQUIVO_INVALIDO', MSG_TIPO_INVALIDO);

  const extensao = EXTENSAO[tipo];

  if (!temBlobConfigurado()) {
    if (config.producao) {
      throw erro('ERRO_INTERNO', 'O envio de fotos não está configurado. Tente mais tarde.');
    }

    return salvarLocal(arquivo, extensao, origem);
  }

  const nome = `${crypto.randomUUID()}.${extensao}`;

  await put(`${PASTA_BLOB}/${nome}`, arquivo, {
    access: 'private',
    addRandomSuffix: false,
    contentType: tipo,
    token: config.blobToken,
  });

  return `${origem}/api/upload/arquivo/${nome}`;
}

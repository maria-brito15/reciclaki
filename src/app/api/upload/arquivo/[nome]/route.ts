import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { get } from '@vercel/blob';
import { NextResponse } from 'next/server';
import { config } from '@/lib/config';
import {
  PADRAO_NOME_FOTO,
  PASTA_BLOB,
  PASTA_UPLOADS_LOCAL,
  temBlobConfigurado,
} from '@/lib/upload';

export const runtime = 'nodejs';

const TIPO_POR_EXTENSAO: Record<string, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

const NAO_ENCONTRADO = () => new NextResponse(null, { status: 404 });

async function lerDoBlob(nome: string): Promise<NextResponse> {
  const resultado = await get(`${PASTA_BLOB}/${nome}`, {
    access: 'private',
    token: config.blobToken,
  });

  if (!resultado || resultado.statusCode !== 200) return NAO_ENCONTRADO();

  return new NextResponse(resultado.stream, {
    headers: {
      'Content-Type': TIPO_POR_EXTENSAO[nome.split('.').pop() ?? ''] ?? 'application/octet-stream',
      'Cache-Control': 'public, max-age=86400',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

async function lerLocal(nome: string): Promise<NextResponse> {
  const conteudo = await readFile(path.join(PASTA_UPLOADS_LOCAL, nome));

  return new NextResponse(new Uint8Array(conteudo), {
    headers: {
      'Content-Type': TIPO_POR_EXTENSAO[nome.split('.').pop() ?? ''] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export async function GET(_req: Request, { params }: { params: Promise<{ nome: string }> }) {
  const { nome } = await params;

  if (!PADRAO_NOME_FOTO.test(nome)) return NAO_ENCONTRADO();

  try {
    if (temBlobConfigurado()) return await lerDoBlob(nome);
    if (config.producao) return NAO_ENCONTRADO();

    return await lerLocal(nome);
  } catch {
    return NAO_ENCONTRADO();
  }
}

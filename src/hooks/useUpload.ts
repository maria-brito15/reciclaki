// src/hooks/useUpload.ts
'use client';

import { useMutation } from '@tanstack/react-query';
import { api, ApiErro } from '@/lib/fetcher';
import {
  MSG_TAMANHO_INVALIDO,
  TAMANHO_MAXIMO_BYTES,
  validarFotoEscolhida,
} from '@/lib/foto';

const LADO_MAIOR_PX = 1600;
const TAMANHO_MAXIMO_MB = 3.5;

async function comprimir(arquivo: File): Promise<File> {
  try {
    const { default: compressor } = await import('browser-image-compression');
    const comprimido = await compressor(arquivo, {
      maxWidthOrHeight: LADO_MAIOR_PX,
      maxSizeMB: TAMANHO_MAXIMO_MB,
      fileType: 'image/jpeg',
      useWebWorker: true,
    });

    return new File([comprimido], 'foto.jpg', { type: comprimido.type || 'image/jpeg' });
  } catch {
    return arquivo;
  }
}

function recusada(mensagem: string): ApiErro {
  return new ApiErro('ARQUIVO_INVALIDO', mensagem, {}, 400);
}

export async function enviarFotoParaApi(arquivo: File): Promise<string> {
  const invalida = validarFotoEscolhida(arquivo);

  if (invalida) throw recusada(invalida);

  const pronta = await comprimir(arquivo);

  if (pronta.size > TAMANHO_MAXIMO_BYTES) throw recusada(MSG_TAMANHO_INVALIDO);

  const formData = new FormData();

  formData.append('arquivo', pronta);

  const { url } = await api<{ url: string }>('/api/upload', { method: 'POST', formData });

  return url;
}

export function useUpload() {
  return useMutation({ mutationFn: enviarFotoParaApi });
}

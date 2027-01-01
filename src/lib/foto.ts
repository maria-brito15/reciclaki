// src/lib/foto.ts
// Regras de foto compartilhadas entre o navegador (validação antes do envio) e o servidor.

export const TIPOS_ACEITOS = ['image/jpeg', 'image/png', 'image/webp'] as const;

export const ACCEPT_FOTO = TIPOS_ACEITOS.join(',');

export const TAMANHO_MAXIMO_BYTES = 4 * 1024 * 1024;

/** Limite do arquivo bruto no aparelho; fotos de câmera grandes são reduzidas antes do envio. */
export const TAMANHO_MAXIMO_ORIGINAL_BYTES = 30 * 1024 * 1024;

export const MSG_TIPO_INVALIDO = 'Envie uma imagem JPG, PNG ou WebP.';
export const MSG_TAMANHO_INVALIDO = 'A imagem deve ter até 4 MB.';

export function tipoAceito(tipo: string): boolean {
  return (TIPOS_ACEITOS as readonly string[]).includes(tipo);
}

/** Identifica a imagem pelos primeiros bytes; o tipo informado pelo navegador pode ser forjado. */
export function tipoPeloConteudo(bytes: Uint8Array): (typeof TIPOS_ACEITOS)[number] | null {
  const comeca = (assinatura: number[], inicio = 0) =>
    assinatura.every((byte, i) => bytes[inicio + i] === byte);

  if (comeca([0xff, 0xd8, 0xff])) return 'image/jpeg';
  if (comeca([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png';
  // "RIFF" + 4 bytes de tamanho + "WEBP"
  if (comeca([0x52, 0x49, 0x46, 0x46]) && comeca([0x57, 0x45, 0x42, 0x50], 8)) return 'image/webp';

  return null;
}

/** Devolve a mensagem de erro, ou `null` se o arquivo escolhido pode ser enviado. */
export function validarFotoEscolhida(arquivo: { type: string; size: number }): string | null {
  if (!tipoAceito(arquivo.type)) return MSG_TIPO_INVALIDO;
  if (arquivo.size <= 0 || arquivo.size > TAMANHO_MAXIMO_ORIGINAL_BYTES) {
    return 'A imagem é grande demais. Escolha outra foto.';
  }

  return null;
}

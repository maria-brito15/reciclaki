import { describe, expect, it } from 'vitest';
import { tipoPeloConteudo } from './foto';
import { enviarFoto } from './upload';

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG = [0xff, 0xd8, 0xff, 0xe0];
const WEBP = [0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50];

describe('tipoPeloConteudo', () => {
  it.each([
    ['image/png', PNG],
    ['image/jpeg', JPEG],
    ['image/webp', WEBP],
  ])('reconhece %s', (tipo, bytes) => {
    expect(tipoPeloConteudo(new Uint8Array(bytes))).toBe(tipo);
  });

  it('recusa HTML, RIFF que não é WebP e arquivo curto', () => {
    expect(tipoPeloConteudo(new TextEncoder().encode('<html><script>'))).toBeNull();
    expect(tipoPeloConteudo(new TextEncoder().encode('RIFF0000WAVE'))).toBeNull();
    expect(tipoPeloConteudo(new Uint8Array([0xff]))).toBeNull();
  });
});

describe('enviarFoto', () => {
  it('recusa conteúdo que não é imagem, mesmo com o tipo declarado como PNG', async () => {
    const falso = new File(['<script>alert(1)</script>'], 'foto.png', { type: 'image/png' });

    await expect(enviarFoto(falso, 'http://localhost')).rejects.toMatchObject({
      codigo: 'ARQUIVO_INVALIDO',
    });
  });
});

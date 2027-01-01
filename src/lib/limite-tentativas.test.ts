import { beforeEach, describe, expect, it } from 'vitest';
import {
  exigirTentativaDisponivel,
  JANELA_MS,
  limparFalhas,
  MAX_FALHAS,
  registrarFalha,
} from './limite-tentativas';

describe('limite de tentativas', () => {
  beforeEach(() => limparFalhas());

  const falhar = (vezes: number, agora: number) => {
    for (let i = 0; i < vezes; i++) registrarFalha('chave', agora);
  };

  it('libera até o limite e bloqueia a partir dele', () => {
    falhar(MAX_FALHAS - 1, 0);
    expect(() => exigirTentativaDisponivel('chave', 1)).not.toThrow();
    falhar(1, 0);
    expect(() => exigirTentativaDisponivel('chave', 1)).toThrow(/Muitas tentativas/);
  });

  it('volta a liberar quando a janela termina', () => {
    falhar(MAX_FALHAS, 0);
    expect(() => exigirTentativaDisponivel('chave', JANELA_MS)).not.toThrow();
  });

  it('um login correto zera a contagem', () => {
    falhar(MAX_FALHAS, 0);
    limparFalhas('chave');
    expect(() => exigirTentativaDisponivel('chave', 1)).not.toThrow();
  });
});

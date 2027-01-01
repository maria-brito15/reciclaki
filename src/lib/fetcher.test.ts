import { describe, expect, it } from 'vitest';
import { ApiErro, mensagemDeErro } from './fetcher';

describe('mensagemDeErro', () => {
  it('usa a mensagem que veio da API', () => {
    const erro = new ApiErro(
      'SALDO_INSUFICIENTE',
      'Saldo insuficiente para este resgate.',
      {},
      422,
    );

    expect(mensagemDeErro(erro)).toBe('Saldo insuficiente para este resgate.');
  });

  it('cai numa mensagem genérica em português para erros de rede ou desconhecidos', () => {
    expect(mensagemDeErro(new TypeError('Failed to fetch'))).toBe(
      'Não foi possível concluir agora. Tente novamente.',
    );
    expect(mensagemDeErro(undefined)).toBe('Não foi possível concluir agora. Tente novamente.');
  });
});

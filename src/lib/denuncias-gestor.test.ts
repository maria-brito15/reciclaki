// src/lib/denuncias-gestor.test.ts
import { describe, expect, it } from 'vitest';
import { descreverErroAvanco, montarQueryRetorno } from './denuncias-gestor';
import { ApiErro } from './fetcher';

describe('montarQueryRetorno', () => {
  it('omite parâmetros padrão', () => {
    expect(montarQueryRetorno(null, 1)).toBe('');
  });

  it('inclui situação e página', () => {
    expect(montarQueryRetorno('RESOLVIDA', 2)).toBe('?situacao=RESOLVIDA&pagina=2');
    expect(montarQueryRetorno(null, 3)).toBe('?pagina=3');
  });
});

describe('descreverErroAvanco', () => {
  const erro = (codigo: string, status: number, campos: Record<string, string> = {}) =>
    new ApiErro(codigo, 'mensagem da API', campos, status);

  it('403', () => {
    expect(descreverErroAvanco(erro('PERFIL_NAO_PERMITIDO', 403)).mensagem).toBe(
      'Você não tem permissão para atualizar denúncias.',
    );
  });

  it('409 recarrega e fecha o diálogo', () => {
    const r = descreverErroAvanco(erro('TRANSICAO_INVALIDA', 409));

    expect(r.conflito).toBe(true);
    expect(r.manterDialogo).toBe(false);
    expect(r.mensagem).toContain('já foi atualizada por outra pessoa');
  });

  it('422 mantém o diálogo aberto', () => {
    const r = descreverErroAvanco(erro('FOTO_OBRIGATORIA', 422));

    expect(r.manterDialogo).toBe(true);
    expect(r.mensagem).toBe('Envie a foto de comprovação para resolver a denúncia.');
  });

  it('404', () => {
    expect(descreverErroAvanco(erro('NAO_ENCONTRADO', 404)).mensagem).toBe(
      'Denúncia não encontrada.',
    );
  });

  it('400 usa o campo fotoUrl ou a mensagem da API', () => {
    expect(descreverErroAvanco(erro('VALIDACAO', 400, { fotoUrl: 'URL inválida.' })).mensagem).toBe(
      'URL inválida.',
    );
    expect(descreverErroAvanco(erro('VALIDACAO', 400)).mensagem).toBe('mensagem da API');
  });

  it('qualquer outro erro vira mensagem genérica', () => {
    expect(descreverErroAvanco(new Error('x')).mensagem).toContain('Não foi possível atualizar');
    expect(descreverErroAvanco(erro('ERRO_INTERNO', 500)).mensagem).toContain(
      'Não foi possível atualizar',
    );
  });
});

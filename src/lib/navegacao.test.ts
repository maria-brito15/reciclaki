import { describe, expect, it } from 'vitest';
import {
  abaAtiva,
  abasDaSecao,
  DESTINOS_GESTOR,
  DESTINOS_PARTICIPANTE,
  destinoAtivo,
  destinosDoPerfil,
} from './navegacao';

const ativo = (caminho: string) => destinoAtivo(DESTINOS_PARTICIPANTE, caminho)?.rotulo;

describe('navegacao', () => {
  it('cidadão e catador veem Início · Reciclar · Impacto · Perfil', () => {
    expect(destinosDoPerfil('CIDADAO').map((d) => d.rotulo)).toEqual([
      'Início',
      'Reciclar',
      'Impacto',
      'Perfil',
    ]);
    expect(destinosDoPerfil('CATADOR')).toBe(DESTINOS_PARTICIPANTE);
  });

  it('gestor usa o menu de gestão, com link para a transparência', () => {
    expect(destinosDoPerfil('GESTOR')).toBe(DESTINOS_GESTOR);
    expect(DESTINOS_GESTOR.some((d) => d.href === '/painel')).toBe(true);
  });

  it('visitante vê um menu que não exige login', () => {
    expect(destinosDoPerfil(null).map((d) => d.rotulo)).toContain('Impacto');
  });

  describe('destino ativo por prefixo de rota', () => {
    it.each([
      ['/mapa', 'Início'],
      ['/pontos/abc', 'Início'],
      ['/descartes', 'Reciclar'],
      ['/descartes/novo', 'Reciclar'],
      ['/materiais', 'Reciclar'],
      ['/catador/entrega', 'Reciclar'],
      ['/painel', 'Impacto'],
      ['/denuncias/REC-2026-00001', 'Impacto'],
      ['/sugestoes/nova', 'Impacto'],
      ['/perfil', 'Perfil'],
      ['/resgates/RES-2026-00031', 'Perfil'],
      ['/recompensas', 'Perfil'],
    ])('%s → %s', (caminho, esperado) => {
      expect(ativo(caminho)).toBe(esperado);
    });

    it('"/" só casa exatamente (não ativa tudo)', () => {
      expect(ativo('/descartes')).not.toBe('Início');
    });
  });

  describe('sub-abas', () => {
    it('Entrega aparece só para o catador', () => {
      const reciclar = DESTINOS_PARTICIPANTE[1];

      expect(abasDaSecao(reciclar, 'CATADOR').map((a) => a.rotulo)).toContain('Entrega');
      expect(abasDaSecao(reciclar, 'CIDADAO').map((a) => a.rotulo)).not.toContain('Entrega');
    });

    it('não há sub-abas para visitante nem para gestor', () => {
      expect(abasDaSecao(DESTINOS_PARTICIPANTE[1], null)).toEqual([]);
      expect(abasDaSecao(DESTINOS_PARTICIPANTE[1], 'GESTOR')).toEqual([]);
    });

    it('a aba mais específica vence: /descartes/novo não ativa "Meus descartes"', () => {
      const abas = abasDaSecao(DESTINOS_PARTICIPANTE[1], 'CIDADAO');

      expect(abaAtiva(abas, '/descartes/novo')?.rotulo).toBe('Novo descarte');
      expect(abaAtiva(abas, '/descartes')?.rotulo).toBe('Meus descartes');
    });

    it('detalhes mantêm a aba da lista ativa', () => {
      const abas = abasDaSecao(DESTINOS_PARTICIPANTE[2], 'CIDADAO');

      expect(abaAtiva(abas, '/denuncias/REC-2026-00123')?.rotulo).toBe('Minhas denúncias');
      expect(abaAtiva(abas, '/denuncias/nova')?.rotulo).toBe('Nova denúncia');
    });
  });
});

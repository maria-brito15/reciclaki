// src/lib/busca.test.ts
import { describe, expect, it } from 'vitest';
import { relevancia, singularizar, termosDeBusca } from './busca';

describe('singularizar', () => {
  it.each([
    ['pilhas', 'pilha'],
    ['eletronicos', 'eletronico'],
    ['papeis', 'papel'],
    ['metais', 'metal'],
    ['jornais', 'jornal'],
    ['aerossois', 'aerossol'],
    ['papeloes', 'papelao'],
    ['paes', 'pao'],
    ['carregadores', 'carregador'],
    ['luzes', 'luz'],
    ['latoes', 'latao'],
    ['bens', 'bem'],
    ['pet', 'pet'],
    ['vidro', 'vidro'],
  ])('%s -> %s', (plural, singular) => {
    expect(singularizar(plural)).toBe(singular);
  });
});

describe('termosDeBusca', () => {
  it('ignora acento, caixa, pontuação e palavras vazias', () => {
    expect(termosDeBusca('  Papéis e PAPELÕES! ')).toEqual(['papel', 'papelao']);
    expect(termosDeBusca('Óleo de cozinha')).toEqual(['oleo', 'cozinha']);
  });

  it('devolve vazio quando só há palavras vazias', () => {
    expect(termosDeBusca('de a o')).toEqual([]);
  });
});

describe('relevancia', () => {
  const papel = { nome: 'Papel e papelão', palavrasChave: ['jornal', 'revista', 'caixas'] };

  it('acha com e sem acento, no singular e no plural', () => {
    for (const busca of ['papelão', 'papelao', 'PAPELÕES', 'papéis', 'caixa', 'jornais']) {
      expect(relevancia(termosDeBusca(busca), papel)).not.toBeNull();
    }
  });

  it('acha por prefixo a partir de 3 letras', () => {
    expect(relevancia(termosDeBusca('revis'), papel)).not.toBeNull();
    expect(relevancia(termosDeBusca('re'), papel)).toBeNull();
  });

  it('devolve null quando nenhum termo aparece', () => {
    expect(relevancia(termosDeBusca('vidro'), papel)).toBeNull();
  });

  it('pontua mais o nome que a palavra-chave', () => {
    const noNome = relevancia(['papel'], papel)!;
    const naChave = relevancia(['jornal'], papel)!;

    expect(noNome.pontuacao).toBeGreaterThan(naChave.pontuacao);
  });
});

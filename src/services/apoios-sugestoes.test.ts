// src/services/apoios-sugestoes.test.ts
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Sessao } from '@/lib/auth';
import { LIMITE_DEMANDA_POPULAR } from '@/lib/config';
import { CENTRO_BH } from '@/lib/geo';
import { ApoioSugestao, PontoColeta, SugestaoPonto, type SituacaoSugestao } from '@/models';
import { encerrarBanco, iniciarBanco, limparBanco } from '@/test/banco';
import { criarUsuario, novoId } from '@/test/fabricas';
import { apoiarSugestao, obterSugestao } from './sugestoes';

beforeAll(async () => {
  await iniciarBanco();
});
afterAll(async () => {
  await encerrarBanco();
});
beforeEach(async () => {
  await limparBanco();
});

function apoiador(perfil: Sessao['perfil'] = 'CIDADAO'): Sessao {
  return { id: novoId(), perfil };
}

async function novaSugestao(situacao: SituacaoSugestao = 'EM_ANALISE') {
  const autor = await criarUsuario();
  const sugestao = await SugestaoPonto.create({
    usuarioId: autor._id,
    localizacao: { type: 'Point', coordinates: [CENTRO_BH.lng, CENTRO_BH.lat] },
    fotoUrl: 'https://exemplo.public.blob.vercel-storage.com/foto.jpg',
    descricao: 'Praça sem nenhum ponto de coleta por perto.',
    situacao,
  });
  const sessaoAutor: Sessao = { id: autor._id.toString(), perfil: 'CIDADAO' };

  return { id: sugestao._id.toString(), autor: sessaoAutor };
}

async function apoiarVezes(id: string, vezes: number) {
  let ultimo = { totalApoios: 0, demandaPopular: false };

  for (let i = 0; i < vezes; i++) ultimo = await apoiarSugestao(apoiador(), id);

  return ultimo;
}

async function marcaNoBanco(id: string): Promise<boolean> {
  return (await SugestaoPonto.obterPorId(id))!.demandaPopular;
}

async function apoiosDe(id: string) {
  return (await ApoioSugestao.listar()).filter((a) => String(a.sugestaoPontoId) === id);
}

async function apoiosNoBanco(id: string): Promise<number> {
  return (await apoiosDe(id)).length;
}

describe('apoiarSugestao: demanda popular', () => {
  it('usa o limite padrão de 15 apoios', () => {
    expect(LIMITE_DEMANDA_POPULAR).toBe(15);
  });

  it('14 apoios mantêm a marca falsa', async () => {
    const { id } = await novaSugestao();
    const resultado = await apoiarVezes(id, 14);

    expect(resultado).toEqual({ totalApoios: 14, demandaPopular: false });
    expect(await marcaNoBanco(id)).toBe(false);
  });

  it('o 15º apoio liga a marca, sem aprovar a sugestão nem criar ponto', async () => {
    const { id } = await novaSugestao();

    await apoiarVezes(id, 14);

    const resultado = await apoiarSugestao(apoiador('CATADOR'), id);

    expect(resultado).toEqual({ totalApoios: 15, demandaPopular: true });
    expect(await marcaNoBanco(id)).toBe(true);

    const sugestao = await SugestaoPonto.obterPorId(id);

    expect(sugestao!.situacao).toBe('EM_ANALISE');
    expect(await PontoColeta.listar()).toHaveLength(0);
  });

  it('o 15º apoio simultâneo do mesmo usuário não duplica', async () => {
    const { id } = await novaSugestao();
    const decimoQuinto = apoiador();

    await apoiarVezes(id, 14);

    const resultados = await Promise.allSettled([
      apoiarSugestao(decimoQuinto, id),
      apoiarSugestao(decimoQuinto, id),
    ]);
    const recusados = resultados.filter((r) => r.status === 'rejected');

    expect(resultados.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(recusados).toHaveLength(1);
    expect(recusados[0]!.reason).toMatchObject({ codigo: 'JA_APOIOU' });
    expect(await apoiosNoBanco(id)).toBe(15);
    expect(await marcaNoBanco(id)).toBe(true);
  });

  it('14º e 15º apoios simultâneos de usuários distintos contam os dois e ligam a marca', async () => {
    const { id } = await novaSugestao();

    await apoiarVezes(id, 13);
    await Promise.all([apoiarSugestao(apoiador(), id), apoiarSugestao(apoiador(), id)]);

    expect(await apoiosNoBanco(id)).toBe(15);
    expect(await marcaNoBanco(id)).toBe(true);
  });

  it('a marca não desliga se a sugestão perder apoios depois', async () => {
    const { id } = await novaSugestao();

    await apoiarVezes(id, 15);

    for (const apoio of (await apoiosDe(id)).slice(0, 5)) {
      await ApoioSugestao.excluir(String(apoio._id));
    }

    const resultado = await apoiarSugestao(apoiador(), id);

    expect(resultado).toEqual({ totalApoios: 11, demandaPopular: true });
    expect(await marcaNoBanco(id)).toBe(true);
  });
});

describe('apoiarSugestao: unicidade', () => {
  it('apoio repetido retorna JA_APOIOU (409) e não incrementa a contagem', async () => {
    const { id } = await novaSugestao();
    const eu = apoiador();

    await apoiarSugestao(eu, id);
    await expect(apoiarSugestao(eu, id)).rejects.toMatchObject({
      codigo: 'JA_APOIOU',
      status: 409,
    });
    expect(await apoiosNoBanco(id)).toBe(1);
  });

  it('duplo clique simultâneo do mesmo usuário conta apenas 1', async () => {
    const { id } = await novaSugestao();
    const eu = apoiador();
    const resultados = await Promise.allSettled([apoiarSugestao(eu, id), apoiarSugestao(eu, id)]);

    expect(resultados.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(await apoiosNoBanco(id)).toBe(1);
    expect((await obterSugestao(eu, id)).totalApoios).toBe(1);
  });

  it('apoiadaPorMim fica verdadeiro só para quem apoiou', async () => {
    const { id } = await novaSugestao();
    const eu = apoiador();

    await apoiarSugestao(eu, id);

    expect((await obterSugestao(eu, id)).apoiadaPorMim).toBe(true);
    expect((await obterSugestao(apoiador(), id)).apoiadaPorMim).toBe(false);
  });
});

describe('apoiarSugestao: regras de negócio', () => {
  it('autor apoiando a própria sugestão retorna AUTOR_NAO_APOIA (422)', async () => {
    const { id, autor } = await novaSugestao();

    await expect(apoiarSugestao(autor, id)).rejects.toMatchObject({
      codigo: 'AUTOR_NAO_APOIA',
      status: 422,
    });
    expect(await apoiosNoBanco(id)).toBe(0);
  });

  it.each(['APROVADA', 'REJEITADA'] as const)(
    'sugestão %s rejeita apoio com SUGESTAO_NAO_ABERTA (422)',
    async (situacao) => {
      const { id } = await novaSugestao(situacao);

      await expect(apoiarSugestao(apoiador(), id)).rejects.toMatchObject({
        codigo: 'SUGESTAO_NAO_ABERTA',
        status: 422,
      });
      expect(await apoiosNoBanco(id)).toBe(0);
    },
  );

  it('GESTOR não apoia', async () => {
    const { id } = await novaSugestao();

    await expect(apoiarSugestao(apoiador('GESTOR'), id)).rejects.toMatchObject({
      codigo: 'PERFIL_NAO_PERMITIDO',
    });
    expect(await apoiosNoBanco(id)).toBe(0);
  });

  it('NAO_ENCONTRADO para sugestão inexistente ou id malformado', async () => {
    const inexistente = novoId();

    await expect(apoiarSugestao(apoiador(), inexistente)).rejects.toMatchObject({
      codigo: 'NAO_ENCONTRADO',
    });
    await expect(apoiarSugestao(apoiador(), 'abc')).rejects.toMatchObject({
      codigo: 'NAO_ENCONTRADO',
    });
  });
});

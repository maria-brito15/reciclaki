// src/services/denuncias-gestor.test.ts
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { restheart } from '@/lib/restheart';
import { Denuncia, ObjectId } from '@/models';
import { atualizarDenunciaSchema } from '@/schemas/denuncias';
import { encerrarBanco, iniciarBanco, limparBanco } from '@/test/banco';
import { criarUsuario } from '@/test/fabricas';
import { limparCachePainel, obterPainel } from './painel';
import {
  atualizarDenuncia,
  criarDenuncia,
  listarDenunciasGestor,
  listarMinhasDenuncias,
  obterDenuncia,
  obterDenunciaGestor,
} from './denuncias';

const FOTO = 'https://exemplo.public.blob.vercel-storage.com/prova.jpg';
const LOCAL: [number, number] = [-43.9345, -19.9167];
const ENTRADA = { localizacao: LOCAL, fotoUrl: FOTO, descricao: 'Entulho acumulado na calçada.' };
const SEQUENCIA = ['RECEBIDA', 'ENCAMINHADA_REGIONAL', 'EQUIPE_DESIGNADA', 'RESOLVIDA'] as const;

type Situacao = (typeof SEQUENCIA)[number];

let numero = 0;

beforeAll(async () => {
  await iniciarBanco();
});
afterAll(async () => {
  await encerrarBanco();
});
beforeEach(async () => {
  await limparBanco();
});

async function gestor() {
  const usuario = await criarUsuario({ perfil: 'GESTOR' });

  return { id: usuario._id.toString(), perfil: 'GESTOR' as const };
}

async function denunciaEm(situacao: Situacao = 'RECEBIDA', usuarioId?: string) {
  const autor = usuarioId ?? String((await criarUsuario())._id);
  const protocolo = `REC-2026-${String(++numero).padStart(5, '0')}`;
  const historico = SEQUENCIA.slice(0, SEQUENCIA.indexOf(situacao) + 1).map((s, i) => ({
    situacao: s,
    dataHora: new Date(Date.UTC(2026, 0, 1 + i)),
  }));
  const criada = await Denuncia.create({
    protocolo,
    usuarioId: new ObjectId(autor),
    localizacao: { type: 'Point', coordinates: LOCAL },
    fotoUrl: FOTO,
    descricao: 'Denúncia já existente no banco.',
    situacao,
    historico,
  });

  return String(criada._id);
}

async function situacaoNoBanco(id: string) {
  const doc = await restheart.obter('denuncias', id);

  return { situacao: doc!.situacao, historico: doc!.historico as unknown[] };
}

describe('listarDenunciasGestor', () => {
  it('devolve { itens, pagina, limite, total } com resolvidas inclusive', async () => {
    await denunciaEm('RECEBIDA');
    await denunciaEm('RESOLVIDA');

    const pagina = await listarDenunciasGestor({ pagina: 1, limite: 20 });

    expect(pagina).toMatchObject({ pagina: 1, limite: 20, total: 2 });
    expect(pagina.itens).toHaveLength(2);
    expect(pagina.itens[0]).toEqual({
      id: expect.any(String),
      protocolo: expect.stringMatching(/^REC-\d{4}-\d{5}$/),
      situacao: expect.any(String),
      descricao: 'Denúncia já existente no banco.',
      localizacao: LOCAL,
      fotoUrl: FOTO,
      atualizadoEm: expect.stringMatching(/^2026-01-0\dT/),
      usuarioNome: expect.any(String),
    });
  });

  it('filtra por situação e conta com o mesmo filtro', async () => {
    await denunciaEm('RECEBIDA');
    await denunciaEm('RESOLVIDA');
    await denunciaEm('RESOLVIDA');

    const pagina = await listarDenunciasGestor({ situacao: 'RESOLVIDA', pagina: 1, limite: 20 });

    expect(pagina.total).toBe(2);
    expect(pagina.itens.every((i) => i.situacao === 'RESOLVIDA')).toBe(true);
  });

  it('pagina, do protocolo mais recente para o mais antigo', async () => {
    for (let i = 0; i < 5; i++) await denunciaEm('RECEBIDA');

    const p1 = await listarDenunciasGestor({ pagina: 1, limite: 2 });
    const p3 = await listarDenunciasGestor({ pagina: 3, limite: 2 });

    expect(p1.itens).toHaveLength(2);
    expect(p3.itens).toHaveLength(1);
    expect(p1.total).toBe(5);
    expect(p1.itens[0]!.protocolo > p1.itens[1]!.protocolo).toBe(true);
    expect(p1.itens[1]!.protocolo > p3.itens[0]!.protocolo).toBe(true);
  });
});

describe('obterDenunciaGestor', () => {
  it('traz histórico, localização, foto e nome do denunciante', async () => {
    const autor = await criarUsuario();
    const id = await denunciaEm('ENCAMINHADA_REGIONAL', String(autor._id));
    const dto = await obterDenunciaGestor(id);

    expect(dto.id).toBe(id);
    expect(dto.situacao).toBe('ENCAMINHADA_REGIONAL');
    expect(dto.historico.map((h) => h.situacao)).toEqual(['RECEBIDA', 'ENCAMINHADA_REGIONAL']);
    expect(dto.localizacao).toEqual(LOCAL);
    expect(dto.fotoUrl).toBe(FOTO);
    expect(dto.usuarioNome).toBe(autor.nome);
  });

  it('usuarioNome é null se o autor não existe mais', async () => {
    const id = await denunciaEm('RECEBIDA', new ObjectId('a'.repeat(24)).toString());

    expect((await obterDenunciaGestor(id)).usuarioNome).toBeNull();
  });

  it('NAO_ENCONTRADO para id inexistente ou malformado', async () => {
    await expect(obterDenunciaGestor('b'.repeat(24))).rejects.toMatchObject({
      codigo: 'NAO_ENCONTRADO',
    });
    await expect(obterDenunciaGestor('abc')).rejects.toMatchObject({ codigo: 'NAO_ENCONTRADO' });
  });
});

describe('atualizarDenuncia', () => {
  it('avança RECEBIDA → … → RESOLVIDA, uma entrada de histórico por passo, em ordem crescente', async () => {
    const sessao = await gestor();
    const id = await denunciaEm('RECEBIDA');
    const [, ...passos] = SEQUENCIA;

    for (const situacao of passos) {
      const dto = await atualizarDenuncia(
        id,
        { situacao, ...(situacao === 'RESOLVIDA' ? { fotoUrl: FOTO } : {}) },
        sessao,
      );

      expect(dto.situacao).toBe(situacao);
    }

    const final = await obterDenunciaGestor(id);
    const datas = final.historico.map((h) => new Date(h.dataHora).getTime());

    expect(final.historico.map((h) => h.situacao)).toEqual([...SEQUENCIA]);
    expect([...datas].sort((a, b) => a - b)).toEqual(datas);
  });

  it('grava dataHora como Date no MongoDB (não como texto)', async () => {
    const id = await denunciaEm('RECEBIDA');

    await atualizarDenuncia(id, { situacao: 'ENCAMINHADA_REGIONAL' }, await gestor());

    const bruto = await restheart.requisitar<{ historico: { dataHora: unknown }[] }>(
      `/${process.env.RESTHEART_DATABASE ?? 'reciclaki'}/denuncias/${id}`,
      {},
      { rep: 's' },
    );

    const nova = bruto.dados.historico.at(-1)!.dataHora;

    expect(nova).toBeInstanceOf(Date);
  });

  it('pular etapa → TRANSICAO_INVALIDA e o documento não muda', async () => {
    const id = await denunciaEm('RECEBIDA');

    await expect(
      atualizarDenuncia(id, { situacao: 'EQUIPE_DESIGNADA' }, await gestor()),
    ).rejects.toMatchObject({ codigo: 'TRANSICAO_INVALIDA' });

    const depois = await situacaoNoBanco(id);

    expect(depois.situacao).toBe('RECEBIDA');
    expect(depois.historico).toHaveLength(1);
  });

  it('voltar, repetir ou alterar RESOLVIDA → TRANSICAO_INVALIDA', async () => {
    const sessao = await gestor();
    const meio = await denunciaEm('ENCAMINHADA_REGIONAL');
    const resolvida = await denunciaEm('RESOLVIDA');

    for (const [id, situacao] of [
      [meio, 'RECEBIDA'],
      [meio, 'ENCAMINHADA_REGIONAL'],
      [resolvida, 'RECEBIDA'],
      [resolvida, 'RESOLVIDA'],
    ] as const) {
      await expect(
        atualizarDenuncia(id, { situacao, fotoUrl: FOTO }, sessao),
      ).rejects.toMatchObject({ codigo: 'TRANSICAO_INVALIDA' });
    }
  });

  it('resolver sem foto → FOTO_OBRIGATORIA e o documento não muda', async () => {
    const id = await denunciaEm('EQUIPE_DESIGNADA');

    await expect(
      atualizarDenuncia(id, { situacao: 'RESOLVIDA' }, await gestor()),
    ).rejects.toMatchObject({ codigo: 'FOTO_OBRIGATORIA' });

    const depois = await situacaoNoBanco(id);

    expect(depois.situacao).toBe('EQUIPE_DESIGNADA');
    expect(depois.historico).toHaveLength(3);
  });

  it('a foto ao resolver fica na entrada RESOLVIDA do histórico', async () => {
    const id = await denunciaEm('EQUIPE_DESIGNADA');
    const dto = await atualizarDenuncia(
      id,
      { situacao: 'RESOLVIDA', fotoUrl: FOTO },
      await gestor(),
    );

    expect(dto.historico.at(-1)).toMatchObject({ situacao: 'RESOLVIDA', fotoUrl: FOTO });
  });

  it('aceita foto numa transição que não resolve e a grava na entrada', async () => {
    const id = await denunciaEm('RECEBIDA');
    const dto = await atualizarDenuncia(
      id,
      { situacao: 'ENCAMINHADA_REGIONAL', fotoUrl: FOTO },
      await gestor(),
    );

    expect(dto.historico.at(-1)).toMatchObject({ situacao: 'ENCAMINHADA_REGIONAL', fotoUrl: FOTO });
  });

  it('NAO_ENCONTRADO para id inexistente ou malformado', async () => {
    const sessao = await gestor();

    await expect(
      atualizarDenuncia('c'.repeat(24), { situacao: 'ENCAMINHADA_REGIONAL' }, sessao),
    ).rejects.toMatchObject({ codigo: 'NAO_ENCONTRADO' });
    await expect(
      atualizarDenuncia('abc', { situacao: 'ENCAMINHADA_REGIONAL' }, sessao),
    ).rejects.toMatchObject({ codigo: 'NAO_ENCONTRADO' });
  });

  it('perfil diferente de GESTOR → PERFIL_NAO_PERMITIDO, sem alterar nada', async () => {
    const id = await denunciaEm('RECEBIDA');
    const cidadao = await criarUsuario();

    await expect(
      atualizarDenuncia(
        id,
        { situacao: 'ENCAMINHADA_REGIONAL' },
        { id: String(cidadao._id), perfil: 'CIDADAO' },
      ),
    ).rejects.toMatchObject({ codigo: 'PERFIL_NAO_PERMITIDO' });
    expect((await situacaoNoBanco(id)).situacao).toBe('RECEBIDA');
  });

  it('concorrência: duas requisições para a mesma transição → uma vence e a outra recebe 409', async () => {
    const sessao = await gestor();
    const id = await denunciaEm('RECEBIDA');

    const resultados = await Promise.allSettled([
      atualizarDenuncia(id, { situacao: 'ENCAMINHADA_REGIONAL' }, sessao),
      atualizarDenuncia(id, { situacao: 'ENCAMINHADA_REGIONAL' }, sessao),
    ]);
    const ok = resultados.filter((r) => r.status === 'fulfilled');
    const falhas = resultados.filter((r) => r.status === 'rejected');

    expect(ok).toHaveLength(1);
    expect(falhas).toHaveLength(1);
    expect((falhas[0] as PromiseRejectedResult).reason).toMatchObject({
      codigo: 'TRANSICAO_INVALIDA',
    });
    expect((await situacaoNoBanco(id)).historico).toHaveLength(2);
  });
});

describe('validação (schema)', () => {
  const campos = (entrada: unknown) => {
    const r = atualizarDenunciaSchema.safeParse(entrada);

    return r.success ? {} : Object.fromEntries(r.error.issues.map((i) => [i.path[0], i.message]));
  };

  it('exige situação válida', () => {
    expect(campos({})).toHaveProperty('situacao');
    expect(campos({ situacao: 'ARQUIVADA' })).toHaveProperty('situacao');
  });

  it('fotoUrl só aceita https; vazia vale como ausente', () => {
    expect(campos({ situacao: 'RESOLVIDA', fotoUrl: 'http://exemplo.com/a.jpg' })).toHaveProperty(
      'fotoUrl',
    );
    expect(campos({ situacao: 'RESOLVIDA', fotoUrl: 'javascript:alert(1)' })).toHaveProperty(
      'fotoUrl',
    );
    expect(atualizarDenunciaSchema.parse({ situacao: 'RESOLVIDA', fotoUrl: '  ' }).fotoUrl).toBe(
      undefined,
    );
    expect(
      atualizarDenunciaSchema.safeParse({ situacao: 'RESOLVIDA', fotoUrl: FOTO }).success,
    ).toBe(true);
  });
});

describe('painel e regressão do RF-06', () => {
  it('denúncia resolvida continua na lista do gestor e conta no painel', async () => {
    const sessao = await gestor();
    const id = await denunciaEm('EQUIPE_DESIGNADA');

    await atualizarDenuncia(id, { situacao: 'RESOLVIDA', fotoUrl: FOTO }, sessao);
    limparCachePainel();

    const todas = await listarDenunciasGestor({ pagina: 1, limite: 20 });
    const resolvidas = await listarDenunciasGestor({
      situacao: 'RESOLVIDA',
      pagina: 1,
      limite: 20,
    });

    expect(todas.itens.map((i) => i.id)).toContain(id);
    expect(resolvidas.itens.map((i) => i.id)).toEqual([id]);
    expect((await obterPainel()).denunciasResolvidas).toBe(1);
  });

  it('criarDenuncia, listarMinhasDenuncias e obterDenuncia continuam funcionando', async () => {
    const autor = await criarUsuario();
    const sessao = { id: String(autor._id), perfil: 'CIDADAO' as const };
    const criada = await criarDenuncia(sessao, ENTRADA);
    const minhas = await listarMinhasDenuncias(sessao);

    expect(minhas.map((d) => d.protocolo)).toEqual([criada.protocolo]);
    expect((await obterDenuncia(sessao, criada.protocolo)).situacao).toBe('RECEBIDA');

    const dto = await atualizarDenuncia(
      criada.id,
      { situacao: 'ENCAMINHADA_REGIONAL' },
      await gestor(),
    );

    expect(dto.historico).toHaveLength(2);
  });
});

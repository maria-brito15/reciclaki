// src/services/resgates.test.ts
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Sessao } from '@/lib/auth';
import { restheart, TransacaoRestHeart } from '@/lib/restheart';
import { ObjectId, Recompensa, Resgate, Usuario, type IUsuario } from '@/models';
import {
  JANELA_DUPLICIDADE_MS,
  listarMeusResgates,
  listarRecompensas,
  proximoCodigoResgate,
  resgatar,
} from '@/services/resgates';
import { encerrarBanco, iniciarBanco, limparBanco } from '@/test/banco';
import { criarUsuario } from '@/test/fabricas';

const T0 = new Date('2026-06-01T12:00:00.000Z');
const FUTURO = new Date('2099-12-31T23:59:59.000Z');

beforeAll(async () => {
  process.env.JWT_SECRET = 'segredo-de-teste-com-mais-de-32-caracteres';
  await iniciarBanco();
});
afterAll(encerrarBanco);
beforeEach(limparBanco);
afterEach(() => vi.restoreAllMocks());

const sessaoDe = (u: IUsuario): Sessao => ({ id: String(u._id), perfil: u.perfil });
const em = (data: Date) => ({ agora: () => data });

async function recompensa(custoPontos = 15, dataValidade = FUTURO) {
  return Recompensa.create({ descricao: 'Vale-transporte', custoPontos, dataValidade });
}

async function saldoDe(u: IUsuario): Promise<number> {
  return (await Usuario.obterPorId(String(u._id)))!.saldoPontos;
}

async function resgatesDe(u: IUsuario) {
  return restheart.listarFiltrado('resgates', {
    filtro: { usuarioId: new ObjectId(String(u._id)) },
  });
}

async function totalDeResgates(): Promise<number> {
  return (await Resgate.listar()).length;
}

async function codigoOcupado(codigo: string) {
  const dono = await criarUsuario();

  await restheart.criar('resgates', {
    usuarioId: new ObjectId(String(dono._id)),
    recompensaId: new ObjectId('665f0000000000000000aaaa'),
    dataHora: T0,
    pontosUtilizados: 15,
    codigo,
    situacao: 'UTILIZADO',
  });
}

describe('catálogo', () => {
  it('TC-01 lista descrição, custo, validade e marca vencidas', async () => {
    await recompensa(15, FUTURO);
    await recompensa(30, new Date('2020-01-01T00:00:00Z'));

    const itens = await listarRecompensas(T0);

    expect(itens).toHaveLength(2);
    expect(itens.find((i) => i.custoPontos === 15)).toMatchObject({
      descricao: 'Vale-transporte',
      dataValidade: FUTURO.toISOString(),
      vencida: false,
    });
    expect(itens.find((i) => i.custoPontos === 30)?.vencida).toBe(true);
  });
});

describe('resgatar — caminho feliz', () => {
  it('TC-02 saldo 19, custo 15 → saldo 4 e um resgate DISPONIVEL', async () => {
    const u = await criarUsuario({ saldoPontos: 19 });
    const r = await recompensa();
    const res = await resgatar(sessaoDe(u), { recompensaId: String(r._id) }, em(T0));

    expect(res.saldoPontos).toBe(4);
    expect(res.resgate).toMatchObject({
      recompensaId: String(r._id),
      descricao: 'Vale-transporte',
      pontosUtilizados: 15,
      situacao: 'DISPONIVEL',
      dataHora: T0.toISOString(),
      codigo: 'RES-2026-00001',
    });
    expect(await saldoDe(u)).toBe(4);

    const gravados = await resgatesDe(u);

    expect(gravados).toHaveLength(1);
    expect(String(gravados[0]!._id)).toBe(res.resgate.id);
  });

  it.each(['CIDADAO', 'CATADOR'] as const)(
    'TC-16 %s resgata os próprios pontos',
    async (perfil) => {
      const u = await criarUsuario({ perfil, saldoPontos: 15 });
      const r = await recompensa();
      const res = await resgatar(sessaoDe(u), { recompensaId: String(r._id) }, em(T0));

      expect(res.saldoPontos).toBe(0);
      expect(await resgatesDe(u)).toHaveLength(1);
    },
  );

  it('TC-17 histórico guarda o custo cobrado mesmo se a recompensa mudar depois', async () => {
    const u = await criarUsuario({ saldoPontos: 19 });
    const r = await recompensa(15);

    await resgatar(sessaoDe(u), { recompensaId: String(r._id) }, em(T0));
    await restheart.substituirPorId('recompensas', { ...r, custoPontos: 99 });

    const [item] = await listarMeusResgates(sessaoDe(u));

    expect(item!.pontosUtilizados).toBe(15);
    expect((await Resgate.listar())[0]!.pontosUtilizados).toBe(15);
  });
});

describe('resgatar — recusas sem efeitos', () => {
  it('GESTOR recebe PERFIL_NAO_PERMITIDO e nada muda', async () => {
    const g = await criarUsuario({ perfil: 'GESTOR', saldoPontos: 100 });
    const r = await recompensa();

    await expect(
      resgatar(sessaoDe(g), { recompensaId: String(r._id) }, em(T0)),
    ).rejects.toMatchObject({ codigo: 'PERFIL_NAO_PERMITIDO' });
    expect(await saldoDe(g)).toBe(100);
    expect(await totalDeResgates()).toBe(0);
  });

  it('TC-13 saldo 4, custo 15 → SALDO_INSUFICIENTE, saldo 4', async () => {
    const u = await criarUsuario({ saldoPontos: 4 });
    const r = await recompensa();

    await expect(
      resgatar(sessaoDe(u), { recompensaId: String(r._id) }, em(T0)),
    ).rejects.toMatchObject({ codigo: 'SALDO_INSUFICIENTE' });
    expect(await saldoDe(u)).toBe(4);
    expect(await totalDeResgates()).toBe(0);
  });

  it('TC-03 recompensa vencida (inclusive dataValidade == agora) → RECOMPENSA_VENCIDA', async () => {
    const u = await criarUsuario({ saldoPontos: 50 });
    const passada = await recompensa(15, new Date('2026-01-01T00:00:00Z'));
    const igual = await recompensa(15, T0);

    for (const r of [passada, igual]) {
      await expect(
        resgatar(sessaoDe(u), { recompensaId: String(r._id) }, em(T0)),
      ).rejects.toMatchObject({ codigo: 'RECOMPENSA_VENCIDA' });
    }
    expect(await saldoDe(u)).toBe(50);
    expect(await totalDeResgates()).toBe(0);
  });

  it('TC-10 recompensa inexistente → NAO_ENCONTRADO', async () => {
    const u = await criarUsuario({ saldoPontos: 50 });

    await expect(
      resgatar(sessaoDe(u), { recompensaId: '665f0000000000000000ffff' }, em(T0)),
    ).rejects.toMatchObject({ codigo: 'NAO_ENCONTRADO' });
    expect(await saldoDe(u)).toBe(50);
  });

  it('usuário da sessão inexistente → NAO_ENCONTRADO sem criar resgate', async () => {
    const r = await recompensa();

    await expect(
      resgatar(
        { id: '665f0000000000000000bbbb', perfil: 'CIDADAO' },
        { recompensaId: String(r._id) },
        em(T0),
      ),
    ).rejects.toMatchObject({ codigo: 'NAO_ENCONTRADO' });
    expect(await totalDeResgates()).toBe(0);
  });
});

describe('resgatar — janela anti-duplo de 10 s', () => {
  it('TC-04 repetição em até 10 s → RESGATE_DUPLICADO, um único débito', async () => {
    const u = await criarUsuario({ saldoPontos: 45 });
    const r = await recompensa();
    const entrada = { recompensaId: String(r._id) };

    await resgatar(sessaoDe(u), entrada, em(T0));
    await expect(
      resgatar(sessaoDe(u), entrada, em(new Date(T0.getTime() + JANELA_DUPLICIDADE_MS))),
    ).rejects.toMatchObject({ codigo: 'RESGATE_DUPLICADO' });
    expect(await saldoDe(u)).toBe(30);
    expect(await resgatesDe(u)).toHaveLength(1);
  });

  it('duplicidade tem precedência sobre saldo insuficiente (19→4, clique repetido)', async () => {
    const u = await criarUsuario({ saldoPontos: 19 });
    const r = await recompensa();
    const entrada = { recompensaId: String(r._id) };

    await resgatar(sessaoDe(u), entrada, em(T0));
    await expect(
      resgatar(sessaoDe(u), entrada, em(new Date(T0.getTime() + 2000))),
    ).rejects.toMatchObject({ codigo: 'RESGATE_DUPLICADO' });
    expect(await saldoDe(u)).toBe(4);
  });

  it('TC-15 após a janela, novo resgate é permitido; outra recompensa não é bloqueada', async () => {
    const u = await criarUsuario({ saldoPontos: 60 });
    const a = await recompensa();
    const b = await recompensa();

    await resgatar(sessaoDe(u), { recompensaId: String(a._id) }, em(T0));
    await resgatar(sessaoDe(u), { recompensaId: String(b._id) }, em(new Date(T0.getTime() + 1000)));

    const depois = await resgatar(
      sessaoDe(u),
      { recompensaId: String(a._id) },
      em(new Date(T0.getTime() + JANELA_DUPLICIDADE_MS + 1)),
    );

    expect(depois.saldoPontos).toBe(15);
    expect(await resgatesDe(u)).toHaveLength(3);
  });
});

describe('resgatar — concorrência real', () => {
  it('TC-05 duas chamadas simultâneas com saldo para uma: um sucesso, saldo 0, um resgate', async () => {
    for (let rodada = 0; rodada < 8; rodada++) {
      await limparBanco();

      const u = await criarUsuario({ saldoPontos: 15 });
      const r = await recompensa();
      const entrada = { recompensaId: String(r._id) };
      const resultados = await Promise.allSettled([
        resgatar(sessaoDe(u), entrada),
        resgatar(sessaoDe(u), entrada),
      ]);
      const ok = resultados.filter((x) => x.status === 'fulfilled');
      const falhas = resultados.filter((x): x is PromiseRejectedResult => x.status === 'rejected');

      expect(ok, `rodada ${rodada}`).toHaveLength(1);
      expect(['RESGATE_DUPLICADO', 'SALDO_INSUFICIENTE']).toContain(falhas[0]!.reason.codigo);
      expect(await saldoDe(u)).toBe(0);
      expect(await resgatesDe(u)).toHaveLength(1);
    }
  });

  it('TC-04 rajada de 6 cliques idênticos com saldo para todos: um único débito', async () => {
    const u = await criarUsuario({ saldoPontos: 90 });
    const r = await recompensa();
    const entrada = { recompensaId: String(r._id) };
    const resultados = await Promise.allSettled(
      Array.from({ length: 6 }, () => resgatar(sessaoDe(u), entrada)),
    );

    expect(resultados.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
    expect(await saldoDe(u)).toBe(75);
    expect(await resgatesDe(u)).toHaveLength(1);
  });

  it('rajada de 20 usuários diferentes: todos resgatam, códigos únicos, um débito cada', async () => {
    const r = await recompensa();
    const usuarios = await Promise.all(
      Array.from({ length: 20 }, () => criarUsuario({ saldoPontos: 20 })),
    );
    const resultados = await Promise.all(
      usuarios.map((u) => resgatar(sessaoDe(u), { recompensaId: String(r._id) })),
    );
    const codigos = resultados.map((x) => x.resgate.codigo);

    expect(new Set(codigos).size).toBe(20);
    expect(resultados.every((x) => x.saldoPontos === 5)).toBe(true);
    expect(await totalDeResgates()).toBe(20);

    for (const u of usuarios) expect(await saldoDe(u)).toBe(5);
  }, 60_000);
});

describe('resgatar — atomicidade e códigos', () => {
  it('TC-06 falha ao criar o resgate após o débito → rollback: saldo 19, zero resgates', async () => {
    const u = await criarUsuario({ saldoPontos: 19 });
    const r = await recompensa();
    let saldoDentroDaTransacao: unknown;

    vi.spyOn(TransacaoRestHeart.prototype, 'criar').mockImplementation(async function (
      this: TransacaoRestHeart,
    ) {
      saldoDentroDaTransacao = (await this.obter('usuarios', String(u._id)))?.saldoPontos;
      throw new Error('falha injetada na inserção do resgate');
    });

    await expect(resgatar(sessaoDe(u), { recompensaId: String(r._id) }, em(T0))).rejects.toThrow(
      /falha injetada/,
    );
    expect(saldoDentroDaTransacao).toBe(4);
    expect(await saldoDe(u)).toBe(19);
    expect(await totalDeResgates()).toBe(0);
  });

  it('TC-06 falha real do banco (código sempre colidindo) esgota 5 tentativas sem efeitos', async () => {
    await codigoOcupado('RES-2026-00031');

    const u = await criarUsuario({ saldoPontos: 19 });
    const r = await recompensa();
    const gerador = vi.fn(async () => 'RES-2026-00031');

    await expect(
      resgatar(sessaoDe(u), { recompensaId: String(r._id) }, { ...em(T0), proximoCodigo: gerador }),
    ).rejects.toMatchObject({ code: 11000 });
    expect(gerador).toHaveBeenCalledTimes(5);
    expect(await saldoDe(u)).toBe(19);
    expect(await resgatesDe(u)).toHaveLength(0);
  });

  it('TC-07 colisão de código é repetida com segurança: um único débito', async () => {
    await codigoOcupado('RES-2026-00031');

    const u = await criarUsuario({ saldoPontos: 19 });
    const r = await recompensa();
    const gerador = vi
      .fn<(ano: number) => Promise<string>>()
      .mockResolvedValueOnce('RES-2026-00031')
      .mockResolvedValueOnce('RES-2026-00032');
    const res = await resgatar(
      sessaoDe(u),
      { recompensaId: String(r._id) },
      { ...em(T0), proximoCodigo: gerador },
    );

    expect(gerador).toHaveBeenCalledTimes(2);
    expect(res.resgate.codigo).toBe('RES-2026-00032');
    expect(res.saldoPontos).toBe(4);
    expect(await saldoDe(u)).toBe(4);
    expect(await resgatesDe(u)).toHaveLength(1);
  });

  it('TC-18 gerador respeita o RES-2026-00031 existente e usa o ano informado', async () => {
    await codigoOcupado('RES-2026-00031');
    await codigoOcupado('RES-2025-00099');

    expect(await proximoCodigoResgate(2026)).toBe('RES-2026-00032');
    expect(await proximoCodigoResgate(2025)).toBe('RES-2025-00100');
    expect(await proximoCodigoResgate(2030)).toBe('RES-2030-00001');

    const u = await criarUsuario({ saldoPontos: 15 });
    const r = await recompensa();
    const res = await resgatar(sessaoDe(u), { recompensaId: String(r._id) }, em(T0));

    expect(res.resgate.codigo).toBe('RES-2026-00032');
  });
});

describe('histórico', () => {
  it('TC-11 /meus devolve só os resgates do usuário da sessão', async () => {
    const a = await criarUsuario({ saldoPontos: 30 });
    const b = await criarUsuario({ saldoPontos: 30 });
    const r = await recompensa();

    await resgatar(sessaoDe(a), { recompensaId: String(r._id) }, em(T0));
    await resgatar(sessaoDe(b), { recompensaId: String(r._id) }, em(T0));

    const doA = await listarMeusResgates(sessaoDe(a));

    expect(doA).toHaveLength(1);
    expect(String((await resgatesDe(a))[0]!._id)).toBe(doA[0]!.id);
    expect(doA[0]).not.toHaveProperty('usuarioId');
  });

  it('TC-12 ordena por dataHora decrescente', async () => {
    const u = await criarUsuario({ saldoPontos: 100 });
    const recompensas = [await recompensa(), await recompensa(), await recompensa()];

    for (const [i, rec] of recompensas.entries()) {
      await resgatar(
        sessaoDe(u),
        { recompensaId: String(rec._id) },
        em(new Date(T0.getTime() + i * 60_000)),
      );
    }

    const horas = (await listarMeusResgates(sessaoDe(u))).map((x) => x.dataHora);

    expect(horas).toHaveLength(3);
    expect(horas).toEqual([...horas].sort().reverse());
  });
});

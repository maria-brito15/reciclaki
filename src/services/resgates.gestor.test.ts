// src/services/resgates.gestor.test.ts
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { restheart } from '@/lib/restheart';
import { Usuario } from '@/models';
import { consultar, marcarUtilizado } from '@/services/resgates';
import { encerrarBanco, iniciarBanco, limparBanco } from '@/test/banco';
import { criarRecompensa, criarResgate, criarUsuario } from '@/test/fabricas';

beforeAll(async () => {
  process.env.JWT_SECRET = 'segredo-de-teste-com-mais-de-32-caracteres';
  await iniciarBanco();
});
afterAll(encerrarBanco);
beforeEach(limparBanco);

const CODIGO_INEXISTENTE = 'RES-2026-99999';

async function situacaoNoBanco(codigo: string): Promise<string | undefined> {
  const [documento] = await restheart.listarFiltrado('resgates', { filtro: { codigo }, limite: 1 });

  return documento?.situacao as string | undefined;
}

describe('consultar (gestor)', () => {
  it('devolve recompensa, situação e o nome de quem resgatou', async () => {
    const usuario = await criarUsuario({ nome: 'Rosana Lima' });
    const recompensa = await criarRecompensa({ descricao: 'Vale-transporte', custoPontos: 15 });
    const resgate = await criarResgate({
      usuarioId: usuario._id,
      recompensaId: recompensa._id,
      codigo: 'RES-2026-00042',
    });

    const encontrado = await consultar('RES-2026-00042');

    expect(encontrado).toMatchObject({
      id: String(resgate._id),
      codigo: 'RES-2026-00042',
      descricao: 'Vale-transporte',
      pontosUtilizados: 15,
      situacao: 'DISPONIVEL',
      usuarioNome: 'Rosana Lima',
    });
  });

  it('não expõe dados pessoais além do nome', async () => {
    const usuario = await criarUsuario();
    const resgate = await criarResgate({ usuarioId: usuario._id });
    const encontrado = await consultar(resgate.codigo);

    expect(JSON.stringify(encontrado)).not.toContain(usuario.cpf);
    expect(JSON.stringify(encontrado)).not.toContain(usuario.email);
    expect(Object.keys(encontrado)).not.toContain('usuarioId');
  });

  it('aceita o código com espaços e em minúsculas', async () => {
    await criarResgate({ codigo: 'RES-2026-00007' });

    expect((await consultar('  res-2026-00007 ')).codigo).toBe('RES-2026-00007');
  });

  it('mostra um resgate já UTILIZADO sem alterá-lo', async () => {
    const resgate = await criarResgate({ situacao: 'UTILIZADO' });

    expect((await consultar(resgate.codigo)).situacao).toBe('UTILIZADO');
  });

  it('código inexistente → NAO_ENCONTRADO', async () => {
    await expect(consultar(CODIGO_INEXISTENTE)).rejects.toMatchObject({
      codigo: 'NAO_ENCONTRADO',
      status: 404,
    });
  });

  it('código malformado → NAO_ENCONTRADO', async () => {
    for (const lixo of ['', 'abc', 'RES-26-1', 'RES-2026-123456', '{"$ne":null}'])
      await expect(consultar(lixo)).rejects.toMatchObject({ codigo: 'NAO_ENCONTRADO' });
  });
});

describe('marcarUtilizado', () => {
  it('DISPONIVEL → UTILIZADO, persistido e devolvido', async () => {
    const resgate = await criarResgate();

    const resposta = await marcarUtilizado(resgate.codigo);

    expect(resposta).toMatchObject({ codigo: resgate.codigo, situacao: 'UTILIZADO' });
    expect(await situacaoNoBanco(resgate.codigo)).toBe('UTILIZADO');
  });

  it('muda só a situação: custo, data, código e saldo do usuário ficam intactos', async () => {
    const usuario = await criarUsuario({ saldoPontos: 4 });
    const resgate = await criarResgate({ usuarioId: usuario._id, pontosUtilizados: 15 });

    await marcarUtilizado(resgate.codigo);

    const [documento] = await restheart.listarFiltrado('resgates', {
      filtro: { codigo: resgate.codigo },
    });

    expect(documento).toMatchObject({ pontosUtilizados: 15, codigo: resgate.codigo });
    expect(new Date(documento!.dataHora as Date).getTime()).toBe(resgate.dataHora.getTime());
    expect((await Usuario.obterPorId(String(usuario._id)))!.saldoPontos).toBe(4);
  });

  it('segunda chamada → RESGATE_JA_UTILIZADO (409) e continua UTILIZADO', async () => {
    const resgate = await criarResgate();

    await marcarUtilizado(resgate.codigo);

    await expect(marcarUtilizado(resgate.codigo)).rejects.toMatchObject({
      codigo: 'RESGATE_JA_UTILIZADO',
      status: 409,
    });
    expect(await situacaoNoBanco(resgate.codigo)).toBe('UTILIZADO');
  });

  it('resgate que já nasceu UTILIZADO (como no seed) → RESGATE_JA_UTILIZADO', async () => {
    const resgate = await criarResgate({ situacao: 'UTILIZADO' });

    await expect(marcarUtilizado(resgate.codigo)).rejects.toMatchObject({
      codigo: 'RESGATE_JA_UTILIZADO',
    });
  });

  it('código inexistente → NAO_ENCONTRADO (404) e nada é criado', async () => {
    await expect(marcarUtilizado(CODIGO_INEXISTENTE)).rejects.toMatchObject({
      codigo: 'NAO_ENCONTRADO',
      status: 404,
    });
    expect(await restheart.listarFiltrado('resgates')).toHaveLength(0);
  });

  it('código malformado → NAO_ENCONTRADO', async () => {
    await expect(marcarUtilizado('qualquer coisa')).rejects.toMatchObject({
      codigo: 'NAO_ENCONTRADO',
    });
  });

  it('não afeta outros resgates, nem do mesmo usuário', async () => {
    const usuario = await criarUsuario();
    const alvo = await criarResgate({ usuarioId: usuario._id });
    const outro = await criarResgate({ usuarioId: usuario._id });

    await marcarUtilizado(alvo.codigo);

    expect(await situacaoNoBanco(outro.codigo)).toBe('DISPONIVEL');
  });

  it('aceita o código com espaços e em minúsculas', async () => {
    await criarResgate({ codigo: 'RES-2026-00013' });

    expect((await marcarUtilizado(' res-2026-00013')).situacao).toBe('UTILIZADO');
  });

  it('validações simultâneas do mesmo código: uma vence, as demais recebem 409', async () => {
    const resgate = await criarResgate();

    const resultados = await Promise.allSettled(
      Array.from({ length: 8 }, () => marcarUtilizado(resgate.codigo)),
    );
    const sucessos = resultados.filter((r) => r.status === 'fulfilled');
    const rejeitadas = resultados.filter(
      (r): r is PromiseRejectedResult => r.status === 'rejected',
    );

    expect(sucessos).toHaveLength(1);
    expect(rejeitadas).toHaveLength(7);
    for (const r of rejeitadas) expect(r.reason).toMatchObject({ codigo: 'RESGATE_JA_UTILIZADO' });
    expect(await situacaoNoBanco(resgate.codigo)).toBe('UTILIZADO');
  });
});

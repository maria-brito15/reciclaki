// src/services/descartes.test.ts
import { randomBytes } from 'node:crypto';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ErroApp, type CodigoErro } from '@/lib/erros';
import { emTransacao, TransacaoRestHeart } from '@/lib/restheart';
import { Descarte, ObjectId, PontoColeta, Usuario, type Id } from '@/models';
import type { RegistrarDescarteEntrada } from '@/schemas/descartes';
import { encerrarBanco, iniciarBanco, limparBanco } from '@/test/banco';
import { criarPontoColeta, criarTipoMaterial, criarUsuario } from '@/test/fabricas';
import { listarMeusDescartes, registrarDescarte } from './descartes';

const FOTO = 'https://exemplo.public.blob.vercel-storage.com/entrega.jpg';

const idAleatorio = () => randomBytes(12).toString('hex');

async function cenario(sobrescreverPonto: { aceitaPerigosos?: boolean } = {}) {
  const papel = await criarTipoMaterial({ nome: 'Papel e papelão', pontosPorQuilo: 2 });
  const pilhas = await criarTipoMaterial({ nome: 'Pilhas', pontosPorQuilo: 10, perigoso: true });
  const vidro = await criarTipoMaterial({ nome: 'Vidro', pontosPorQuilo: 3 });
  const ponto = await criarPontoColeta([papel._id, pilhas._id], {
    aceitaPerigosos: true,
    ...sobrescreverPonto,
  });
  const cidadao = await criarUsuario({ perfil: 'CIDADAO', saldoPontos: 4 });

  return { papel, pilhas, vidro, ponto, cidadao };
}

type Cenario = Awaited<ReturnType<typeof cenario>>;

function entradaPadrao(c: Cenario): RegistrarDescarteEntrada {
  return {
    pontoColetaId: c.ponto._id.toString(),
    itens: [
      { tipoMaterialId: c.papel._id.toString(), pesoKg: 4.5 },
      { tipoMaterialId: c.pilhas._id.toString(), pesoKg: 1, unidades: 16 },
    ],
  };
}

function sessaoDe(usuario: { _id: Id; perfil: 'CIDADAO' | 'CATADOR' | 'GESTOR' }) {
  return { id: usuario._id.toString(), perfil: usuario.perfil };
}

async function atualizar(colecao: string, id: Id, campos: Record<string, unknown>) {
  await emTransacao((tx) =>
    tx.atualizarCondicional(colecao, { _id: new ObjectId(String(id)) }, { $set: campos }),
  );
}

async function esperarErro(promessa: Promise<unknown>, codigo: CodigoErro) {
  const e = await promessa.then(
    () => null,
    (falha: unknown) => falha,
  );

  expect(e).toBeInstanceOf(ErroApp);
  expect((e as ErroApp).codigo).toBe(codigo);

  return e as ErroApp;
}

async function acumulados(pontoId: Id): Promise<Record<string, number>> {
  const ponto = await PontoColeta.obterPorId(String(pontoId));

  return Object.fromEntries(
    ponto!.materiaisAceitos.map((m) => [m.tipoMaterialId.toString(), m.acumuladoKg]),
  );
}

async function saldoDe(usuarioId: Id): Promise<number> {
  return (await Usuario.obterPorId(String(usuarioId)))!.saldoPontos;
}

async function totalDeDescartes(): Promise<number> {
  return (await Descarte.listar()).length;
}

async function semEfeitos(c: Cenario) {
  expect(await totalDeDescartes()).toBe(0);
  expect(await saldoDe(c.cidadao._id)).toBe(4);
  expect(Object.values(await acumulados(c.ponto._id))).toEqual([0, 0]);
}

beforeAll(async () => {
  process.env.JWT_SECRET ??= 'segredo-de-teste-com-mais-de-32-caracteres';
  await iniciarBanco();
});

afterEach(async () => {
  vi.restoreAllMocks();
  await limparBanco();
});

afterAll(async () => {
  await encerrarBanco();
});

describe('registrarDescarte', () => {
  let c: Cenario;

  beforeEach(async () => {
    c = await cenario();
  });

  it('4,5 kg de papel (2/kg) + 1 kg de pilhas (10/kg) gera 19 pontos', async () => {
    const antes = Date.now();
    const resultado = await registrarDescarte(sessaoDe(c.cidadao), {
      ...entradaPadrao(c),
      observacoes: '  Separado em sacolas  ',
    });

    expect(resultado.pontosGerados).toBe(19);
    expect(resultado.saldoPontos).toBe(23);
    expect(resultado.descarte).toMatchObject({
      pontoColetaId: c.ponto._id.toString(),
      pontoNome: c.ponto.nome,
      pontosGerados: 19,
      situacao: 'REALIZADO',
      observacoes: 'Separado em sacolas',
      itens: [
        { nome: 'Papel e papelão', pesoKg: 4.5, pontosPorQuiloAplicado: 2 },
        { nome: 'Pilhas', pesoKg: 1, unidades: 16, pontosPorQuiloAplicado: 10 },
      ],
    });

    const gravados = await Descarte.listar();

    expect(gravados).toHaveLength(1);

    const gravado = gravados[0]!;

    expect(gravado.usuarioId.toString()).toBe(c.cidadao._id.toString());
    expect(gravado.situacao).toBe('REALIZADO');
    expect(gravado.pontosGerados).toBe(19);
    expect(new Date(gravado.dataHora).getTime()).toBeGreaterThanOrEqual(antes - 1000);
    expect(gravado.itens.map((i) => i.pontosPorQuiloAplicado)).toEqual([2, 10]);

    expect(await saldoDe(c.cidadao._id)).toBe(23);
    expect(await acumulados(c.ponto._id)).toEqual({
      [c.papel._id.toString()]: 4.5,
      [c.pilhas._id.toString()]: 1,
    });
  });

  it('acumula sobre o valor que já estava no ponto', async () => {
    await registrarDescarte(sessaoDe(c.cidadao), entradaPadrao(c));
    await registrarDescarte(sessaoDe(c.cidadao), {
      pontoColetaId: c.ponto._id.toString(),
      itens: [{ tipoMaterialId: c.papel._id.toString(), pesoKg: 0.5 }],
    });

    expect(await acumulados(c.ponto._id)).toEqual({
      [c.papel._id.toString()]: 5,
      [c.pilhas._id.toString()]: 1,
    });
    expect(await saldoDe(c.cidadao._id)).toBe(24);
  });

  it('ignora dataHora enviada pelo cliente', async () => {
    const entrada = { ...entradaPadrao(c), dataHora: '2000-01-01T00:00:00Z' };

    await registrarDescarte(sessaoDe(c.cidadao), entrada as RegistrarDescarteEntrada);

    const [gravado] = await Descarte.listar();

    expect(new Date(gravado!.dataHora).getFullYear()).toBeGreaterThan(2000);
  });

  it('guarda o pontosPorQuilo como snapshot', async () => {
    const { descarte } = await registrarDescarte(sessaoDe(c.cidadao), entradaPadrao(c));

    await atualizar('tiposMateriais', c.papel._id, { pontosPorQuilo: 50 });

    const gravado = await Descarte.obterPorId(descarte.id);

    expect(gravado!.pontosGerados).toBe(19);
    expect(gravado!.itens[0]!.pontosPorQuiloAplicado).toBe(2);

    const pagina = await listarMeusDescartes(c.cidadao._id.toString(), { pagina: 1, limite: 20 });

    expect(pagina.itens[0]!.itens[0]!.pontosPorQuiloAplicado).toBe(2);
    expect(pagina.itens[0]!.pontosGerados).toBe(19);
  });

  it('recusa ponto INATIVO', async () => {
    await atualizar('pontosColeta', c.ponto._id, { situacao: 'INATIVO' });

    const e = await esperarErro(
      registrarDescarte(sessaoDe(c.cidadao), entradaPadrao(c)),
      'PONTO_INATIVO',
    );

    expect(e.campos).toHaveProperty('pontoColetaId');
    await semEfeitos(c);
  });

  it('recusa ponto inexistente', async () => {
    await esperarErro(
      registrarDescarte(sessaoDe(c.cidadao), {
        ...entradaPadrao(c),
        pontoColetaId: idAleatorio(),
      }),
      'NAO_ENCONTRADO',
    );
    await semEfeitos(c);
  });

  it('recusa material inexistente', async () => {
    await esperarErro(
      registrarDescarte(sessaoDe(c.cidadao), {
        pontoColetaId: c.ponto._id.toString(),
        itens: [{ tipoMaterialId: idAleatorio(), pesoKg: 1 }],
      }),
      'NAO_ENCONTRADO',
    );
    await semEfeitos(c);
  });

  it('recusa material que o ponto não aceita', async () => {
    const e = await esperarErro(
      registrarDescarte(sessaoDe(c.cidadao), {
        pontoColetaId: c.ponto._id.toString(),
        itens: [
          { tipoMaterialId: c.papel._id.toString(), pesoKg: 1 },
          { tipoMaterialId: c.vidro._id.toString(), pesoKg: 1 },
        ],
      }),
      'MATERIAL_NAO_ACEITO',
    );

    expect(e.campos).toHaveProperty(['itens.1.tipoMaterialId']);
    await semEfeitos(c);
  });

  it('recusa pilha (perigoso) em ponto sem perigosos', async () => {
    await atualizar('pontosColeta', c.ponto._id, { aceitaPerigosos: false });

    await esperarErro(
      registrarDescarte(sessaoDe(c.cidadao), entradaPadrao(c)),
      'PERIGOSO_NAO_ACEITO',
    );
    await semEfeitos(c);
  });

  it.each([
    ['zero', 0],
    ['negativo', -1],
    ['com 4 casas decimais', 1.2345],
    ['acima de 200 kg', 200.001],
    ['não finito', Number.NaN],
  ])('recusa peso %s', async (_, pesoKg) => {
    const e = await esperarErro(
      registrarDescarte(sessaoDe(c.cidadao), {
        pontoColetaId: c.ponto._id.toString(),
        itens: [{ tipoMaterialId: c.papel._id.toString(), pesoKg }],
      }),
      'PESO_INVALIDO',
    );

    expect(e.campos).toHaveProperty(['itens.0.pesoKg']);
    await semEfeitos(c);
  });

  it('aceita exatamente 200 kg e 3 casas decimais', async () => {
    const resultado = await registrarDescarte(sessaoDe(c.cidadao), {
      pontoColetaId: c.ponto._id.toString(),
      itens: [
        { tipoMaterialId: c.papel._id.toString(), pesoKg: 200 },
        { tipoMaterialId: c.pilhas._id.toString(), pesoKg: 0.125 },
      ],
    });

    expect(resultado.pontosGerados).toBe(Math.round((200_000 * 2 + 125 * 10) / 1000));
  });

  it('recusa itens vazios', async () => {
    await esperarErro(
      registrarDescarte(sessaoDe(c.cidadao), { pontoColetaId: c.ponto._id.toString(), itens: [] }),
      'VALIDACAO',
    );
    await semEfeitos(c);
  });

  it('recusa material repetido', async () => {
    const e = await esperarErro(
      registrarDescarte(sessaoDe(c.cidadao), {
        pontoColetaId: c.ponto._id.toString(),
        itens: [
          { tipoMaterialId: c.papel._id.toString(), pesoKg: 1 },
          { tipoMaterialId: c.papel._id.toString(), pesoKg: 2 },
        ],
      }),
      'VALIDACAO',
    );

    expect(e.campos).toHaveProperty(['itens.1.tipoMaterialId']);
    await semEfeitos(c);
  });

  it('recusa catador sem foto e aceita com foto', async () => {
    const catador = await criarUsuario({ perfil: 'CATADOR' });

    await esperarErro(registrarDescarte(sessaoDe(catador), entradaPadrao(c)), 'FOTO_OBRIGATORIA');
    await esperarErro(
      registrarDescarte(sessaoDe(catador), { ...entradaPadrao(c), fotoComprovanteUrl: '  ' }),
      'FOTO_OBRIGATORIA',
    );
    expect(await totalDeDescartes()).toBe(0);

    const resultado = await registrarDescarte(sessaoDe(catador), {
      ...entradaPadrao(c),
      fotoComprovanteUrl: FOTO,
    });

    expect(resultado.descarte.fotoComprovanteUrl).toBe(FOTO);
    expect(resultado.saldoPontos).toBe(19);
  });

  it('recusa gestor', async () => {
    const gestor = await criarUsuario({ perfil: 'GESTOR' });

    await esperarErro(
      registrarDescarte(sessaoDe(gestor), entradaPadrao(c)),
      'PERFIL_NAO_PERMITIDO',
    );
    await semEfeitos(c);
  });

  it('restringe perfis quando o chamador pede (RF-08)', async () => {
    await esperarErro(
      registrarDescarte(sessaoDe(c.cidadao), entradaPadrao(c), { perfis: ['CATADOR'] }),
      'PERFIL_NAO_PERMITIDO',
    );
  });

  it('desfaz tudo se a atualização do ponto falhar depois de gravar descarte e saldo', async () => {
    const original = TransacaoRestHeart.prototype.atualizarCondicional;
    const vistoNaTransacao = { descartes: 0, saldo: 0 };
    const espiao = vi
      .spyOn(TransacaoRestHeart.prototype, 'atualizarCondicional')
      .mockImplementation(async function (this: TransacaoRestHeart, colecao, filtro, atualizacao) {
        if (colecao !== 'pontosColeta') return original.call(this, colecao, filtro, atualizacao);

        vistoNaTransacao.descartes = (await this.listar('descartes')).length;
        vistoNaTransacao.saldo = (await this.obter('usuarios', String(c.cidadao._id)))!
          .saldoPontos as number;
        throw new Error('falha simulada no ponto');
      });

    await expect(registrarDescarte(sessaoDe(c.cidadao), entradaPadrao(c))).rejects.toThrow(
      'falha simulada no ponto',
    );
    expect(espiao).toHaveBeenCalled();
    expect(vistoNaTransacao).toEqual({ descartes: 1, saldo: 23 });
    vi.restoreAllMocks();
    await semEfeitos(c);
  });

  it('desfaz o descarte se a atualização do saldo falhar', async () => {
    const original = TransacaoRestHeart.prototype.atualizarCondicional;

    vi.spyOn(TransacaoRestHeart.prototype, 'atualizarCondicional').mockImplementation(
      async function (this: TransacaoRestHeart, colecao, filtro, atualizacao) {
        if (colecao === 'usuarios') throw new Error('falha simulada no saldo');

        return original.call(this, colecao, filtro, atualizacao);
      },
    );

    await expect(registrarDescarte(sessaoDe(c.cidadao), entradaPadrao(c))).rejects.toThrow(
      'falha simulada no saldo',
    );
    vi.restoreAllMocks();
    await semEfeitos(c);
  });

  it('aceita ponto gravado com referências ObjectId (formato do seed)', async () => {
    const ponto = await PontoColeta.obterPorId(String(c.ponto._id));

    await atualizar('pontosColeta', c.ponto._id, {
      materiaisAceitos: ponto!.materiaisAceitos.map((m) => ({
        ...m,
        tipoMaterialId: new ObjectId(String(m.tipoMaterialId)),
      })),
    });

    const resultado = await registrarDescarte(sessaoDe(c.cidadao), entradaPadrao(c));

    expect(resultado.pontosGerados).toBe(19);
    expect(await acumulados(c.ponto._id)).toEqual({
      [c.papel._id.toString()]: 4.5,
      [c.pilhas._id.toString()]: 1,
    });
  });

  it('não perde pontos nem acumulado com descartes simultâneos no mesmo ponto', async () => {
    const entrada = {
      pontoColetaId: c.ponto._id.toString(),
      itens: [{ tipoMaterialId: c.papel._id.toString(), pesoKg: 1 }],
    };

    await Promise.all(
      Array.from({ length: 5 }, () => registrarDescarte(sessaoDe(c.cidadao), entrada)),
    );

    expect(await totalDeDescartes()).toBe(5);
    expect(await saldoDe(c.cidadao._id)).toBe(4 + 5 * 2);
    expect((await acumulados(c.ponto._id))[c.papel._id.toString()]).toBe(5);
  });
});

describe('listarMeusDescartes', () => {
  it('traz só os do próprio usuário, do mais novo ao mais antigo, paginado', async () => {
    const c = await cenario();
    const outro = await criarUsuario();
    const entrada = (pesoKg: number) => ({
      pontoColetaId: c.ponto._id.toString(),
      itens: [{ tipoMaterialId: c.papel._id.toString(), pesoKg }],
    });

    for (const [dia, peso] of [
      [2, 2],
      [3, 3],
      [1, 1],
    ]) {
      const { descarte } = await registrarDescarte(sessaoDe(c.cidadao), entrada(peso!));

      await atualizar('descartes', descarte.id, {
        dataHora: new Date(Date.UTC(2026, 8, dia!, 12)),
      });
    }

    await registrarDescarte(sessaoDe(outro), entrada(10));

    const id = c.cidadao._id.toString();
    const primeira = await listarMeusDescartes(id, { pagina: 1, limite: 2 });

    expect(primeira.total).toBe(3);
    expect(primeira.pagina).toBe(1);
    expect(primeira.limite).toBe(2);
    expect(primeira.itens.map((d) => d.itens[0]!.pesoKg)).toEqual([3, 2]);
    expect(primeira.itens[0]).toMatchObject({
      pontoNome: c.ponto.nome,
      itens: [{ nome: 'Papel e papelão', tipoMaterialId: c.papel._id.toString() }],
    });

    const segunda = await listarMeusDescartes(id, { pagina: 2, limite: 2 });

    expect(segunda.itens.map((d) => d.itens[0]!.pesoKg)).toEqual([1]);
    expect(segunda.total).toBe(3);

    const vazia = await listarMeusDescartes(idAleatorio(), {
      pagina: 1,
      limite: 20,
    });

    expect(vazia).toEqual({ itens: [], pagina: 1, limite: 20, total: 0 });
  });
});

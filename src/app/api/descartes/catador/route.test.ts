// src/app/api/descartes/catador/route.test.ts
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { GET as listarMeus } from '@/app/api/descartes/meus/route';
import type { Perfil } from '@/lib/perfis';
import { Descarte, ObjectId, Usuario } from '@/models';
import { limparCachePainel, obterPainel } from '@/services/painel';
import { encerrarBanco, iniciarBanco, limparBanco } from '@/test/banco';
import { criarPontoColeta, criarTipoMaterial, criarUsuario } from '@/test/fabricas';
import { contextoDaRota, requisicao } from '@/test/sessao';
import type { DescarteCriado, ErroApi, Pagina, Descarte as DescarteDto } from '@/types/api';
import { POST } from './route';

const URL_ROTA = 'http://localhost:3000/api/descartes/catador';
const URL_MEUS = 'http://localhost:3000/api/descartes/meus';
const FOTO = 'https://exemplo.com/comprovante.jpg';

process.env.JWT_SECRET ??= 'segredo-de-teste-com-mais-de-32-caracteres';

beforeAll(iniciarBanco);
afterAll(encerrarBanco);
beforeEach(async () => {
  await limparBanco();
  limparCachePainel();
});
afterEach(limparBanco);

async function cenario() {
  const papel = await criarTipoMaterial({ nome: 'Papel e papelão', pontosPorQuilo: 2 });
  const ponto = await criarPontoColeta([papel._id]);
  const catador = await criarUsuario({ perfil: 'CATADOR' });

  return { papel, ponto, catador };
}

function corpoDe(
  ponto: { _id: unknown },
  material: { _id: unknown },
  sobrescrever: Record<string, unknown> = {},
) {
  return {
    pontoColetaId: String(ponto._id),
    itens: [{ tipoMaterialId: String(material._id), pesoKg: 4.5 }],
    fotoComprovanteUrl: FOTO,
    ...sobrescrever,
  };
}

async function enviar(perfil: Perfil | undefined, usuarioId: unknown, corpo: unknown) {
  return POST(
    await requisicao({
      metodo: 'POST',
      url: URL_ROTA,
      perfil,
      usuarioId: usuarioId === undefined ? undefined : String(usuarioId),
      corpo,
    }),
    contextoDaRota(),
  );
}

async function saldoDe(usuarioId: unknown) {
  return (await Usuario.obterPorId(String(usuarioId)))!.saldoPontos;
}

async function erroDa(resposta: Response) {
  return ((await resposta.json()) as ErroApi).erro;
}

describe('POST /api/descartes/catador', () => {
  it('401 NAO_AUTENTICADO sem sessão', async () => {
    const { papel, ponto } = await cenario();
    const resposta = await enviar(undefined, undefined, corpoDe(ponto, papel));

    expect(resposta.status).toBe(401);
    expect((await erroDa(resposta)).codigo).toBe('NAO_AUTENTICADO');
  });

  it.each(['CIDADAO', 'GESTOR'] as const)('403 PERFIL_NAO_PERMITIDO para %s', async (perfil) => {
    const { papel, ponto } = await cenario();
    const usuario = await criarUsuario({ perfil });
    const resposta = await enviar(perfil, usuario._id, corpoDe(ponto, papel));

    expect(resposta.status).toBe(403);
    expect((await erroDa(resposta)).codigo).toBe('PERFIL_NAO_PERMITIDO');
    expect(await Descarte.listar()).toHaveLength(0);
    expect(await saldoDe(usuario._id)).toBe(0);
  });

  it('422 FOTO_OBRIGATORIA sem fotoComprovanteUrl, sem gravar nem creditar', async () => {
    const { papel, ponto, catador } = await cenario();
    const corpo = corpoDe(ponto, papel);

    delete (corpo as { fotoComprovanteUrl?: string }).fotoComprovanteUrl;

    const resposta = await enviar('CATADOR', catador._id, corpo);
    const erro = await erroDa(resposta);

    expect(resposta.status).toBe(422);
    expect(erro.codigo).toBe('FOTO_OBRIGATORIA');
    expect(erro.campos).toHaveProperty('fotoComprovanteUrl');
    expect(await Descarte.listar()).toHaveLength(0);
    expect(await saldoDe(catador._id)).toBe(0);
  });

  it('rejeita foto só com espaços (a validação de URL barra antes) sem gravar nada', async () => {
    const { papel, ponto, catador } = await cenario();
    const resposta = await enviar(
      'CATADOR',
      catador._id,
      corpoDe(ponto, papel, { fotoComprovanteUrl: '   ' }),
    );
    const erro = await erroDa(resposta);

    expect(resposta.status).toBe(400);
    expect(erro.codigo).toBe('VALIDACAO');
    expect(erro.campos).toHaveProperty('fotoComprovanteUrl');
    expect(await Descarte.listar()).toHaveLength(0);
    expect(await saldoDe(catador._id)).toBe(0);
  });

  it('201 com foto: pontos = peso × pontosPorQuiloAplicado, saldo e foto gravados', async () => {
    const { papel, ponto, catador } = await cenario();
    const resposta = await enviar('CATADOR', catador._id, corpoDe(ponto, papel));
    const corpo = (await resposta.json()) as DescarteCriado;

    expect(resposta.status).toBe(201);
    expect(corpo.pontosGerados).toBe(9);
    expect(corpo.saldoPontos).toBe(9);
    expect(corpo.descarte).toMatchObject({
      situacao: 'REALIZADO',
      pontosGerados: 9,
      fotoComprovanteUrl: FOTO,
    });
    expect(corpo.descarte.itens[0]).toMatchObject({
      nome: 'Papel e papelão',
      pesoKg: 4.5,
      pontosPorQuiloAplicado: 2,
    });
    expect(await saldoDe(catador._id)).toBe(9);

    const gravados = await Descarte.listar();

    expect(gravados).toHaveLength(1);
    expect(gravados[0]!.fotoComprovanteUrl).toBe(FOTO);
  });

  it('aceita peso fracionado (0,5 kg)', async () => {
    const { papel, ponto, catador } = await cenario();
    const resposta = await enviar(
      'CATADOR',
      catador._id,
      corpoDe(ponto, papel, { itens: [{ tipoMaterialId: String(papel._id), pesoKg: 0.5 }] }),
    );

    expect(resposta.status).toBe(201);
    expect(((await resposta.json()) as DescarteCriado).pontosGerados).toBe(1);
  });

  describe('entradas inválidas não gravam nada', () => {
    async function conferirSemEfeitos(
      resposta: Response,
      status: number,
      codigo: string,
      catadorId: unknown,
    ) {
      expect(resposta.status).toBe(status);
      expect((await erroDa(resposta)).codigo).toBe(codigo);
      expect(await Descarte.listar()).toHaveLength(0);
      expect(await saldoDe(catadorId)).toBe(0);
    }

    it('422 PONTO_INATIVO', async () => {
      const { papel, catador } = await cenario();
      const inativo = await criarPontoColeta([papel._id], { situacao: 'INATIVO' });

      await conferirSemEfeitos(
        await enviar('CATADOR', catador._id, corpoDe(inativo, papel)),
        422,
        'PONTO_INATIVO',
        catador._id,
      );
    });

    it('404 NAO_ENCONTRADO para ponto inexistente', async () => {
      const { papel, catador } = await cenario();

      await conferirSemEfeitos(
        await enviar(
          'CATADOR',
          catador._id,
          corpoDe({ _id: new ObjectId('64b7f0c2a1b2c3d4e5f60718') }, papel),
        ),
        404,
        'NAO_ENCONTRADO',
        catador._id,
      );
    });

    it('422 MATERIAL_NAO_ACEITO quando o ponto não aceita o material', async () => {
      const { ponto, catador } = await cenario();
      const vidro = await criarTipoMaterial({ nome: 'Vidro' });

      await conferirSemEfeitos(
        await enviar('CATADOR', catador._id, corpoDe(ponto, vidro)),
        422,
        'MATERIAL_NAO_ACEITO',
        catador._id,
      );
    });

    it('422 PERIGOSO_NAO_ACEITO para material perigoso em ponto que não aceita perigosos', async () => {
      const { catador } = await cenario();
      const pilha = await criarTipoMaterial({ nome: 'Pilhas', perigoso: true });
      const ponto = await criarPontoColeta([pilha._id], { aceitaPerigosos: false });

      await conferirSemEfeitos(
        await enviar('CATADOR', catador._id, corpoDe(ponto, pilha)),
        422,
        'PERIGOSO_NAO_ACEITO',
        catador._id,
      );
    });

    it.each([0, -1])('400 VALIDACAO para peso %s', async (pesoKg) => {
      const { papel, ponto, catador } = await cenario();
      const resposta = await enviar(
        'CATADOR',
        catador._id,
        corpoDe(ponto, papel, { itens: [{ tipoMaterialId: String(papel._id), pesoKg }] }),
      );

      expect(resposta.status).toBe(400);
      expect(await Descarte.listar()).toHaveLength(0);
      expect(await saldoDe(catador._id)).toBe(0);

      const erro = await erroDa(resposta);

      expect(erro.codigo).toBe('VALIDACAO');
      expect(erro.campos).toHaveProperty(['itens.0.pesoKg']);
    });

    it('422 PESO_INVALIDO acima do teto de 200 kg por item', async () => {
      const { papel, ponto, catador } = await cenario();

      await conferirSemEfeitos(
        await enviar(
          'CATADOR',
          catador._id,
          corpoDe(ponto, papel, {
            itens: [{ tipoMaterialId: String(papel._id), pesoKg: 200.5 }],
          }),
        ),
        422,
        'PESO_INVALIDO',
        catador._id,
      );
    });

    it('400 VALIDACAO para material repetido', async () => {
      const { papel, ponto, catador } = await cenario();
      const item = { tipoMaterialId: String(papel._id), pesoKg: 1 };

      await conferirSemEfeitos(
        await enviar('CATADOR', catador._id, corpoDe(ponto, papel, { itens: [item, item] })),
        400,
        'VALIDACAO',
        catador._id,
      );
    });
  });

  it('a entrega aparece em GET /api/descartes/meus com pontoNome e itens', async () => {
    const { papel, ponto, catador } = await cenario();

    await enviar('CATADOR', catador._id, corpoDe(ponto, papel));

    const resposta = await listarMeus(
      await requisicao({
        url: URL_MEUS,
        perfil: 'CATADOR',
        usuarioId: String(catador._id),
      }),
      contextoDaRota(),
    );
    const pagina = (await resposta.json()) as Pagina<DescarteDto>;

    expect(resposta.status).toBe(200);
    expect(pagina.total).toBe(1);
    expect(pagina.itens[0]).toMatchObject({
      pontoNome: ponto.nome,
      pontosGerados: 9,
      fotoComprovanteUrl: FOTO,
    });
    expect(pagina.itens[0]!.itens[0]).toMatchObject({ nome: 'Papel e papelão', pesoKg: 4.5 });
  });

  it('a entrega entra em porPerfil.CATADOR no painel', async () => {
    const { papel, ponto, catador } = await cenario();

    await enviar('CATADOR', catador._id, corpoDe(ponto, papel));

    const { descartes } = await obterPainel();

    expect(descartes).toEqual({ totalKg: 4.5, porPerfil: { CIDADAO: 0, CATADOR: 4.5 } });
  });
});

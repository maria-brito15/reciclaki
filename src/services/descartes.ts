// src/services/descartes.ts
import { descarteDto, idDe } from '@/lib/dto';
import { ehErroApp, erro } from '@/lib/erros';
import { paginar, type Paginacao } from '@/lib/paginacao';
import { PARTICIPANTES, type Perfil } from '@/lib/perfis';
import { calcularPontos, gramasParaKg, validarPesoItem } from '@/lib/pesos';
import { emTransacao, restheart, type Documento } from '@/lib/restheart';
import {
  Descarte,
  ObjectId,
  type IDescarte,
  type IPontoColeta,
  type ITipoMaterial,
} from '@/models';
import type { RegistrarDescarteEntrada } from '@/schemas/descartes';

export interface UsuarioDoDescarte {
  id: string;
  perfil: Perfil;
}

export interface OpcoesRegistroDescarte {
  perfis?: readonly Perfil[];
}

export type DescarteDto = ReturnType<typeof descarteDto>;

export interface DescarteRegistrado {
  descarte: DescarteDto;
  pontosGerados: number;
  saldoPontos: number;
}

interface ItemValidado {
  materialId: ObjectId;
  gramas: number;
  unidades?: number;
}

function paraData(valor: unknown): Date {
  return valor instanceof Date ? valor : new Date(String(valor));
}

function normalizarDescarte(d: Documento): IDescarte {
  return { ...(d as unknown as IDescarte), dataHora: paraData(d.dataHora) };
}

function paraObjectId(valor: string, campo: string): ObjectId {
  try {
    return new ObjectId(valor);
  } catch {
    throw erro('VALIDACAO', 'Identificador inválido.', { [campo]: 'Identificador inválido.' });
  }
}

function mesmoId(id: ObjectId): { $in: [ObjectId, string] } {
  return { $in: [id, id.toString()] };
}

function pesoEmGramas(pesoKg: number, campo: string): number {
  try {
    return validarPesoItem(pesoKg);
  } catch (e) {
    if (ehErroApp(e)) throw erro(e.codigo, e.message, { [campo]: e.message });
    throw e;
  }
}

function validarItens(itens: RegistrarDescarteEntrada['itens']): ItemValidado[] {
  if (!itens || itens.length === 0) {
    throw erro('VALIDACAO', 'Informe ao menos um item.', { itens: 'Informe ao menos um item.' });
  }

  const vistos = new Set<string>();

  return itens.map((item, indice) => {
    const campo = `itens.${indice}`;
    const materialId = paraObjectId(item.tipoMaterialId, `${campo}.tipoMaterialId`);

    if (vistos.has(idDe(materialId))) {
      const mensagem = 'Este material já foi informado em outro item.';

      throw erro('VALIDACAO', mensagem, { [`${campo}.tipoMaterialId`]: mensagem });
    }
    vistos.add(idDe(materialId));

    if (item.unidades !== undefined && !(Number.isInteger(item.unidades) && item.unidades > 0)) {
      const mensagem = 'As unidades devem ser um número inteiro maior que 0.';

      throw erro('VALIDACAO', mensagem, { [`${campo}.unidades`]: mensagem });
    }

    return {
      materialId,
      gramas: pesoEmGramas(item.pesoKg, `${campo}.pesoKg`),
      ...(item.unidades !== undefined ? { unidades: item.unidades } : {}),
    };
  });
}

function conferirMateriais(
  itens: readonly ItemValidado[],
  ponto: IPontoColeta,
  materiais: ReadonlyMap<string, ITipoMaterial>,
): void {
  const aceitos = new Set(ponto.materiaisAceitos.map((m) => idDe(m.tipoMaterialId)));

  itens.forEach((item, indice) => {
    const campo = `itens.${indice}.tipoMaterialId`;
    const material = materiais.get(idDe(item.materialId));

    if (!material) {
      throw erro('NAO_ENCONTRADO', 'Material não encontrado.', {
        [campo]: 'Material não encontrado.',
      });
    }
    if (!aceitos.has(idDe(item.materialId))) {
      const mensagem = `Este ponto não aceita ${material.nome}.`;

      throw erro('MATERIAL_NAO_ACEITO', mensagem, { [campo]: mensagem });
    }
    if (material.perigoso && !ponto.aceitaPerigosos) {
      const mensagem = `Este ponto não aceita materiais perigosos (${material.nome}).`;

      throw erro('PERIGOSO_NAO_ACEITO', mensagem, { [campo]: mensagem });
    }
  });
}

export async function registrarDescarte(
  usuario: UsuarioDoDescarte,
  entrada: RegistrarDescarteEntrada,
  { perfis = PARTICIPANTES }: OpcoesRegistroDescarte = {},
): Promise<DescarteRegistrado> {
  if (!perfis.includes(usuario.perfil)) throw erro('PERFIL_NAO_PERMITIDO');

  const fotoComprovanteUrl = entrada.fotoComprovanteUrl?.trim() || undefined;

  if (usuario.perfil === 'CATADOR' && !fotoComprovanteUrl) {
    const mensagem = 'A foto do comprovante é obrigatória para catadores.';

    throw erro('FOTO_OBRIGATORIA', mensagem, { fotoComprovanteUrl: mensagem });
  }

  const usuarioId = paraObjectId(usuario.id, 'usuarioId');
  const pontoId = paraObjectId(entrada.pontoColetaId, 'pontoColetaId');
  const itens = validarItens(entrada.itens);
  const observacoes = entrada.observacoes?.trim() || undefined;

  return emTransacao(async (tx) => {
    const ponto = (await tx.obter('pontosColeta', pontoId.toString())) as IPontoColeta | null;

    if (!ponto) {
      throw erro('NAO_ENCONTRADO', 'Ponto de coleta não encontrado.', {
        pontoColetaId: 'Ponto de coleta não encontrado.',
      });
    }
    if (ponto.situacao !== 'ATIVO') {
      throw erro('PONTO_INATIVO', 'Este ponto de coleta está inativo.', {
        pontoColetaId: 'Este ponto de coleta está inativo.',
      });
    }

    const listaMateriais = (await tx.listar('tiposMateriais', {
      filtro: { _id: { $in: itens.map((item) => item.materialId) } },
    })) as unknown as ITipoMaterial[];
    const materiais = new Map(listaMateriais.map((m) => [idDe(m._id), m]));

    conferirMateriais(itens, ponto, materiais);

    const itensDoDescarte = itens.map((item) => ({
      tipoMaterialId: item.materialId,
      pesoKg: gramasParaKg(item.gramas),
      ...(item.unidades !== undefined ? { unidades: item.unidades } : {}),
      pontosPorQuiloAplicado: materiais.get(idDe(item.materialId))!.pontosPorQuilo,
    }));
    const pontosGerados = calcularPontos(
      itens.map((item, indice) => ({
        gramas: item.gramas,
        pontosPorQuilo: itensDoDescarte[indice]!.pontosPorQuiloAplicado,
      })),
    );

    const novo = {
      usuarioId,
      pontoColetaId: pontoId,
      dataHora: new Date(),
      pontosGerados,
      situacao: 'REALIZADO' as const,
      ...(observacoes ? { observacoes } : {}),
      ...(fotoComprovanteUrl ? { fotoComprovanteUrl } : {}),
      itens: itensDoDescarte,
    };

    Descarte.validar(novo);

    const criado = await tx.criar('descartes', novo);

    const credito = await tx.atualizarCondicional(
      'usuarios',
      { _id: usuarioId },
      { $inc: { saldoPontos: pontosGerados } },
    );

    if (credito.modificados !== 1) throw erro('NAO_ENCONTRADO', 'Usuário não encontrado.');

    const indices = new Map(ponto.materiaisAceitos.map((m, i) => [idDe(m.tipoMaterialId), i]));
    const filtroPonto: Record<string, unknown> = { _id: pontoId };
    const incrementos: Record<string, number> = {};

    for (const item of itens) {
      const indice = indices.get(idDe(item.materialId))!;

      filtroPonto[`materiaisAceitos.${indice}.tipoMaterialId`] = mesmoId(item.materialId);
      incrementos[`materiaisAceitos.${indice}.acumuladoKg`] = gramasParaKg(item.gramas);
    }

    const acumulo = await tx.atualizarCondicional('pontosColeta', filtroPonto, {
      $inc: incrementos,
    });

    if (acumulo.modificados !== 1) {
      throw new Error('Não foi possível atualizar o acumulado do ponto de coleta.');
    }

    const usuarioAtualizado = await tx.obter('usuarios', usuarioId.toString());
    const saldoPontos = usuarioAtualizado?.saldoPontos;

    if (typeof saldoPontos !== 'number') throw new Error('Saldo do usuário ilegível após crédito.');

    const nomesMateriais = new Map(listaMateriais.map((m) => [idDe(m._id), m.nome]));

    return {
      descarte: descarteDto(normalizarDescarte({ ...novo, ...criado }), ponto.nome, nomesMateriais),
      pontosGerados,
      saldoPontos,
    };
  });
}

export async function listarMeusDescartes(usuarioId: string, paginacao: Paginacao) {
  const filtro = { usuarioId: paraObjectId(usuarioId, 'usuarioId') };
  const [documentos, total] = await Promise.all([
    restheart.listarFiltrado('descartes', {
      filtro,
      ordenar: { dataHora: -1, _id: -1 },
      limite: paginacao.limite,
      pagina: paginacao.pagina,
    }),
    restheart.contar('descartes', filtro),
  ]);
  const descartes = documentos.map(normalizarDescarte);

  const idsPontos = [...new Set(descartes.map((d) => idDe(d.pontoColetaId)))];
  const idsMateriais = [
    ...new Set(descartes.flatMap((d) => d.itens.map((item) => idDe(item.tipoMaterialId)))),
  ];
  const paraOids = (ids: string[]) => ids.map((id) => new ObjectId(id));
  const [pontos, materiais] = await Promise.all([
    idsPontos.length
      ? restheart.listarFiltrado('pontosColeta', { filtro: { _id: { $in: paraOids(idsPontos) } } })
      : Promise.resolve([]),
    idsMateriais.length
      ? restheart.listarFiltrado('tiposMateriais', {
          filtro: { _id: { $in: paraOids(idsMateriais) } },
        })
      : Promise.resolve([]),
  ]);
  const nomesPontos = new Map(pontos.map((p) => [idDe(p._id as string), String(p.nome)]));
  const nomesMateriais = new Map(materiais.map((m) => [idDe(m._id as string), String(m.nome)]));

  return paginar(
    descartes.map((d) =>
      descarteDto(d, nomesPontos.get(idDe(d.pontoColetaId)) ?? '', nomesMateriais),
    ),
    total,
    paginacao,
  );
}

// src/services/recolhimentos.ts
import { conectar } from '@/lib/db';
import { idDe, recolhimentoDto } from '@/lib/dto';
import { ehErroApp, erro } from '@/lib/erros';
import { formatarKg } from '@/lib/formatadores';
import { calcularSkip, paginar, type PaginaDeResultados } from '@/lib/paginacao';
import { GRAMAS_POR_KG, gramasParaKg, paraGramas, somarGramas } from '@/lib/pesos';
import { emTransacao } from '@/lib/restheart';
import {
  Descarte,
  Organizacao,
  ObjectId,
  PontoColeta,
  Recolhimento,
  TipoMaterial,
  type IMaterialAceito,
  type IOrganizacao,
  type IPontoColeta,
  type IRecolhimento,
  type ITipoMaterial,
} from '@/models';
import type {
  CriarRecolhimentoEntrada,
  ItemRecolhimentoEntrada,
  ListarRecolhimentosEntrada,
} from '@/schemas/recolhimentos';
import type {
  OpcoesRecolhimento,
  Recolhimento as RecolhimentoDto,
  ResumoMovimentacao,
  TotaisMovimentacao,
} from '@/types/api';
import { listarOcupacao } from './ocupacao';

export interface ItemCalculado {
  indice: number;
  tipoMaterialId: ObjectId;
  chave: string;
  gramas: number;
}

const kgEmGramas = (kg: number): number => Math.round(kg * GRAMAS_POR_KG);

export function calcularItens(itens: readonly ItemRecolhimentoEntrada[]): ItemCalculado[] {
  if (itens.length === 0) {
    throw erro('VALIDACAO', 'Informe ao menos um material.', {
      itens: 'Informe ao menos um material.',
    });
  }

  const vistos = new Set<string>();

  return itens.map((item, indice) => {
    const chave = item.tipoMaterialId.toLowerCase();

    if (vistos.has(chave)) {
      throw erro('VALIDACAO', 'Há materiais repetidos no recolhimento.', {
        [`itens.${indice}.tipoMaterialId`]: 'Material repetido. Some os pesos em um único item.',
      });
    }
    vistos.add(chave);

    try {
      return {
        indice,
        tipoMaterialId: new ObjectId(item.tipoMaterialId),
        chave,
        gramas: paraGramas(item.pesoKg),
      };
    } catch (e) {
      if (ehErroApp(e)) throw erro(e.codigo, e.message, { [`itens.${indice}.pesoKg`]: e.message });
      throw e;
    }
  });
}

export function conferirPesoTotal(totalGramas: number, pesoTotalKg: number | undefined): void {
  if (pesoTotalKg === undefined) return;
  if (Math.abs(pesoTotalKg * GRAMAS_POR_KG - totalGramas) <= 1e-6) return;

  const mensagem = `O peso total informado (${formatarKg(pesoTotalKg)}) não bate com a soma dos itens (${formatarKg(gramasParaKg(totalGramas))}).`;

  throw erro('PESO_TOTAL_DIVERGENTE', mensagem, { pesoTotalKg: mensagem });
}

function textoOuIndefinido(valor: string | undefined): string | undefined {
  const limpo = valor?.trim();

  return limpo ? limpo : undefined;
}

const comoData = (valor: Date | string | number): Date => new Date(valor);

async function nomesPorId<T extends { _id: unknown }>(
  modelo: { listar(): Promise<T[]> },
  nome: (documento: T) => string,
): Promise<Map<string, string>> {
  return new Map((await modelo.listar()).map((d) => [String(d._id), nome(d)]));
}

function idObjeto(valor: string, campo: string): ObjectId {
  try {
    return new ObjectId(valor);
  } catch {
    throw erro('VALIDACAO', 'Identificador inválido.', { [campo]: 'Identificador inválido.' });
  }
}

export async function registrarRecolhimento(
  entrada: CriarRecolhimentoEntrada,
  opcoes: { agora?: Date } = {},
): Promise<RecolhimentoDto> {
  const itens = calcularItens(entrada.itens);
  const totalGramas = somarGramas(itens);

  conferirPesoTotal(totalGramas, entrada.pesoTotalKg);

  await conectar();

  const pontoId = idObjeto(entrada.pontoColetaId, 'pontoColetaId');
  const organizacaoId = idObjeto(entrada.organizacaoId, 'organizacaoId');

  return emTransacao(async (tx) => {
    const [pontoDoc, organizacaoDoc, materiaisDocs] = await Promise.all([
      tx.obter('pontosColeta', pontoId.toString()),
      tx.obter('organizacoes', organizacaoId.toString()),
      tx.listar('tiposMateriais', {
        filtro: { _id: { $in: itens.map((item) => item.tipoMaterialId) } },
      }),
    ]);

    if (!pontoDoc) {
      throw erro('NAO_ENCONTRADO', 'Ponto de coleta não encontrado.', {
        pontoColetaId: 'Ponto de coleta não encontrado.',
      });
    }
    if (!organizacaoDoc) {
      throw erro('NAO_ENCONTRADO', 'Organização não encontrada.', {
        organizacaoId: 'Organização não encontrada.',
      });
    }

    const ponto = pontoDoc as unknown as IPontoColeta;
    const organizacao = organizacaoDoc as unknown as IOrganizacao;
    const nomes = new Map(
      (materiaisDocs as unknown as ITipoMaterial[]).map((m) => [idDe(m._id), m.nome]),
    );
    const processados = new Set((organizacao.materiaisProcessadosIds ?? []).map(idDe));
    const aceitos = new Map<string, { aceito: IMaterialAceito; posicao: number }>(
      ponto.materiaisAceitos.map((aceito, posicao) => [
        idDe(aceito.tipoMaterialId),
        { aceito, posicao },
      ]),
    );

    for (const item of itens) {
      const campo = `itens.${item.indice}`;
      const nome = nomes.get(item.chave);

      if (!nome) {
        throw erro('VALIDACAO', 'Um dos materiais informados não existe.', {
          [`${campo}.tipoMaterialId`]: 'Material não encontrado.',
        });
      }
      if (!processados.has(item.chave)) {
        throw erro('ORG_NAO_PROCESSA', `${organizacao.razaoSocial} não processa ${nome}.`, {
          [`${campo}.tipoMaterialId`]: 'A organização não processa este material.',
        });
      }

      const aceito = aceitos.get(item.chave)?.aceito;

      if (!aceito) {
        throw erro('MATERIAL_NAO_ACEITO', `O ponto ${ponto.nome} não cataloga ${nome}.`, {
          [`${campo}.tipoMaterialId`]: 'O ponto não cataloga este material.',
        });
      }

      const disponivel = gramasParaKg(kgEmGramas(aceito.acumuladoKg));

      if (item.gramas > kgEmGramas(aceito.acumuladoKg)) {
        throw erro(
          'EXCEDE_ACUMULADO',
          `O peso de ${nome} (${formatarKg(gramasParaKg(item.gramas))}) é maior que o acumulado no ponto (${formatarKg(disponivel)}).`,
          { [`${campo}.pesoKg`]: `Máximo disponível: ${formatarKg(disponivel)}.` },
        );
      }
    }

    const novo = {
      pontoColetaId: pontoId,
      organizacaoId,
      dataHora: opcoes.agora ?? new Date(),
      pesoTotalKg: gramasParaKg(totalGramas),
      situacao: 'REALIZADO' as const,
      ...(textoOuIndefinido(entrada.placaVeiculo)
        ? { placaVeiculo: textoOuIndefinido(entrada.placaVeiculo)!.toUpperCase() }
        : {}),
      ...(textoOuIndefinido(entrada.nomeResponsavel)
        ? { nomeResponsavel: textoOuIndefinido(entrada.nomeResponsavel)! }
        : {}),
      itens: itens.map((item) => ({
        tipoMaterialId: item.tipoMaterialId,
        pesoKg: gramasParaKg(item.gramas),
      })),
    };

    Recolhimento.validar(novo as never);

    const criado = await tx.criar('recolhimentos', novo);
    const filtro: Record<string, unknown> = { _id: pontoId };
    const definir: Record<string, number> = {};

    for (const item of itens) {
      const { aceito, posicao } = aceitos.get(item.chave)!;
      const restante = kgEmGramas(aceito.acumuladoKg) - item.gramas;

      filtro[`materiaisAceitos.${posicao}.tipoMaterialId`] = {
        $in: [item.tipoMaterialId, item.tipoMaterialId.toString()],
      };
      filtro[`materiaisAceitos.${posicao}.acumuladoKg`] = { $gte: gramasParaKg(item.gramas) };
      definir[`materiaisAceitos.${posicao}.acumuladoKg`] = gramasParaKg(restante);
    }

    const baixa = await tx.atualizarCondicional('pontosColeta', filtro, { $set: definir });

    if (baixa.modificados !== 1) {
      throw erro(
        'EXCEDE_ACUMULADO',
        'O acumulado do ponto mudou. Confira os pesos e tente de novo.',
      );
    }

    return recolhimentoDto({ ...novo, ...criado } as unknown as IRecolhimento, {
      pontoNome: ponto.nome,
      organizacaoNome: organizacao.razaoSocial,
      materiais: nomes,
    });
  });
}

export async function listarRecolhimentos(
  filtro: ListarRecolhimentosEntrada,
): Promise<PaginaDeResultados<RecolhimentoDto>> {
  await conectar();

  const pontoId = filtro.pontoColetaId?.toLowerCase();
  const organizacaoId = filtro.organizacaoId?.toLowerCase();
  const de = filtro.de?.getTime();
  const ate = filtro.ate?.getTime();

  const filtrados = (await Recolhimento.listar())
    .map((r) => ({ ...r, dataHora: comoData(r.dataHora) }))
    .filter(
      (r) =>
        (!pontoId || idDe(r.pontoColetaId) === pontoId) &&
        (!organizacaoId || idDe(r.organizacaoId) === organizacaoId) &&
        (de === undefined || r.dataHora.getTime() >= de) &&
        (ate === undefined || r.dataHora.getTime() <= ate),
    )
    .sort(
      (a, b) =>
        b.dataHora.getTime() - a.dataHora.getTime() || idDe(b._id).localeCompare(idDe(a._id)),
    );

  const inicio = calcularSkip(filtro);
  const documentos: IRecolhimento[] = filtrados.slice(inicio, inicio + filtro.limite);

  const [nomesPontos, nomesOrganizacoes, nomesMateriais] = await Promise.all([
    nomesPorId(PontoColeta, (p) => p.nome),
    nomesPorId(Organizacao, (o) => o.razaoSocial),
    nomesPorId(TipoMaterial, (m) => m.nome),
  ]);

  const itens = documentos.map((r) =>
    recolhimentoDto(r, {
      pontoNome: nomesPontos.get(idDe(r.pontoColetaId)) ?? '',
      organizacaoNome: nomesOrganizacoes.get(idDe(r.organizacaoId)) ?? '',
      materiais: nomesMateriais,
    }),
  );

  return paginar(itens, filtrados.length, filtro);
}

function totais(pesosPorDocumento: number[][]): TotaisMovimentacao {
  const gramas = pesosPorDocumento.reduce(
    (total, pesos) => total + pesos.reduce((soma, kg) => soma + kgEmGramas(kg), 0),
    0,
  );

  return { quantidade: pesosPorDocumento.length, totalKg: gramasParaKg(gramas) };
}

export async function resumoMovimentacao(): Promise<ResumoMovimentacao> {
  await conectar();

  const [descartes, recolhimentos] = await Promise.all([Descarte.listar(), Recolhimento.listar()]);

  return {
    descartes: totais(descartes.map((d) => d.itens.map((item) => item.pesoKg))),
    recolhimentos: totais(recolhimentos.map((r) => [r.pesoTotalKg])),
  };
}

export async function opcoesRecolhimento(): Promise<OpcoesRecolhimento> {
  const pontos = await listarOcupacao();
  const organizacoes = (await Organizacao.listar()).sort((a, b) =>
    a.razaoSocial.localeCompare(b.razaoSocial, 'pt-BR'),
  );

  return {
    pontos,
    organizacoes: organizacoes.map((o) => ({
      id: idDe(o._id),
      razaoSocial: o.razaoSocial,
      materiaisProcessadosIds: o.materiaisProcessadosIds.map(idDe),
    })),
  };
}

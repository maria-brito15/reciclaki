// src/services/ocupacao.ts
import { conectar } from '@/lib/db';
import { idDe } from '@/lib/dto';
import { arredondarPercentual, calcularPercentual, emAlerta } from '@/lib/ocupacao';
import { GRAMAS_POR_KG } from '@/lib/pesos';
import { PontoColeta, TipoMaterial, type IPontoColeta } from '@/models';
import type { OcupacaoQuery } from '@/schemas/recolhimentos';
import type { OcupacaoMaterial, OcupacaoPonto } from '@/types/api';

function arredondarKg(kg: number): number {
  return Math.round(kg * GRAMAS_POR_KG) / GRAMAS_POR_KG;
}

export function ocupacaoDoPonto(
  ponto: IPontoColeta,
  nomesMateriais: ReadonlyMap<string, string>,
): OcupacaoPonto {
  const materiais: OcupacaoMaterial[] = ponto.materiaisAceitos.map((aceito) => {
    const percentual = calcularPercentual(aceito.acumuladoKg, aceito.capacidadeMaximaKg);

    return {
      tipoMaterialId: idDe(aceito.tipoMaterialId),
      nome: nomesMateriais.get(idDe(aceito.tipoMaterialId)) ?? '',
      acumuladoKg: arredondarKg(aceito.acumuladoKg),
      capacidadeMaximaKg: aceito.capacidadeMaximaKg,
      percentual: arredondarPercentual(percentual),
      alerta: emAlerta(percentual),
    };
  });

  const acumuladoKg = arredondarKg(
    ponto.materiaisAceitos.reduce((total, aceito) => total + aceito.acumuladoKg, 0),
  );
  const percentual = calcularPercentual(acumuladoKg, ponto.capacidadeMaximaKg);

  return {
    pontoId: idDe(ponto._id),
    nome: ponto.nome,
    situacao: ponto.situacao,
    acumuladoKg,
    capacidadeMaximaKg: ponto.capacidadeMaximaKg,
    percentual: arredondarPercentual(percentual),
    alerta: emAlerta(percentual) || materiais.some((material) => material.alerta),
    materiais,
  };
}

export async function listarOcupacao(filtro: OcupacaoQuery = {}): Promise<OcupacaoPonto[]> {
  await conectar();

  const pontos: IPontoColeta[] = filtro.pontoColetaId
    ? [await PontoColeta.obterPorId(filtro.pontoColetaId)].filter(
        (ponto): ponto is IPontoColeta => ponto !== undefined,
      )
    : (await PontoColeta.listar()).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const materiais = await TipoMaterial.listar();
  const nomes = new Map(materiais.map((m) => [idDe(m._id), m.nome]));
  const ocupacao = pontos.map((ponto) => ocupacaoDoPonto(ponto, nomes));

  return filtro.somenteAlerta ? ocupacao.filter((ponto) => ponto.alerta) : ocupacao;
}

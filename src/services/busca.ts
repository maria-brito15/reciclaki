// src/services/busca.ts
import { compararRelevancia, relevancia, termosDeBusca } from '@/lib/busca';
import { idDe, materialDto, pontoDto } from '@/lib/dto';
import { distanciaEmMetros, type Coordenadas } from '@/lib/geo';
import { restheart } from '@/lib/restheart';
import { ObjectId, type IPontoColeta, type ITipoMaterial } from '@/models';
import type { BuscaPorMaterialEntrada } from '@/schemas/busca';
import { normalizarPonto } from './pontos';

export type PontoDto = ReturnType<typeof pontoDto>;

export type MaterialComPontosDto = ReturnType<typeof materialDto> & { pontos: PontoDto[] };

const FORMATO_ID = /^[a-f\d]{24}$/i;

const compararNome = (a: { nome: string }, b: { nome: string }) =>
  a.nome.localeCompare(b.nome, 'pt-BR');

function materiaisDaBusca(
  material: string,
  catalogo: ReadonlyMap<string, ITipoMaterial>,
): ITipoMaterial[] {
  if (FORMATO_ID.test(material)) {
    const escolhido = catalogo.get(material.toLowerCase());

    if (escolhido) return [escolhido];
  }

  const termos = termosDeBusca(material);

  return [...catalogo.values()]
    .flatMap((m) => {
      const nota = relevancia(termos, m);

      return nota ? [{ m, nota }] : [];
    })
    .sort((a, b) => compararRelevancia(a.nota, b.nota) || compararNome(a.m, b.m))
    .map(({ m }) => m);
}

function aceita(ponto: IPontoColeta, material: ITipoMaterial): boolean {
  if (material.perigoso && !ponto.aceitaPerigosos) return false;

  return ponto.materiaisAceitos.some(
    (aceito) => idDe(aceito.tipoMaterialId) === idDe(material._id),
  );
}

export async function buscaPorMaterial(
  entrada: BuscaPorMaterialEntrada,
): Promise<MaterialComPontosDto[]> {
  const documentosMateriais = await restheart.listarFiltrado('tiposMateriais');
  const catalogo = new Map(
    documentosMateriais.map((d) => [idDe(d._id as string), d as unknown as ITipoMaterial]),
  );
  const materiais = materiaisDaBusca(entrada.material, catalogo);

  if (materiais.length === 0) return [];

  const documentosPontos = await restheart.listarFiltrado('pontosColeta', {
    filtro: {
      situacao: 'ATIVO',
      'materiaisAceitos.tipoMaterialId': {
        $in: materiais.map((m) => new ObjectId(idDe(m._id))),
      },
    },
  });
  const pontos = documentosPontos.map(normalizarPonto);
  const origem: Coordenadas | null =
    entrada.lat !== undefined && entrada.lng !== undefined ? [entrada.lng, entrada.lat] : null;

  function paraDto(ponto: IPontoColeta): PontoDto {
    const distanciaMetros = origem
      ? distanciaEmMetros(ponto.localizacao.coordinates as Coordenadas, origem)
      : undefined;

    return pontoDto(ponto, catalogo, { distanciaMetros });
  }

  function compararPontos(a: PontoDto, b: PontoDto): number {
    if (a.distanciaMetros !== undefined && b.distanciaMetros !== undefined) {
      return a.distanciaMetros - b.distanciaMetros || compararNome(a, b);
    }

    return compararNome(a, b);
  }

  return materiais.map((material) => ({
    ...materialDto(material),
    pontos: pontos
      .filter((ponto) => aceita(ponto, material))
      .map(paraDto)
      .sort(compararPontos),
  }));
}

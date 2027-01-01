// src/services/pontos.ts
import { materialDto, pontoDto, idDe } from '@/lib/dto';
import { erro } from '@/lib/erros';
import { distanciaEmMetros, limitarRaio, paraGeoPoint, type Coordenadas } from '@/lib/geo';
import { emTransacao, restheart, type Documento } from '@/lib/restheart';
import { ObjectId, PontoColeta, type IPontoColeta, type ITipoMaterial } from '@/models';
import type { CriarPontoEntrada, EditarPontoEntrada, ListarPontosFiltro } from '@/schemas/pontos';
import type { Material, Ponto } from '@/types/api';

const COLECAO = 'pontosColeta';
const MENSAGEM_NAO_ENCONTRADO = 'Ponto de coleta não encontrado.';
const FORMATO_ID = /^[a-f\d]{24}$/i;

export interface OpcoesLeituraPontos {
  gestor?: boolean;
}

function paraData(valor: unknown): Date {
  return valor instanceof Date ? valor : new Date(String(valor));
}

export function normalizarPonto(d: Documento): IPontoColeta {
  return {
    ...(d as unknown as IPontoColeta),
    horarioFuncionamento: (d.horarioFuncionamento as IPontoColeta['horarioFuncionamento']) ?? [],
    materiaisAceitos: (d.materiaisAceitos as IPontoColeta['materiaisAceitos']) ?? [],
    dataInstalacao: paraData(d.dataInstalacao),
  };
}

function paraObjectId(valor: string, campo: string): ObjectId {
  try {
    return new ObjectId(valor);
  } catch {
    throw erro('VALIDACAO', 'Identificador inválido.', { [campo]: 'Identificador inválido.' });
  }
}

async function carregarMateriais(): Promise<Map<string, ITipoMaterial>> {
  const documentos = await restheart.listarFiltrado('tiposMateriais');

  return new Map(
    documentos.map((documento) => [
      idDe(documento._id as string),
      documento as unknown as ITipoMaterial,
    ]),
  );
}

export async function listarMateriais(): Promise<Material[]> {
  const materiais = [...(await carregarMateriais()).values()];

  return materiais
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
    .map((material) => materialDto(material));
}

export async function listarPontos(
  filtro: ListarPontosFiltro = {},
  { gestor = false }: OpcoesLeituraPontos = {},
): Promise<Ponto[]> {
  const situacao = gestor ? (filtro.situacao ?? 'ATIVO') : 'ATIVO';
  const centro: Coordenadas | null =
    filtro.lat !== undefined && filtro.lng !== undefined ? [filtro.lng, filtro.lat] : null;
  const consulta: Record<string, unknown> = situacao === 'TODOS' ? {} : { situacao };

  if (centro) {
    consulta.localizacao = {
      $near: { $geometry: paraGeoPoint(centro), $maxDistance: limitarRaio(filtro.raio) },
    };
  }

  const [documentos, materiais] = await Promise.all([
    restheart.listarFiltrado(COLECAO, { filtro: consulta }),
    carregarMateriais(),
  ]);

  const pontos = documentos.map((documento) => {
    const ponto = normalizarPonto(documento);
    const distanciaMetros = centro
      ? distanciaEmMetros(ponto.localizacao.coordinates as Coordenadas, centro)
      : undefined;

    return { ponto, distanciaMetros };
  });

  pontos.sort((a, b) => {
    if (a.distanciaMetros !== undefined && b.distanciaMetros !== undefined) {
      const porDistancia = a.distanciaMetros - b.distanciaMetros;

      if (porDistancia !== 0) return porDistancia;
    }

    return a.ponto.nome.localeCompare(b.ponto.nome, 'pt-BR');
  });

  return pontos.map(
    ({ ponto, distanciaMetros }) =>
      pontoDto(ponto, materiais, { gestor, distanciaMetros }) as Ponto,
  );
}

export async function obterPonto(
  id: string,
  { gestor = false }: OpcoesLeituraPontos = {},
): Promise<Ponto> {
  if (!FORMATO_ID.test(id)) throw erro('NAO_ENCONTRADO', MENSAGEM_NAO_ENCONTRADO);

  const [documento, materiais] = await Promise.all([
    restheart.obter(COLECAO, id),
    carregarMateriais(),
  ]);

  if (!documento || (!gestor && documento.situacao !== 'ATIVO')) {
    throw erro('NAO_ENCONTRADO', MENSAGEM_NAO_ENCONTRADO);
  }

  return pontoDto(normalizarPonto(documento), materiais, { gestor }) as Ponto;
}

type EntradaDeMateriais = NonNullable<CriarPontoEntrada['materiaisAceitos']>;

function conferirMateriais(
  entrada: EntradaDeMateriais,
  catalogo: Map<string, ITipoMaterial>,
): ITipoMaterial[] {
  return entrada.map((item, indice) => {
    const campo = `materiaisAceitos.${indice}.tipoMaterialId`;
    const id = paraObjectId(item.tipoMaterialId, campo).toString();
    const material = catalogo.get(id);

    if (!material) {
      throw erro('VALIDACAO', 'Material não encontrado.', { [campo]: 'Material não encontrado.' });
    }

    return material;
  });
}

function enderecoLimpo(endereco: CriarPontoEntrada['endereco']) {
  const { complemento, ...resto } = endereco;

  return complemento ? { ...resto, complemento } : resto;
}

export async function criarPonto(entrada: CriarPontoEntrada): Promise<Ponto> {
  const catalogo = await carregarMateriais();
  const materiais = conferirMateriais(entrada.materiaisAceitos, catalogo);

  const documento = {
    nome: entrada.nome,
    endereco: enderecoLimpo(entrada.endereco),
    ...(entrada.telefone ? { telefone: entrada.telefone } : {}),
    localizacao: paraGeoPoint(entrada.localizacao),
    horarioFuncionamento: entrada.horarioFuncionamento ?? [],
    capacidadeMaximaKg: entrada.capacidadeMaximaKg,
    situacao: entrada.situacao ?? 'ATIVO',

    aceitaPerigosos: materiais.some((material) => material.perigoso),
    dataInstalacao: new Date(),
    materiaisAceitos: entrada.materiaisAceitos.map((item) => ({
      tipoMaterialId: new ObjectId(item.tipoMaterialId),
      capacidadeMaximaKg: item.capacidadeMaximaKg,
      acumuladoKg: 0,
    })),
  };

  const criado = await PontoColeta.create(documento as never);

  return pontoDto(normalizarPonto(criado as unknown as Documento), catalogo, {
    gestor: true,
  }) as Ponto;
}

export async function editarPonto(id: string, entrada: EditarPontoEntrada): Promise<Ponto> {
  if (!FORMATO_ID.test(id)) throw erro('NAO_ENCONTRADO', MENSAGEM_NAO_ENCONTRADO);

  const pontoId = new ObjectId(id);
  const catalogo = await carregarMateriais();
  const novosMateriais = entrada.materiaisAceitos
    ? conferirMateriais(entrada.materiaisAceitos, catalogo)
    : null;

  const atualizado = await emTransacao(async (tx) => {
    const atual = await tx.obter(COLECAO, id);

    if (!atual) throw erro('NAO_ENCONTRADO', MENSAGEM_NAO_ENCONTRADO);

    const definir: Record<string, unknown> = {};
    const remover: Record<string, ''> = {};

    if (entrada.nome !== undefined) definir.nome = entrada.nome;
    if (entrada.endereco !== undefined) definir.endereco = enderecoLimpo(entrada.endereco);
    if (entrada.telefone !== undefined) {
      if (entrada.telefone) definir.telefone = entrada.telefone;
      else remover.telefone = '';
    }
    if (entrada.localizacao !== undefined) definir.localizacao = paraGeoPoint(entrada.localizacao);
    if (entrada.horarioFuncionamento !== undefined) {
      definir.horarioFuncionamento = entrada.horarioFuncionamento;
    }
    if (entrada.capacidadeMaximaKg !== undefined) {
      definir.capacidadeMaximaKg = entrada.capacidadeMaximaKg;
    }
    if (entrada.situacao !== undefined) definir.situacao = entrada.situacao;

    if (entrada.materiaisAceitos !== undefined && novosMateriais) {
      const acumulados = new Map(
        ((atual.materiaisAceitos as IPontoColeta['materiaisAceitos'] | undefined) ?? []).map(
          (m) => [idDe(m.tipoMaterialId).toLowerCase(), m.acumuladoKg],
        ),
      );
      const mantidos = new Set(entrada.materiaisAceitos.map((m) => m.tipoMaterialId.toLowerCase()));

      for (const [materialId, acumuladoKg] of acumulados) {
        if (acumuladoKg > 0 && !mantidos.has(materialId)) {
          const nome = catalogo.get(materialId)?.nome ?? 'material';
          const mensagem = `Não é possível remover ${nome}: o ponto ainda tem peso acumulado desse material.`;

          throw erro('VALIDACAO', mensagem, { materiaisAceitos: mensagem });
        }
      }

      definir.materiaisAceitos = entrada.materiaisAceitos.map((item) => ({
        tipoMaterialId: new ObjectId(item.tipoMaterialId),
        capacidadeMaximaKg: item.capacidadeMaximaKg,

        acumuladoKg: acumulados.get(item.tipoMaterialId.toLowerCase()) ?? 0,
      }));
      definir.aceitaPerigosos = novosMateriais.some((material) => material.perigoso);
    }

    const atualizacao: Record<string, unknown> = {
      ...(Object.keys(definir).length > 0 ? { $set: definir } : {}),
      ...(Object.keys(remover).length > 0 ? { $unset: remover } : {}),
    };

    if (Object.keys(atualizacao).length > 0) {
      await tx.atualizarCondicional(COLECAO, { _id: pontoId }, atualizacao);
    }

    const depois = await tx.obter(COLECAO, id);

    if (!depois) throw erro('NAO_ENCONTRADO', MENSAGEM_NAO_ENCONTRADO);

    return depois;
  });

  return pontoDto(normalizarPonto(atualizado), catalogo, { gestor: true }) as Ponto;
}

// src/models/repository.ts
import { ObjectId } from './comum';
import { restheart, type Documento } from '@/lib/restheart';

export type Validador<T> = (documento: Partial<T>) => void;

const PADROES: Record<string, () => Record<string, unknown>> = {
  apoiosSugestoes: () => ({ criadoEm: new Date() }),
  organizacoes: () => ({ materiaisProcessadosIds: [] }),
  tiposMateriais: () => ({ palavrasChave: [] }),
  denuncias: () => ({ situacao: 'RECEBIDA', historico: [] }),
  descartes: () => ({ dataHora: new Date(), situacao: 'REALIZADO' }),
  pontosColeta: () => ({
    horarioFuncionamento: [],
    situacao: 'ATIVO',
    aceitaPerigosos: false,
    materiaisAceitos: [],
  }),
  recolhimentos: () => ({ dataHora: new Date(), situacao: 'REALIZADO' }),
  resgates: () => ({ dataHora: new Date(), situacao: 'DISPONIVEL' }),
  sugestoesPontos: () => ({ situacao: 'EM_ANALISE', demandaPopular: false, criadoEm: new Date() }),
  usuarios: () => ({ saldoPontos: 0, criadoEm: new Date() }),
};

export class ModeloRestHeart<T extends { _id?: unknown }> {
  constructor(
    public readonly colecao: string,
    private readonly validarDocumento: Validador<T>,
  ) {}

  validar(documento: Partial<T>): void {
    this.validarDocumento(documento);
  }

  async create(documento: Partial<Omit<T, '_id'>> & { _id?: T['_id'] }): Promise<T> {
    const normalizado = { ...(PADROES[this.colecao]?.() ?? {}), ...documento };

    this.validar(normalizado as T);

    const criado = await restheart.criar(this.colecao, normalizado as unknown as Documento);

    return criado as T;
  }

  async listar(): Promise<T[]> {
    return (await restheart.listar(this.colecao)) as T[];
  }

  async obterPorId(id: string): Promise<T | undefined> {
    if (!/^[a-f\d]{24}$/i.test(id)) return undefined;

    const [documento] = await restheart.listarFiltrado(this.colecao, {
      filtro: { _id: new ObjectId(id) },
      limite: 1,
    });

    return documento as T | undefined;
  }

  async atualizar(id: string, definir: Record<string, unknown>): Promise<void> {
    await restheart.atualizarPorId(this.colecao, id, definir);
  }

  async excluir(id: string): Promise<void> {
    await restheart.excluir(this.colecao, id);
  }

  async deleteMany(): Promise<void> {
    await restheart.limparColecao(this.colecao);
  }
}

export function exigir(condicao: unknown, mensagem: string): asserts condicao {
  if (!condicao) throw new Error(mensagem);
}

export function texto(valor: unknown): valor is string {
  return typeof valor === 'string' && valor.trim().length > 0;
}

export function numero(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isFinite(valor);
}

export function validarBase<T extends Record<string, unknown>>(
  documento: Partial<T>,
  camposTexto: (keyof T)[],
  camposNumero: (keyof T)[] = [],
): void {
  for (const campo of camposTexto)
    exigir(texto(documento[campo]), `${String(campo)} é obrigatório.`);

  for (const campo of camposNumero)
    exigir(numero(documento[campo]), `${String(campo)} deve ser numérico.`);
}

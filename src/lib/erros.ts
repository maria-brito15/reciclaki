// src/lib/erros.ts
export const STATUS_POR_CODIGO = {
  VALIDACAO: 400,
  CPF_INVALIDO: 400,
  MENOR_DE_IDADE: 400,
  ARQUIVO_INVALIDO: 400,

  NAO_AUTENTICADO: 401,
  CREDENCIAIS_INVALIDAS: 401,

  SEM_PERMISSAO: 403,
  PERFIL_NAO_PERMITIDO: 403,

  NAO_ENCONTRADO: 404,

  CPF_DUPLICADO: 409,
  EMAIL_DUPLICADO: 409,
  CNPJ_DUPLICADO: 409,
  JA_APOIOU: 409,
  TRANSICAO_INVALIDA: 409,
  RESGATE_DUPLICADO: 409,
  RESGATE_JA_UTILIZADO: 409,

  PONTO_INATIVO: 422,
  MATERIAL_NAO_ACEITO: 422,
  PERIGOSO_NAO_ACEITO: 422,
  PESO_INVALIDO: 422,
  FOTO_OBRIGATORIA: 422,
  SALDO_INSUFICIENTE: 422,
  RECOMPENSA_VENCIDA: 422,
  AUTOR_NAO_APOIA: 422,
  SUGESTAO_NAO_ABERTA: 422,
  ORG_NAO_PROCESSA: 422,
  EXCEDE_ACUMULADO: 422,
  PESO_TOTAL_DIVERGENTE: 422,

  MUITAS_TENTATIVAS: 429,

  ERRO_INTERNO: 500,
} as const;

export type CodigoErro = keyof typeof STATUS_POR_CODIGO;

const MENSAGEM_PADRAO: Record<CodigoErro, string> = {
  VALIDACAO: 'Os dados enviados são inválidos.',
  CPF_INVALIDO: 'CPF inválido.',
  MENOR_DE_IDADE: 'É preciso ter 18 anos ou mais.',
  ARQUIVO_INVALIDO: 'Arquivo inválido. Envie uma imagem jpeg, png ou webp de até 4 MB.',
  NAO_AUTENTICADO: 'Faça login para continuar.',
  CREDENCIAIS_INVALIDAS: 'E-mail ou senha incorretos.',
  SEM_PERMISSAO: 'Você não tem permissão para esta ação.',
  PERFIL_NAO_PERMITIDO: 'Seu perfil não pode realizar esta ação.',
  NAO_ENCONTRADO: 'Registro não encontrado.',
  CPF_DUPLICADO: 'Já existe um cadastro com este CPF.',
  EMAIL_DUPLICADO: 'Já existe um cadastro com este e-mail.',
  CNPJ_DUPLICADO: 'Já existe um cadastro com este CNPJ.',
  JA_APOIOU: 'Você já apoiou esta sugestão.',
  TRANSICAO_INVALIDA: 'Esta mudança de situação não é permitida.',
  RESGATE_DUPLICADO: 'Você acabou de resgatar esta recompensa. Aguarde alguns segundos.',
  RESGATE_JA_UTILIZADO: 'Este resgate já foi utilizado.',
  PONTO_INATIVO: 'Este ponto de coleta está inativo.',
  MATERIAL_NAO_ACEITO: 'Este ponto não aceita um dos materiais informados.',
  PERIGOSO_NAO_ACEITO: 'Este ponto não aceita materiais perigosos.',
  PESO_INVALIDO: 'Peso inválido.',
  FOTO_OBRIGATORIA: 'A foto é obrigatória.',
  SALDO_INSUFICIENTE: 'Saldo de pontos insuficiente.',
  RECOMPENSA_VENCIDA: 'Esta recompensa está vencida.',
  AUTOR_NAO_APOIA: 'Você não pode apoiar a própria sugestão.',
  SUGESTAO_NAO_ABERTA: 'Esta sugestão não está mais em análise.',
  ORG_NAO_PROCESSA: 'A organização não processa um dos materiais informados.',
  EXCEDE_ACUMULADO: 'O peso informado é maior que o acumulado no ponto.',
  PESO_TOTAL_DIVERGENTE: 'O peso total não bate com a soma dos itens.',
  MUITAS_TENTATIVAS: 'Muitas tentativas de login. Aguarde 15 minutos e tente de novo.',
  ERRO_INTERNO: 'Erro inesperado. Tente novamente em instantes.',
};

export class ErroApp extends Error {
  readonly codigo: CodigoErro;
  readonly campos: Record<string, string>;

  constructor(codigo: CodigoErro, mensagem: string, campos: Record<string, string> = {}) {
    super(mensagem);
    this.name = 'ErroApp';
    this.codigo = codigo;
    this.campos = campos;
  }

  get status(): number {
    return STATUS_POR_CODIGO[this.codigo];
  }
}

export function erro(
  codigo: CodigoErro,
  mensagem: string = MENSAGEM_PADRAO[codigo],
  campos: Record<string, string> = {},
): ErroApp {
  return new ErroApp(codigo, mensagem, campos);
}

export function ehErroApp(valor: unknown): valor is ErroApp {
  return valor instanceof ErroApp;
}

export interface ErroChaveDuplicada {
  code: 11000;
  keyPattern?: Record<string, unknown>;
  keyValue?: Record<string, unknown>;
}

export function ehChaveDuplicada(valor: unknown): valor is ErroChaveDuplicada {
  return (
    typeof valor === 'object' && valor !== null && (valor as { code?: unknown }).code === 11000
  );
}

export function indiceDuplicado(valor: unknown): string | null {
  if (!ehChaveDuplicada(valor)) return null;

  const corpo = (valor as { responseBody?: unknown }).responseBody;
  const texto = typeof corpo === 'string' ? corpo : JSON.stringify(corpo ?? '');

  return /index\s+([\w.]+?)[\s,"]/i.exec(texto)?.[1] ?? null;
}

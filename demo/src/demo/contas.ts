export const SENHA = 'reciclaki123';

/** Contas de teste. Os e-mails são os do seed do app. */
export const CONTAS = {
  CIDADAO: { email: 'rosana.lima@exemplo.com', nome: 'Rosana', papel: 'Cidadã', inicio: '/mapa' },
  CATADOR: { email: 'fatima.souza@exemplo.com', nome: 'Fátima', papel: 'Catadora', inicio: '/catador/entrega' },
  GESTOR: { email: 'ana.lopes@slu.exemplo.gov.br', nome: 'Ana', papel: 'Gestora', inicio: '/gestor/denuncias' },
} as const;

export type PerfilDeTeste = keyof typeof CONTAS;

// src/lib/perfis.ts
export const PERFIS = ['CIDADAO', 'CATADOR', 'GESTOR'] as const;
export type Perfil = (typeof PERFIS)[number];

export const PARTICIPANTES = ['CIDADAO', 'CATADOR'] as const satisfies readonly Perfil[];
export const SOMENTE_CATADOR = ['CATADOR'] as const satisfies readonly Perfil[];
export const SOMENTE_GESTOR = ['GESTOR'] as const satisfies readonly Perfil[];

export const TODOS_LOGADOS: readonly Perfil[] = PERFIS;

export const PERFIS_DE_CADASTRO = ['CIDADAO', 'CATADOR'] as const satisfies readonly Perfil[];

export function ehPerfil(valor: unknown): valor is Perfil {
  return typeof valor === 'string' && (PERFIS as readonly string[]).includes(valor);
}

export function ehParticipante(perfil: Perfil): boolean {
  return (PARTICIPANTES as readonly Perfil[]).includes(perfil);
}

// src/lib/limite-tentativas.ts
import { erro } from './erros';

export const MAX_FALHAS = 10;
export const JANELA_MS = 15 * 60 * 1000;
const MAX_CHAVES = 10_000;

interface Registro {
  falhas: number;
  expiraEm: number;
}

/**
 * Conta falhas de login por e-mail e IP. Fica na memória do processo: na Vercel cada instância
 * tem o próprio contador, então isto atrasa a força bruta, mas não substitui um limite na borda.
 */
const registros = new Map<string, Registro>();

export function ipDaRequisicao(req: Request): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'desconhecido'
  );
}

export function exigirTentativaDisponivel(chave: string, agora = Date.now()): void {
  const registro = registros.get(chave);

  if (!registro) return;
  if (registro.expiraEm <= agora) {
    registros.delete(chave);

    return;
  }
  if (registro.falhas >= MAX_FALHAS) throw erro('MUITAS_TENTATIVAS');
}

export function registrarFalha(chave: string, agora = Date.now()): void {
  const atual = registros.get(chave);

  if (atual && atual.expiraEm > agora) {
    atual.falhas += 1;

    return;
  }

  if (registros.size >= MAX_CHAVES) {
    for (const [antiga, { expiraEm }] of registros) if (expiraEm <= agora) registros.delete(antiga);
    // Ainda cheio: descarta a mais antiga para a memória não crescer sem limite.
    if (registros.size >= MAX_CHAVES) registros.delete(registros.keys().next().value!);
  }

  registros.set(chave, { falhas: 1, expiraEm: agora + JANELA_MS });
}

export function limparFalhas(chave?: string): void {
  if (chave === undefined) registros.clear();
  else registros.delete(chave);
}

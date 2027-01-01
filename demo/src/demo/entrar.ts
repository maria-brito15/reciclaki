import { esquecerSessao } from './sessao';
import { CONTAS, SENHA } from './contas';
import type { Quem } from './funcoes';

const BASE = process.env.NEXT_PUBLIC_DEMO_BASE ?? '';

/**
 * Troca de perfil e abre a tela. Recarrega a página de propósito: assim nenhum dado
 * consultado pelo perfil anterior fica na tela do próximo.
 */
export async function entrarComo(quem: Quem, destino: string): Promise<void> {
  if (quem === 'VISITANTE') esquecerSessao();
  else {
    const resposta = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: CONTAS[quem].email, senha: SENHA }),
    });

    if (!resposta.ok) throw new Error(`Entrada recusada: ${resposta.status}`);
  }
  location.assign(`${BASE}${destino}`);
}

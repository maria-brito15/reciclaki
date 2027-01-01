'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/toast';
import { useMe } from '@/hooks/useMe';
import { CONTAS } from './contas';
import { entrarComo } from './entrar';
import type { Quem } from './funcoes';

/** Quem está na sessão e como passar para outra pessoa. */
export function useTroca() {
  const { usuario, isPending } = useMe();
  const router = useRouter();
  const toast = useToast();
  const [abrindo, setAbrindo] = useState<string | null>(null);
  const quem: Quem | null = isPending ? null : (usuario?.perfil ?? 'VISITANTE');

  // Voltar pelo histórico pode trazer a página congelada no meio da troca.
  useEffect(() => {
    const limpar = () => setAbrindo(null);

    window.addEventListener('pageshow', limpar);

    return () => window.removeEventListener('pageshow', limpar);
  }, []);

  async function abrir(alvo: Quem, destino: string, chave: string = alvo) {
    const mesmaConta = alvo !== 'VISITANTE' && usuario?.email === CONTAS[alvo].email;

    if (mesmaConta || (alvo === 'VISITANTE' && quem === 'VISITANTE')) return router.push(destino);
    setAbrindo(chave);
    try {
      await entrarComo(alvo, destino);
    } catch (e) {
      console.error('[demo] troca de perfil:', e);
      toast.erro('Não foi possível entrar. Se você trocou a senha desta conta, recomece a demonstração.');
      setAbrindo(null);
    }
  }

  return { quem, abrindo, abrir };
}

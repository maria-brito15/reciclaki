'use client';

import { Button } from '@/components/ui/button';
import { CONTAS } from './contas';
import { useTroca } from './useTroca';

/** Na tela de entrada, um toque basta: ninguém precisa copiar e-mail e senha. */
export function EntrarRapido() {
  const { abrindo, abrir } = useTroca();

  return (
    <div className="demo-entrar">
      <p>Contas de teste, sem senha para digitar:</p>
      {(['CIDADAO', 'CATADOR', 'GESTOR'] as const).map((quem) => (
        <Button
          key={quem}
          variante="contorno"
          bloco
          carregando={abrindo === quem}
          disabled={abrindo !== null}
          onClick={() => void abrir(quem, CONTAS[quem].inicio)}
        >
          Entrar como {CONTAS[quem].nome} ({CONTAS[quem].papel.toLowerCase()})
        </Button>
      ))}
    </div>
  );
}

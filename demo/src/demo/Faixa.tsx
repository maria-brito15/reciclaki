'use client';

import Link from 'next/link';
import { LayoutGrid } from 'lucide-react';
import { CONTAS } from './contas';
import type { Quem } from './funcoes';
import { useTroca } from './useTroca';

const OPCOES: { quem: Quem; rotulo: string; inicio: string }[] = [
  { quem: 'VISITANTE', rotulo: 'Visitante', inicio: '/mapa' },
  ...(['CIDADAO', 'CATADOR', 'GESTOR'] as const).map((quem) => ({
    quem,
    rotulo: CONTAS[quem].papel,
    inicio: CONTAS[quem].inicio,
  })),
];

export function Faixa() {
  const { quem, abrindo, abrir } = useTroca();

  return (
    <aside className="demo-faixa" aria-label="Demonstração">
      <div className="demo-faixa__interno">
        <p className="demo-faixa__aviso">
          <strong>Demonstração</strong>
          <span>Dados fictícios, só no seu navegador</span>
        </p>
        <div className="demo-perfis" role="group" aria-label="Ver o sistema como">
          {OPCOES.map((o) => (
            <button
              key={o.quem}
              type="button"
              aria-pressed={quem === o.quem}
              aria-busy={abrindo === o.quem || undefined}
              disabled={abrindo !== null}
              onClick={() => void abrir(o.quem, o.inicio)}
            >
              {o.rotulo}
            </button>
          ))}
        </div>
        <Link href="/demonstracao" className="demo-faixa__guia">
          <LayoutGrid size={18} aria-hidden="true" />
          Ver todas as funções
        </Link>
      </div>
    </aside>
  );
}

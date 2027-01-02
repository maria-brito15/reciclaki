'use client';

import Link from 'next/link';
import { LayoutGrid } from 'lucide-react';
import { CONTAS } from './contas';
import type { Quem } from './funcoes';
import { EM_INGLES, RAIZ } from './idioma';
import { useTroca } from './useTroca';

const OPCOES: { quem: Quem; rotulo: string; inicio: string }[] = [
  { quem: 'VISITANTE', rotulo: 'Visitante', inicio: '/mapa' },
  ...(['CIDADAO', 'CATADOR', 'GESTOR'] as const).map((quem) => ({
    quem,
    rotulo: CONTAS[quem].papel,
    inicio: CONTAS[quem].inicio,
  })),
];

const BASE = process.env.NEXT_PUBLIC_DEMO_BASE ?? '';
const OUTRO_IDIOMA = EM_INGLES ? RAIZ : `${RAIZ}/en`;

/** Mesma tela no outro idioma. O detalhe de um registro volta para a lista: os dados são separados. */
function trocarIdioma(e: React.MouseEvent) {
  e.preventDefault();
  location.assign(OUTRO_IDIOMA + location.pathname.slice(BASE.length).replace(/\/ver\/$/, '/').replace(/^\/pontos\/$/, '/mapa/'));
}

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
        <a
          href={`${OUTRO_IDIOMA}/`}
          lang={EM_INGLES ? 'pt-BR' : 'en'}
          className="demo-faixa__guia"
          onClick={trocarIdioma}
        >
          English
        </a>
      </div>
    </aside>
  );
}

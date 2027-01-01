'use client';

import Link from 'next/link';
import { Ellipsis } from 'lucide-react';
import { useRef, useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { destinoAtivo, type DestinoNav } from '@/lib/navegacao';
import { IconeDeNav } from './icones-nav';

interface BottomNavProps {
  destinos: DestinoNav[];
  caminho: string;
  rotulo: string;
  /** Destinos extras (gestor): aparecem num painel "Mais". */
  extras?: DestinoNav[];
}

/** Navegação inferior fixa (< 1024 px), com área de toque ≥ 44 px. */
export function BottomNav({ destinos, caminho, rotulo, extras = [] }: BottomNavProps) {
  const [maisAberto, setMaisAberto] = useState(false);
  const botaoMais = useRef<HTMLButtonElement>(null);
  const ativo = destinoAtivo([...destinos, ...extras], caminho);
  const extraAtivo = extras.some((e) => e.href === ativo?.href);

  function fecharMais() {
    setMaisAberto(false);
    botaoMais.current?.focus();
  }

  return (
    <nav className="rk-bottomnav" aria-label={rotulo}>
      <ul className="rk-bottomnav__lista">
        {destinos.map((destino) => (
          <li key={destino.href}>
            <Link
              href={destino.href}
              className="rk-bottomnav__link"
              aria-current={ativo?.href === destino.href ? 'page' : undefined}
            >
              <IconeDeNav nome={destino.icone} />
              <span>{destino.rotulo}</span>
            </Link>
          </li>
        ))}
        {extras.length > 0 ? (
          <li>
            <button
              ref={botaoMais}
              type="button"
              className="rk-bottomnav__link"
              aria-haspopup="dialog"
              aria-expanded={maisAberto}
              aria-current={extraAtivo ? 'page' : undefined}
              onClick={() => setMaisAberto(true)}
            >
              <Ellipsis size={22} strokeWidth={1.9} aria-hidden="true" />
              <span>Mais</span>
            </button>
          </li>
        ) : null}
      </ul>

      {extras.length > 0 ? (
        <Dialog aberto={maisAberto} aoFechar={fecharMais} titulo="Mais opções">
          <ul className="rk-lista rk-lista--menu">
            {extras.map((destino) => (
              <li key={destino.href}>
                <Link
                  href={destino.href}
                  className="rk-sidenav__link"
                  aria-current={ativo?.href === destino.href ? 'page' : undefined}
                  onClick={() => setMaisAberto(false)}
                >
                  <IconeDeNav nome={destino.icone} />
                  <span>{destino.rotulo}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Dialog>
      ) : null}
    </nav>
  );
}

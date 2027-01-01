'use client';

import Link from 'next/link';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useState } from 'react';
import { destinoAtivo, type DestinoNav } from '@/lib/navegacao';
import { IconeDeNav } from './icones-nav';

interface SideNavProps {
  destinos: DestinoNav[];
  caminho: string;
  rotulo: string;
}

/** Navegação lateral (≥ 1024 px). Pode ser recolhida para mostrar só os ícones. */
export function SideNav({ destinos, caminho, rotulo }: SideNavProps) {
  const [recolhida, setRecolhida] = useState(false);
  const ativo = destinoAtivo(destinos, caminho);

  return (
    <nav className="rk-sidenav" data-recolhida={recolhida || undefined} aria-label={rotulo}>
      <ul className="rk-sidenav__lista">
        {destinos.map((destino) => (
          <li key={destino.href}>
            <Link
              href={destino.href}
              className="rk-sidenav__link"
              aria-current={ativo?.href === destino.href ? 'page' : undefined}
              title={recolhida ? destino.rotulo : undefined}
            >
              <IconeDeNav nome={destino.icone} />
              <span className="rk-sidenav__rotulo">{destino.rotulo}</span>
            </Link>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="rk-sidenav__alternar"
        aria-pressed={recolhida}
        onClick={() => setRecolhida((atual) => !atual)}
      >
        {recolhida ? (
          <PanelLeftOpen size={22} aria-hidden="true" />
        ) : (
          <PanelLeftClose size={22} aria-hidden="true" />
        )}
        <span className="rk-sidenav__rotulo">{recolhida ? 'Expandir menu' : 'Recolher menu'}</span>
      </button>
    </nav>
  );
}

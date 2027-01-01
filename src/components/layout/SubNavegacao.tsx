'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { abaAtiva, type AbaNav } from '@/lib/navegacao';

interface SubNavegacaoProps {
  abas: AbaNav[];
  caminho: string;
  rotulo: string;
}

/** Abas de navegação da seção atual (links, não painéis): destino ativo por prefixo de rota. */
export function SubNavegacao({ abas, caminho, rotulo }: SubNavegacaoProps) {
  const ref = useRef<HTMLElement>(null);
  const ativa = abaAtiva(abas, caminho);
  const hrefAtiva = ativa?.href;

  // Em telas estreitas as abas rolam na horizontal: traz a aba atual para a área visível.
  useEffect(() => {
    const nav = ref.current;
    const link = nav?.querySelector<HTMLElement>('[aria-current="page"]');

    if (!nav || !link) return;
    nav.scrollLeft = Math.max(0, link.offsetLeft - (nav.clientWidth - link.offsetWidth) / 2);
  }, [hrefAtiva]);

  if (abas.length === 0) return null;

  return (
    <nav ref={ref} className="rk-subnav" aria-label={rotulo}>
      <ul className="rk-subnav__lista">
        {abas.map((aba) => (
          <li key={aba.href}>
            <Link
              href={aba.href}
              className="rk-subnav__link"
              aria-current={ativa?.href === aba.href ? 'page' : undefined}
            >
              {aba.rotulo}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

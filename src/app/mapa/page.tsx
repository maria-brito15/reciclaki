// src/app/mapa/page.tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import { Gift, Megaphone, Package, Recycle } from 'lucide-react';
import { HomeInicio } from '@/components/pontos/HomeInicio';

export const metadata: Metadata = { title: 'Mapa de pontos de coleta' };

const ATALHOS = [
  { href: '/descartes/novo', titulo: 'Descartar', Icone: Recycle, tom: 'lima' },
  { href: '/materiais', titulo: 'Materiais', Icone: Package, tom: 'verde' },
  { href: '/denuncias/nova', titulo: 'Denunciar', Icone: Megaphone, tom: 'azul' },
  { href: '/recompensas', titulo: 'Trocar', Icone: Gift, tom: 'branco' },
] as const;

export default function PaginaMapa() {
  return (
    <>
      <section className="rk-hero" aria-labelledby="titulo-home">
        <div>
          <h1 id="titulo-home">Onde descartar hoje?</h1>
          <p>
            Busque o material e veja os pontos de coleta de Belo Horizonte que o aceitam.
          </p>
        </div>
      </section>

      <nav className="rk-action-grid" aria-label="Ações rápidas">
        {ATALHOS.map(({ href, titulo, Icone, tom }) => (
          <Link key={href} href={href} className={`rk-action-card rk-action-card--${tom}`}>
            <Icone size={26} strokeWidth={1.9} aria-hidden="true" />
            <span className="rk-action-card__title">{titulo}</span>
          </Link>
        ))}
      </nav>

      <HomeInicio />
    </>
  );
}

'use client';

import Link from 'next/link';
import { Menu } from 'lucide-react';
import { Marca } from '@/components/comum/Marca';
import { LinkBotao } from '@/components/ui/link-botao';
import { useMe } from '@/hooks/useMe';

const LINKS = [
  { href: '/mapa', rotulo: 'Mapa' },
  { href: '/recompensas', rotulo: 'Recompensas' },
  { href: '/painel', rotulo: 'Painel da cidade' },
  { href: '/sobre', rotulo: 'Sobre' },
];

/** Cabeçalho das páginas institucionais (home e sobre): sem menu lateral, com CTA para o app. */
export function CabecalhoSite() {
  const { usuario, isPending } = useMe();
  const destinoApp = usuario?.perfil === 'GESTOR' ? '/gestor/denuncias' : '/mapa';

  return (
    <header className="rk-site-header">
      <div className="rk-container rk-site-header__interno">
        <Marca />

        <nav className="rk-site-nav" aria-label="Institucional">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="rk-site-nav__link">
              {l.rotulo}
            </Link>
          ))}
        </nav>

        <div className="rk-site-header__acoes">
          {isPending ? null : usuario ? (
            <LinkBotao variante="tinta" href={destinoApp}>
              Abrir o app
            </LinkBotao>
          ) : (
            <>
              <LinkBotao variante="contorno" href="/entrar" className="rk-site-header__entrar">
                Entrar
              </LinkBotao>
              <LinkBotao variante="tinta" href="/cadastrar">
                Cadastrar
              </LinkBotao>
            </>
          )}

          <details className="rk-site-menu">
            <summary aria-label="Abrir menu">
              <Menu size={24} aria-hidden="true" />
            </summary>
            <nav className="rk-site-menu__painel" aria-label="Menu móvel">
              {LINKS.map((l) => (
                <Link key={l.href} href={l.href}>
                  {l.rotulo}
                </Link>
              ))}
              <Link href="/materiais">Onde descartar</Link>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}

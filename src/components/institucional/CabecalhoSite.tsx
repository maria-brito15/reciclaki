'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Menu } from 'lucide-react';
import { LinkBotao } from '@/components/ui/link-botao';
import { useMe } from '@/hooks/useMe';

const LINKS = [
  { href: '/#como-funciona', rotulo: 'Como funciona' },
  { href: '/#para-quem', rotulo: 'Para quem' },
  { href: '/painel', rotulo: 'Transparência' },
  { href: '/sobre', rotulo: 'Sobre' },
];

/** Cabeçalho das páginas institucionais (home e sobre): sem menu lateral, com CTA para o app. */
export function CabecalhoSite() {
  const { usuario, isPending } = useMe();
  const destinoApp = usuario?.perfil === 'GESTOR' ? '/gestor/denuncias' : '/mapa';

  return (
    <header className="rk-site-header">
      <div className="rk-container rk-site-header__interno">
        <Link href="/" className="rk-brand" aria-label="Reciclaki — página inicial">
          <Image src="/logo-reciclaki-simbolo.png" alt="" width={32} height={37} priority unoptimized />
          <span className="rk-brand-title">Reciclaki</span>
        </Link>

        <nav className="rk-site-nav" aria-label="Institucional">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="rk-site-nav__link">
              {l.rotulo}
            </Link>
          ))}
        </nav>

        <div className="rk-site-header__acoes">
          {isPending ? null : usuario ? (
            <LinkBotao variante="laranja" href={destinoApp}>
              Abrir o app
            </LinkBotao>
          ) : (
            <>
              <LinkBotao variante="contorno" href="/entrar" className="rk-site-header__entrar">
                Entrar
              </LinkBotao>
              <LinkBotao variante="laranja" href="/cadastrar">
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
              <Link href="/mapa">Mapa de pontos</Link>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}

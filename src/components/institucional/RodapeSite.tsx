import Image from 'next/image';
import Link from 'next/link';
import type { Perfil } from '@/lib/perfis';

interface RodapeSiteProps {
  /** Perfil da sessão: quem já entrou não vê "Entrar" e "Criar conta". */
  perfil?: Perfil | null;
}

export function RodapeSite({ perfil = null }: RodapeSiteProps) {
  const participante = perfil === 'CIDADAO' || perfil === 'CATADOR';

  return (
    <footer className="rk-site-footer">
      <div className="rk-container rk-site-footer__grade">
        <div className="rk-site-footer__marca">
          <Link href="/" className="rk-brand rk-brand--clara" aria-label="Reciclaki — página inicial">
            <Image src="/logo-reciclaki-simbolo.png" alt="" width={32} height={37} unoptimized />
            <span className="rk-brand-title">Reciclaki</span>
          </Link>
          <p>
            Coleta seletiva e descarte correto em Belo Horizonte, com pontos, recompensas e
            transparência para toda a cidade.
          </p>
        </div>

        <nav aria-label="Plataforma">
          <h2>Plataforma</h2>
          <ul>
            <li><Link href="/mapa">Mapa de pontos</Link></li>
            <li><Link href="/materiais">Onde descartar</Link></li>
            <li><Link href="/recompensas">Recompensas</Link></li>
            <li><Link href="/painel">Painel de transparência</Link></li>
          </ul>
        </nav>

        <nav aria-label="Projeto">
          <h2>Projeto</h2>
          <ul>
            <li><Link href="/sobre">Sobre o Reciclaki</Link></li>
            <li><Link href="/sobre#principios">Princípios</Link></li>
            <li><Link href="/sobre#perguntas">Perguntas frequentes</Link></li>
          </ul>
        </nav>

        {perfil === 'GESTOR' ? null : (
          <nav aria-label="Conta">
            <h2>Conta</h2>
            <ul>
              {participante ? (
                <>
                  <li><Link href="/perfil">Meu perfil</Link></li>
                  <li><Link href="/resgates">Meus resgates</Link></li>
                </>
              ) : (
                <>
                  <li><Link href="/entrar">Entrar</Link></li>
                  <li><Link href="/cadastrar">Criar conta</Link></li>
                </>
              )}
            </ul>
          </nav>
        )}
      </div>

      <div className="rk-container rk-site-footer__base">
        <span>© 2026 Reciclaki · Belo Horizonte, MG</span>
        <span>Seus dados pessoais nunca aparecem no painel público.</span>
      </div>
    </footer>
  );
}

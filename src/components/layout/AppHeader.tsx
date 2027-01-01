'use client';

import Link from 'next/link';
import { Gift, LogOut } from 'lucide-react';
import { Marca } from '@/components/comum/Marca';
import { LinkBotao } from '@/components/ui/link-botao';
import { Button } from '@/components/ui/button';
import { formatarPontos } from '@/lib/formatadores';
import type { Usuario } from '@/types/api';

interface AppHeaderProps {
  usuario: Usuario | null;
  carregando: boolean;
  saindo: boolean;
  aoSair: () => void;
}

export function AppHeader({ usuario, carregando, saindo, aoSair }: AppHeaderProps) {
  const inicio = usuario?.perfil === 'GESTOR' ? '/gestor/denuncias' : usuario ? '/mapa' : '/';

  return (
    <header className="rk-topbar">
      <div className="rk-topbar__interno">
        <Marca href={inicio} />

        <div className="rk-topbar__acoes">
          {carregando ? null : usuario ? (
            <>
              {usuario.perfil !== 'GESTOR' ? (
                <Link href="/recompensas" className="rk-saldo">
                  <Gift size={20} aria-hidden="true" />
                  <span>
                    <span className="rk-saldo__valor">{formatarPontos(usuario.saldoPontos)}</span>{' '}
                    pontos
                  </span>
                  <span className="rk-saldo__cta">Resgatar recompensas</span>
                </Link>
              ) : null}
              <Button variante="contorno" carregando={saindo} onClick={aoSair}>
                <LogOut size={18} aria-hidden="true" />
                <span className="rk-topbar__rotulo">Sair</span>
              </Button>
            </>
          ) : (
            <>
              <LinkBotao variante="contorno" href="/entrar">
                Entrar
              </LinkBotao>
              <LinkBotao variante="tinta" href="/cadastrar">
                Cadastrar
              </LinkBotao>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

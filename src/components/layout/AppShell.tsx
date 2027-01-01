// src/components/layout/AppShell.tsx
'use client';

import { useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { useToast } from '@/components/ui/toast';
import { useMe } from '@/hooks/useMe';
import { api } from '@/lib/fetcher';
import {
  abasDaSecao,
  destinoAtivo,
  destinosDoPerfil,
  DESTINOS_VISITANTE_BARRA,
  GESTOR_BARRA,
  GESTOR_MAIS,
} from '@/lib/navegacao';
import { CabecalhoSite } from '@/components/institucional/CabecalhoSite';
import { RodapeSite } from '@/components/institucional/RodapeSite';
import { AppHeader } from './AppHeader';
import { AvisoOffline } from './AvisoOffline';
import { BottomNav } from './BottomNav';
import { ConviteInstalar } from './ConviteInstalar';
import { SideNav } from './SideNav';
import { SubNavegacao } from './SubNavegacao';

/** Páginas institucionais: usam cabeçalho e rodapé próprios, sem a navegação do app. */
const CAMINHOS_INSTITUCIONAIS = ['/', '/sobre'];

/** Casca do app: topo, navegação lateral (desktop) / inferior (mobile) e conteúdo. */
export function AppShell({ children }: { children: ReactNode }) {
  const { usuario, isPending } = useMe();
  const caminho = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [saindo, setSaindo] = useState(false);

  const perfil = usuario?.perfil ?? null;
  const destinos = destinosDoPerfil(perfil);
  const abas = abasDaSecao(destinoAtivo(destinos, caminho), perfil);
  const gestor = perfil === 'GESTOR';

  async function sair() {
    setSaindo(true);

    try {
      await api('/api/auth/logout', { method: 'POST', redirecionarSeNaoAutenticado: false });
    } catch {
      toast.erro('Não foi possível sair. Tente novamente.');
      setSaindo(false);

      return;
    }
    queryClient.clear();
    // O gestor recebe dados a mais nas consultas de pontos: não deixa cópia para a próxima pessoa.
    if ('caches' in window) await caches.delete('reciclaki-dados').catch(() => false);
    setSaindo(false);
    router.push('/');
    router.refresh();
  }

  if (CAMINHOS_INSTITUCIONAIS.includes(caminho)) {
    return (
      <div className="rk-site">
        <a className="rk-skip-link" href="#conteudo">
          Ir para o conteúdo
        </a>
        <CabecalhoSite />
        <main id="conteudo" className="rk-site__main" tabIndex={-1}>
          {children}
        </main>
        <RodapeSite perfil={perfil} />
      </div>
    );
  }

  return (
    <div className="rk-shell">
      <a className="rk-skip-link" href="#conteudo">
        Ir para o conteúdo
      </a>
      <AppHeader usuario={usuario} carregando={isPending} saindo={saindo} aoSair={() => void sair()} />
      <AvisoOffline />
      <div className="rk-shell__corpo">
        {isPending ? (
          <div className="rk-sidenav rk-sidenav--reserva" aria-hidden="true" />
        ) : (
          <SideNav
            destinos={destinos}
            caminho={caminho}
            rotulo={gestor ? 'Gestão' : 'Principal'}
          />
        )}
        <main id="conteudo" className="rk-main" tabIndex={-1}>
          <SubNavegacao abas={abas} caminho={caminho} rotulo="Seções" />
          {children}
        </main>
      </div>
      <RodapeSite perfil={perfil} />
      {caminho === '/mapa' ? <ConviteInstalar /> : null}
      {isPending ? null : gestor ? (
        <BottomNav
          destinos={GESTOR_BARRA}
          extras={GESTOR_MAIS}
          caminho={caminho}
          rotulo="Gestão (barra inferior)"
        />
      ) : (
        <BottomNav
          destinos={perfil ? destinos : DESTINOS_VISITANTE_BARRA}
          caminho={caminho}
          rotulo="Principal (barra inferior)"
        />
      )}
    </div>
  );
}

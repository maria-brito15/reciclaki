'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { usePathname, useRouter } from './navegacao';
import { NextRequest } from './next-server';
import { config, middleware } from './porteiro-regras';
import { lerCookies } from './sessao';

const PROTEGIDAS = config.matcher.map((m) => m.replace('/:path*', ''));

/** Aplica no navegador as mesmas regras de acesso que o middleware aplica no servidor. */
export function Porteiro({ children }: { children: ReactNode }) {
  const caminho = usePathname();
  const router = useRouter();
  const protegida = PROTEGIDAS.some((p) => caminho === p || caminho.startsWith(`${p}/`));
  const [liberado, setLiberado] = useState<string | null>(null);

  useEffect(() => {
    if (!protegida) return;

    let ativo = true;
    const url = `${location.origin}${caminho}${location.search}`;

    void middleware(new NextRequest(url, lerCookies())).then((resposta) => {
      if (!ativo) return;

      const destino = resposta.headers.get('Location');

      if (!destino) return setLiberado(caminho);

      const { pathname, search } = new URL(destino);

      router.replace(`${pathname}${search}`);
    });

    return () => {
      ativo = false;
    };
  }, [caminho, protegida, router]);

  return protegida && liberado !== caminho ? null : children;
}

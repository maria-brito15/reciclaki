// src/app/entrar/page.tsx
'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { FormularioEntrar } from '@/components/auth/FormularioEntrar';
import { EstadoCarregando } from '@/components/comum/EstadoCarregando';
import type { Usuario } from '@/types/api';

function destinoDe(proxima: string | null, usuario: Usuario): string {
  if (proxima && proxima.startsWith('/') && !proxima.startsWith('//') && !proxima.includes('\\')) {
    return proxima;
  }

  return usuario.perfil === 'GESTOR' ? '/gestor/denuncias' : '/perfil';
}

function TelaEntrar() {
  const router = useRouter();
  const proxima = useSearchParams().get('proxima');

  return (
    <section className="rk-auth-section rk-auth-section--sm">
      <h1>Entrar</h1>
      <FormularioEntrar
        aoEntrar={(usuario) => {
          router.push(destinoDe(proxima, usuario));
        }}
      />
      <p className="rk-auth-footer">
        Ainda não tem conta? <Link href="/cadastrar">Cadastre-se</Link>
      </p>
    </section>
  );
}

export default function PaginaEntrar() {
  return (
    <Suspense fallback={<EstadoCarregando />}>
      <TelaEntrar />
    </Suspense>
  );
}
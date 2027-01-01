// src/app/cadastrar/page.tsx
'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormularioCadastro } from '@/components/auth/FormularioCadastro';

export default function PaginaCadastrar() {
  const router = useRouter();

  return (
    <section className="rk-auth-section">
      <h1>Cadastrar</h1>
      <FormularioCadastro
        aoCadastrar={() => {
          router.push('/perfil');
        }}
      />
      <p className="rk-auth-footer">
        Já tem conta? <Link href="/entrar">Entrar</Link>
      </p>
    </section>
  );
}
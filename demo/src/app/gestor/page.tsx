'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function PaginaInicialDoGestor() {
  const router = useRouter();

  useEffect(() => router.replace('/gestor/denuncias'), [router]);

  return null;
}

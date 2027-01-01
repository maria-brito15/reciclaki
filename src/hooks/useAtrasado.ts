// src/hooks/useAtrasado.ts
'use client';

import { useEffect, useState } from 'react';

export function useAtrasado<T>(valor: T, atrasoMs = 300): T {
  const [atrasado, setAtrasado] = useState(valor);

  useEffect(() => {
    const timer = setTimeout(() => setAtrasado(valor), atrasoMs);

    return () => clearTimeout(timer);
  }, [valor, atrasoMs]);

  return atrasado;
}

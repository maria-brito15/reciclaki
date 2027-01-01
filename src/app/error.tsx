// src/app/error.tsx
'use client';

import { EstadoErro } from '@/components/comum/EstadoErro';

export default function Erro({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <EstadoErro
      nivel={1}
      titulo="Algo deu errado"
      mensagem="Não foi possível carregar esta página. Tente novamente em instantes."
      aoTentarDeNovo={reset}
    />
  );
}

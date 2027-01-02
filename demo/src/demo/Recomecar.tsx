'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { SUFIXO } from './idioma';
import { esquecerSessao } from './sessao';

export function Recomecar() {
  const [apagando, setApagando] = useState(false);

  async function recomecar() {
    setApagando(true);

    const { apagarBanco } = await import('./banco-local');

    await apagarBanco();
    esquecerSessao();
    localStorage.removeItem(`reciclaki-demo:vistas${SUFIXO}`);
    location.reload();
  }

  return (
    <Button variante="contorno" carregando={apagando} onClick={() => void recomecar()}>
      Recomeçar com os dados de exemplo
    </Button>
  );
}

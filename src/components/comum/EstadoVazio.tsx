import { Leaf } from 'lucide-react';
import type { ReactNode } from 'react';

interface EstadoVazioProps {
  titulo: string;
  mensagem: string;
  acao?: ReactNode;
  nivel?: 1 | 2;
}

export function EstadoVazio({ titulo, mensagem, acao, nivel = 2 }: EstadoVazioProps) {
  const Titulo = nivel === 1 ? 'h1' : 'h2';

  return (
    <div className="rk-empty-state">
      <div className="rk-empty-state__icon" aria-hidden="true">
        <Leaf size={26} />
      </div>
      <Titulo>{titulo}</Titulo>
      <p>{mensagem}</p>
      {acao}
    </div>
  );
}

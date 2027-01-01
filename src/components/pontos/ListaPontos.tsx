// src/components/pontos/ListaPontos.tsx
import type { ReactNode } from 'react';
import { EstadoVazio } from '@/components/comum/EstadoVazio';
import { CardPonto } from '@/components/mapa/CardPonto';
import type { Ponto } from '@/types/api';

interface ListaPontosProps {
  pontos: readonly Ponto[];

  mensagemVazia?: string;
  acaoVazia?: ReactNode;

  acoes?: (ponto: Ponto) => ReactNode;
}

export function ListaPontos({
  pontos,
  mensagemVazia = 'Não há pontos de coleta para esta busca.',
  acaoVazia,
  acoes,
}: ListaPontosProps) {
  if (pontos.length === 0) {
    return (
      <EstadoVazio titulo="Nenhum ponto encontrado" mensagem={mensagemVazia} acao={acaoVazia} />
    );
  }

  return (
    <ul className="rk-lista">
      {pontos.map((ponto) => (
        <li key={ponto.id}>
          <CardPonto ponto={ponto} linkDetalhe acoes={acoes?.(ponto)} />
        </li>
      ))}
    </ul>
  );
}

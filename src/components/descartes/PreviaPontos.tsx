// src/components/descartes/PreviaPontos.tsx
'use client';

import { formatarPontos } from '@/lib/formatadores';
import { calcularPontos, paraGramas, type ItemParaPontuar } from '@/lib/pontuacao';

interface PreviaPontosProps {
  itens: readonly { tipoMaterialId?: string; pesoKg?: number }[];
  pontosPorQuilo: ReadonlyMap<string, number>;
}

function gramasOuNulo(pesoKg: number | undefined): number | null {
  try {
    return paraGramas(pesoKg as number);
  } catch {
    return null;
  }
}

/** Estimativa de pontos (o valor oficial é calculado pelo servidor ao registrar). */
export function PreviaPontos({ itens, pontosPorQuilo }: PreviaPontosProps) {
  const pontuaveis: ItemParaPontuar[] = [];

  for (const item of itens) {
    const valorPorQuilo = item.tipoMaterialId ? pontosPorQuilo.get(item.tipoMaterialId) : undefined;
    const gramas = gramasOuNulo(item.pesoKg);

    if (valorPorQuilo !== undefined && gramas !== null) {
      pontuaveis.push({ gramas, pontosPorQuilo: valorPorQuilo });
    }
  }

  return (
    <div className="rk-previa" aria-live="polite">
      <p className="rk-previa__valor">
        Você vai ganhar: {formatarPontos(calcularPontos(pontuaveis))} pontos
        <span className="rk-previa__selo"> (estimativa)</span>
      </p>
      <p className="rk-dica">
        {pontuaveis.length === 0
          ? 'Escolha o material e informe o peso para ver a estimativa. '
          : ''}
        Os pontos finais são calculados pelo sistema ao registrar.
      </p>
    </div>
  );
}

// @vitest-environment jsdom
import '@/test/dom';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PreviaPontos } from './PreviaPontos';

const PONTOS_POR_QUILO = new Map([
  ['papel', 2],
  ['pilhas', 10],
]);

describe('PreviaPontos', () => {
  it('exemplo do roteiro: 4,5 kg de papel (2/kg) + 1 kg de pilhas (10/kg) = 19 pontos', () => {
    render(
      <PreviaPontos
        pontosPorQuilo={PONTOS_POR_QUILO}
        itens={[
          { tipoMaterialId: 'papel', pesoKg: 4.5 },
          { tipoMaterialId: 'pilhas', pesoKg: 1 },
        ]}
      />,
    );

    expect(screen.getByText(/Você vai ganhar: 19 pontos/)).toBeInTheDocument();
  });

  it('rotula o valor como estimativa e avisa que o sistema calcula o final', () => {
    render(<PreviaPontos pontosPorQuilo={PONTOS_POR_QUILO} itens={[]} />);

    expect(screen.getByText('(estimativa)')).toBeInTheDocument();
    expect(screen.getByText(/calculados pelo sistema/)).toBeInTheDocument();
  });

  it('ignora itens sem material ou com peso inválido', () => {
    render(
      <PreviaPontos
        pontosPorQuilo={PONTOS_POR_QUILO}
        itens={[
          { tipoMaterialId: '', pesoKg: 3 },
          { tipoMaterialId: 'papel', pesoKg: Number.NaN },
          { tipoMaterialId: 'papel', pesoKg: 1.2345 },
        ]}
      />,
    );

    expect(screen.getByText(/Você vai ganhar: 0 pontos/)).toBeInTheDocument();
    expect(screen.getByText(/Escolha o material e informe o peso/)).toBeInTheDocument();
  });
});

// @vitest-environment jsdom
import '@/test/dom';
import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { SubNavegacao } from './SubNavegacao';

vi.mock('next/link', () => ({
  default: ({ href, children, ...resto }: { href: string; children: ReactNode }) => (
    <a href={href} {...resto}>
      {children}
    </a>
  ),
}));

const ABAS = [
  { href: '/descartes/novo', rotulo: 'Novo descarte' },
  { href: '/descartes', rotulo: 'Meus descartes' },
];

describe('SubNavegacao', () => {
  it('marca só a aba ativa com aria-current="page" (por prefixo de rota)', () => {
    render(<SubNavegacao abas={ABAS} caminho="/descartes/novo" rotulo="Seções" />);

    expect(screen.getByRole('link', { name: 'Novo descarte' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Meus descartes' })).not.toHaveAttribute(
      'aria-current',
    );
  });

  it('não renderiza nada sem abas', () => {
    const { container } = render(<SubNavegacao abas={[]} caminho="/" rotulo="Seções" />);

    expect(container).toBeEmptyDOMElement();
  });
});

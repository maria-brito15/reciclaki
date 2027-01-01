import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = { title: 'Sugestões de pontos' };

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}

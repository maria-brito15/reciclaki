import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = { title: 'Pontos de coleta' };

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}

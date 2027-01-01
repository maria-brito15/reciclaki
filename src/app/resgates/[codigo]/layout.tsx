import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = { title: 'Comprovante de resgate' };

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}

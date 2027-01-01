// src/app/layout.tsx
import '@fontsource-variable/inter';
import '@fontsource-variable/nunito-sans';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { RegistroServiceWorker } from '@/components/layout/RegistroServiceWorker';
import './globals.css';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: { default: 'Reciclaki', template: '%s | Reciclaki' },
  description:
    'Encontre pontos de coleta, descarte corretamente e ganhe recompensas em Belo Horizonte.',
  applicationName: 'Reciclaki',
  icons: {
    icon: [
      { url: '/icones/icone-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icones/icone-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icones/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  appleWebApp: { capable: true, title: 'Reciclaki', statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  themeColor: '#f5f8f6',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <RegistroServiceWorker />
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}

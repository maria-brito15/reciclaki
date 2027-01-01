'use client';

import { useEffect } from 'react';

/** Registra o service worker (necessário para a instalação como app e para a tela sem conexão). */
export function RegistroServiceWorker() {
  useEffect(() => {
    if (!('serviceWorker' in navigator) || process.env.NODE_ENV !== 'production') return;

    void navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
  }, []);

  return null;
}

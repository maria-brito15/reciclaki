'use client';

import { useSyncExternalStore } from 'react';

function assinar(aoMudar: () => void): () => void {
  window.addEventListener('online', aoMudar);
  window.addEventListener('offline', aoMudar);

  return () => {
    window.removeEventListener('online', aoMudar);
    window.removeEventListener('offline', aoMudar);
  };
}

/** Faixa no topo quando o aparelho perde a conexão. A região viva existe sempre, para ser anunciada. */
export function AvisoOffline() {
  const conectado = useSyncExternalStore(
    assinar,
    () => navigator.onLine,
    () => true,
  );

  return (
    <div role="status">
      {conectado ? null : (
        <p className="rk-offline" style={{ margin: 0 }}>
          Sem internet. Mostrando os últimos dados salvos no aparelho.
        </p>
      )}
    </div>
  );
}

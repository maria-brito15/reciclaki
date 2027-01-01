'use client';

import { Share, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';

interface EventoInstalar extends Event {
  prompt: () => Promise<unknown>;
}

const CHAVE = 'reciclaki:instalar-dispensado';
const DESCANSO_MS = 30 * 24 * 60 * 60 * 1000;

function dispensadoHaPouco(): boolean {
  try {
    return Date.now() - Number(localStorage.getItem(CHAVE) ?? 0) < DESCANSO_MS;
  } catch {
    return false;
  }
}

/**
 * Convida a instalar o app. No Android e no desktop usa o aviso do navegador; o Safari do iPhone
 * não tem esse aviso, então mostramos o caminho. Quem fecha só vê o convite de novo em 30 dias.
 */
export function ConviteInstalar() {
  const [evento, setEvento] = useState<EventoInstalar | null>(null);
  const [iphone, setIphone] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(display-mode: standalone)').matches || dispensadoHaPouco()) return;

    const ios = /iPhone|iPad/.test(navigator.userAgent);
    const safari = !/CriOS|FxiOS|EdgiOS/.test(navigator.userAgent);

    if (ios && safari && !('standalone' in navigator && navigator.standalone)) setIphone(true);

    const aoPoderInstalar = (e: Event) => {
      e.preventDefault();
      setEvento(e as EventoInstalar);
    };
    const aoInstalar = () => setEvento(null);

    window.addEventListener('beforeinstallprompt', aoPoderInstalar);
    window.addEventListener('appinstalled', aoInstalar);

    return () => {
      window.removeEventListener('beforeinstallprompt', aoPoderInstalar);
      window.removeEventListener('appinstalled', aoInstalar);
    };
  }, []);

  if (!evento && !iphone) return null;

  function fechar() {
    try {
      localStorage.setItem(CHAVE, String(Date.now()));
    } catch {
      // Sem armazenamento (modo privado): o convite só some nesta visita.
    }
    setEvento(null);
    setIphone(false);
  }

  return (
    <aside className="rk-instalar" aria-label="Instalar o aplicativo">
      <p>
        <strong>Leve o Reciclaki no celular</strong>
        {evento ? (
          'Abre direto na tela inicial, até sem internet.'
        ) : (
          <>
            Toque em <Share size={18} aria-label="Compartilhar" /> e depois em “Adicionar à Tela de
            Início”.
          </>
        )}
      </p>
      {evento ? (
        <Button
          variante="laranja"
          onClick={() => {
            void evento.prompt();
            fechar();
          }}
        >
          Instalar
        </Button>
      ) : null}
      <button
        type="button"
        className="rk-instalar__fechar"
        aria-label="Dispensar convite"
        onClick={fechar}
      >
        <X size={20} aria-hidden="true" />
      </button>
    </aside>
  );
}

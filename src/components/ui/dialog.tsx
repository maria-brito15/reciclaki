'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';

interface DialogProps {
  aberto: boolean;
  aoFechar: () => void;
  titulo: string;
  descricao?: string;
  /** Impede fechar (Esc, fundo, botão) enquanto há uma operação em andamento. */
  bloqueado?: boolean;
  rotuloFechar?: string;
  children?: ReactNode;
}

export function Dialog({
  aberto,
  aoFechar,
  titulo,
  descricao,
  bloqueado,
  rotuloFechar = 'Fechar',
  children,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();
  const idDescricao = useId();

  useEffect(() => {
    const dialogo = ref.current;

    if (!dialogo) return;
    if (aberto && !dialogo.open) dialogo.showModal();
    if (!aberto && dialogo.open) dialogo.close();
  }, [aberto]);

  return (
    <dialog
      ref={ref}
      onClose={aoFechar}
      onCancel={(evento) => {
        if (bloqueado) evento.preventDefault();
      }}
      onClick={(evento) => {
        if (evento.target === evento.currentTarget && !bloqueado) aoFechar();
      }}
      aria-labelledby={idTitulo}
      aria-describedby={descricao ? idDescricao : undefined}
      className="rk-dialog"
    >
      <div className="rk-dialog__corpo">
        <h2 id={idTitulo} className="rk-dialog__titulo">
          {titulo}
        </h2>
        {descricao ? <p id={idDescricao}>{descricao}</p> : null}
        {children}
        <button
          type="button"
          onClick={aoFechar}
          disabled={bloqueado}
          className="rk-btn rk-btn--contorno rk-dialog-fechar"
        >
          {rotuloFechar}
        </button>
      </div>
    </dialog>
  );
}

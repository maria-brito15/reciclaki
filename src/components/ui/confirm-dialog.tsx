'use client';

import type { ReactNode } from 'react';
import { Button } from './button';
import { Dialog } from './dialog';

interface ConfirmDialogProps {
  aberto: boolean;
  aoFechar: () => void;
  aoConfirmar: () => void;
  titulo: string;
  descricao?: string;
  rotuloConfirmar: string;
  rotuloCancelar?: string;
  critico?: boolean;
  carregando?: boolean;
  /** Desabilita a confirmação sem indicar carregamento (ex.: saldo insuficiente). */
  desabilitado?: boolean;
  children?: ReactNode;
}

/** Diálogo de confirmação: não fecha enquanto a operação está em andamento. */
export function ConfirmDialog({
  aberto,
  aoFechar,
  aoConfirmar,
  titulo,
  descricao,
  rotuloConfirmar,
  rotuloCancelar = 'Cancelar',
  critico,
  carregando,
  desabilitado,
  children,
}: ConfirmDialogProps) {
  return (
    <Dialog
      aberto={aberto}
      aoFechar={aoFechar}
      titulo={titulo}
      descricao={descricao}
      bloqueado={carregando}
      rotuloFechar={rotuloCancelar}
    >
      {children}
      <div className="rk-dialog__acoes">
        <Button
          variante={critico ? 'perigo' : 'primario'}
          carregando={carregando}
          disabled={desabilitado}
          onClick={aoConfirmar}
        >
          {rotuloConfirmar}
        </Button>
      </div>
    </Dialog>
  );
}

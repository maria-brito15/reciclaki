// src/components/resgates/ConfirmarResgate.tsx
'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useResgatar } from '@/hooks/useResgates';
import type { Recompensa } from '@/types/api';
import { rotuloPontos } from './rotulos';

interface ConfirmarResgateProps {
  recompensa: Recompensa;
  saldoAtual: number;
  aoFechar: () => void;
}

export function ConfirmarResgate({ recompensa, saldoAtual, aoFechar }: ConfirmarResgateProps) {
  const router = useRouter();
  const resgatar = useResgatar();
  const enviado = useRef(false);

  const [saldoNaAbertura] = useState(saldoAtual);
  const saldoFinal = saldoNaAbertura - recompensa.custoPontos;
  const ocupado = resgatar.isPending || resgatar.isSuccess;

  function confirmar() {
    if (enviado.current) return;
    enviado.current = true;

    void resgatar.mutateAsync(recompensa.id).then(
      ({ resgate }) => router.push(`/resgates/${resgate.codigo}`),
      () => {
        enviado.current = false;
      },
    );
  }

  return (
    <ConfirmDialog
      aberto
      aoFechar={aoFechar}
      aoConfirmar={confirmar}
      titulo="Confirmar resgate"
      descricao={recompensa.descricao}
      rotuloConfirmar={ocupado ? 'Resgatando...' : 'Confirmar resgate'}
      carregando={ocupado}
      desabilitado={saldoFinal < 0}
    >
      <dl className="rk-dl">
        <dt>Custo</dt>
        <dd>{rotuloPontos(recompensa.custoPontos)}</dd>
        <dt>Seu saldo</dt>
        <dd>{rotuloPontos(saldoNaAbertura)}</dd>
        <dt>Saldo após o resgate</dt>
        <dd>
          {saldoFinal < 0 ? 'Saldo insuficiente' : rotuloPontos(saldoFinal)}
          {saldoFinal >= 0 ? <span className="rk-dica"> (estimativa)</span> : null}
        </dd>
      </dl>
      <p>
        Você receberá um código para apresentar ao gestor. O resgate não pode ser cancelado, e o
        saldo final é confirmado pelo sistema.
      </p>
      {resgatar.isError ? (
        <p className="rk-aviso rk-aviso--erro" role="alert">
          {resgatar.error.message}
        </p>
      ) : null}
    </ConfirmDialog>
  );
}

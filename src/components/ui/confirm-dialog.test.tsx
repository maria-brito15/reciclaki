// @vitest-environment jsdom
import '@/test/dom';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmDialog } from './confirm-dialog';

function montar(props: Partial<Parameters<typeof ConfirmDialog>[0]> = {}) {
  const aoFechar = vi.fn();
  const aoConfirmar = vi.fn();

  render(
    <ConfirmDialog
      aberto
      aoFechar={aoFechar}
      aoConfirmar={aoConfirmar}
      titulo="Confirmar resgate"
      rotuloConfirmar="Confirmar resgate"
      {...props}
    >
      <p>Saldo após o resgate</p>
    </ConfirmDialog>,
  );

  return { aoFechar, aoConfirmar };
}

describe('ConfirmDialog', () => {
  it('abre com título acessível e mostra o conteúdo', () => {
    montar();

    expect(screen.getByRole('dialog', { name: 'Confirmar resgate', hidden: true })).toHaveAttribute(
      'open',
    );
    expect(screen.getByText('Saldo após o resgate')).toBeInTheDocument();
  });

  it('confirma ao clicar no botão principal', async () => {
    const { aoConfirmar } = montar();

    await userEvent.click(screen.getByRole('button', { name: 'Confirmar resgate', hidden: true }));

    expect(aoConfirmar).toHaveBeenCalledTimes(1);
  });

  it('Esc (evento cancel) é aceito quando não há operação em andamento', () => {
    montar();

    const dialogo = screen.getByRole('dialog', { hidden: true });
    const evento = new Event('cancel', { cancelable: true });

    dialogo.dispatchEvent(evento);

    expect(evento.defaultPrevented).toBe(false);
  });

  it('durante a mutação: bloqueia Esc, desabilita Cancelar e a confirmação', () => {
    const { aoFechar } = montar({ carregando: true });
    const dialogo = screen.getByRole('dialog', { hidden: true });
    const evento = new Event('cancel', { cancelable: true });

    dialogo.dispatchEvent(evento);

    expect(evento.defaultPrevented).toBe(true);
    expect(screen.getByRole('button', { name: 'Cancelar', hidden: true })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Confirmar resgate', hidden: true })).toBeDisabled();

    fireEvent.click(dialogo);

    expect(aoFechar).not.toHaveBeenCalled();
  });

  it('clique no fundo fecha quando livre', () => {
    const { aoFechar } = montar();

    fireEvent.click(screen.getByRole('dialog', { hidden: true }));

    expect(aoFechar).toHaveBeenCalledTimes(1);
  });
});

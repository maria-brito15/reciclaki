// @vitest-environment jsdom
import '@/test/dom';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './button';

describe('Button', () => {
  it('chama onClick ao clicar', async () => {
    const aoClicar = vi.fn();

    render(<Button onClick={aoClicar}>Salvar</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(aoClicar).toHaveBeenCalledTimes(1);
  });

  it('em carregamento fica desabilitado, marca aria-busy e ignora cliques repetidos', async () => {
    const aoClicar = vi.fn();

    render(
      <Button carregando onClick={aoClicar}>
        Resgatar
      </Button>,
    );

    const botao = screen.getByRole('button', { name: 'Resgatar' });

    expect(botao).toBeDisabled();
    expect(botao).toHaveAttribute('aria-busy', 'true');

    await userEvent.dblClick(botao);

    expect(aoClicar).not.toHaveBeenCalled();
  });

  it('usa type="button" por padrão (não envia formulários sem querer)', () => {
    render(<Button>Ok</Button>);

    expect(screen.getByRole('button', { name: 'Ok' })).toHaveAttribute('type', 'button');
  });

  it('aplica a variante e o tamanho como classes explícitas', () => {
    render(
      <Button variante="laranja" tamanho="grande" bloco>
        Ir
      </Button>,
    );

    expect(screen.getByRole('button', { name: 'Ir' })).toHaveClass(
      'rk-btn',
      'rk-btn--laranja',
      'rk-btn--grande',
      'rk-btn--bloco',
    );
  });
});

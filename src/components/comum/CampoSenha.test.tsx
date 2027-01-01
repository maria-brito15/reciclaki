// @vitest-environment jsdom
import '@/test/dom';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CampoSenha } from './CampoSenha';

describe('CampoSenha', () => {
  it('alterna entre ocultar e mostrar a senha', async () => {
    render(<CampoSenha id="senha" rotulo="Senha" />);

    const campo = screen.getByLabelText('Senha');

    expect(campo).toHaveAttribute('type', 'password');
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar senha' }));
    expect(campo).toHaveAttribute('type', 'text');
    await userEvent.click(screen.getByRole('button', { name: 'Ocultar senha' }));
    expect(campo).toHaveAttribute('type', 'password');
  });

  it('exibe a mensagem de erro', () => {
    render(<CampoSenha id="senha" rotulo="Senha" erro="As senhas não coincidem." />);
    expect(screen.getByRole('alert')).toHaveTextContent('As senhas não coincidem.');
  });
});

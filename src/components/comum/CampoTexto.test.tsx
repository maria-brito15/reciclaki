// @vitest-environment jsdom
import '@/test/dom';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CampoTexto } from './CampoTexto';

describe('CampoTexto', () => {
  it('associa o rótulo ao campo', () => {
    render(<CampoTexto id="email" rotulo="E-mail" />);

    expect(screen.getByLabelText('E-mail')).toBeInTheDocument();
  });

  it('com erro: marca aria-invalid e liga a mensagem por aria-describedby', () => {
    render(<CampoTexto id="cpf" rotulo="CPF" erro="Informe o CPF." />);

    const campo = screen.getByLabelText('CPF');

    expect(campo).toHaveAttribute('aria-invalid', 'true');
    expect(campo).toHaveAccessibleDescription('Informe o CPF.');
    expect(screen.getByRole('alert')).toHaveTextContent('Informe o CPF.');
  });

  it('dica e erro entram juntos na descrição acessível', () => {
    render(
      <CampoTexto id="senha" rotulo="Senha" dica="Mínimo de 8 caracteres." erro="Muito curta." />,
    );

    expect(screen.getByLabelText('Senha')).toHaveAccessibleDescription(
      'Mínimo de 8 caracteres. Muito curta.',
    );
  });

  it('sem erro: aria-invalid é false e não há alerta', () => {
    render(<CampoTexto id="nome" rotulo="Nome" />);

    expect(screen.getByLabelText('Nome')).toHaveAttribute('aria-invalid', 'false');
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

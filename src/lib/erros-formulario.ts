// src/lib/erros-formulario.ts
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { ehApiErro } from './fetcher';

export function aplicarErroDaApi<T extends FieldValues>(
  e: unknown,
  setError: UseFormSetError<T>,
  mostrarMensagem: (mensagem: string) => void,
): void {
  if (!ehApiErro(e)) {
    mostrarMensagem('Erro inesperado. Tente novamente em instantes.');

    return;
  }

  const campos = Object.entries(e.campos).filter(([campo]) => campo !== '_');

  for (const [campo, mensagem] of campos) {
    setError(campo as Path<T>, { type: 'server', message: mensagem });
  }

  if (campos.length === 0 || e.status >= 500 || e.status === 401) mostrarMensagem(e.message);
}

export function errosDoEndereco(erros: unknown): Record<string, string> {
  const resultado: Record<string, string> = {};

  if (!erros || typeof erros !== 'object') return resultado;

  for (const [campo, valor] of Object.entries(erros)) {
    const mensagem = (valor as { message?: unknown } | undefined)?.message;

    if (typeof mensagem === 'string') resultado[`endereco.${campo}`] = mensagem;
  }

  return resultado;
}

/**
 * Leva o usuário ao primeiro erro da tela, na ordem em que aparece (não na ordem do esquema).
 * Foca o primeiro campo inválido visível; se o erro pertence a um controle sem campo visível
 * (mapa, foto), rola até a mensagem. Use como segundo argumento de `handleSubmit`.
 */
export function focarPrimeiroErro(formulario: HTMLFormElement | null): void {
  if (!formulario) return;

  // Espera o React exibir as mensagens e deixa o foco automático do react-hook-form terminar.
  setTimeout(() => {
    const mensagem = formulario.querySelector<HTMLElement>('.rk-campo__erro');
    const campo = [...formulario.querySelectorAll<HTMLElement>('[aria-invalid="true"]')].find(
      (el) => el.offsetParent !== null && !el.closest('details:not([open])'),
    );
    const mensagemVemPrimeiro =
      mensagem && (!campo || mensagem.compareDocumentPosition(campo) & Node.DOCUMENT_POSITION_FOLLOWING);

    if (campo && !mensagemVemPrimeiro) campo.focus();
    else if (mensagem) {
      // Sem campo visível (mapa, foto): foca a própria mensagem para o leitor de tela anunciá-la.
      mensagem.tabIndex = -1;
      mensagem.focus();
      mensagem.scrollIntoView({ block: 'center' });
    }
  }, 80);
}

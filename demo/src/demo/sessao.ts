import { NOME_COOKIE_SESSAO } from '@/lib/auth';
import { SUFIXO } from './idioma';

const CHAVE = `reciclaki-demo:sessao${SUFIXO}`;

export const lerCookies = (): Record<string, string> => {
  const token = localStorage.getItem(CHAVE);

  return token ? { [NOME_COOKIE_SESSAO]: token } : {};
};

export function guardarCookie(cabecalho: string | null): void {
  if (!cabecalho) return;

  const valor = cabecalho.split(';')[0].split('=').slice(1).join('=');

  if (valor) localStorage.setItem(CHAVE, valor);
  else localStorage.removeItem(CHAVE);
}

export const esquecerSessao = (): void => localStorage.removeItem(CHAVE);

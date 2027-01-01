// src/lib/mascaras.ts
// Máscaras de digitação (somente apresentação; o servidor valida e normaliza).

function digitos(texto: string, limite: number): string {
  return texto.replace(/\D/g, '').slice(0, limite);
}

export function mascararCpf(texto: string): string {
  const d = digitos(texto, 11);

  return d
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1-$2');
}

export function mascararCep(texto: string): string {
  const d = digitos(texto, 8);

  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

export function mascararTelefone(texto: string): string {
  const d = digitos(texto, 11);

  if (d.length <= 2) return d.length ? `(${d}` : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;

  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

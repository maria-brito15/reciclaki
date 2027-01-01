// src/lib/documentos.ts
export function somenteDigitos(texto: string): string {
  return texto.replace(/\D/g, '');
}

function digitoVerificador(digitos: string, pesoInicial: number): number {
  let soma = 0;

  for (let i = 0; i < digitos.length; i++) soma += Number(digitos[i]) * (pesoInicial - i);

  const resto = (soma * 10) % 11;

  return resto === 10 ? 0 : resto;
}

export function validarCpf(cpf: string): boolean {
  const d = somenteDigitos(cpf);

  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;

  return (
    digitoVerificador(d.slice(0, 9), 10) === Number(d[9]) &&
    digitoVerificador(d.slice(0, 10), 11) === Number(d[10])
  );
}

export function normalizarCpf(cpf: string): string {
  const d = somenteDigitos(cpf);

  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9, 11)}`;
}

export function mascararCpf(cpf: string): string {
  const d = somenteDigitos(cpf);

  return `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**`;
}

export function validarCnpj(cnpj: string): boolean {
  const d = somenteDigitos(cnpj);

  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;

  const calcular = (base: string): number => {
    const pesos =
      base.length === 12
        ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
        : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const soma = [...base].reduce((acc, digito, i) => acc + Number(digito) * pesos[i]!, 0);
    const resto = soma % 11;

    return resto < 2 ? 0 : 11 - resto;
  };

  return calcular(d.slice(0, 12)) === Number(d[12]) && calcular(d.slice(0, 13)) === Number(d[13]);
}

export function normalizarCnpj(cnpj: string): string {
  const d = somenteDigitos(cnpj);

  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12, 14)}`;
}

export function normalizarEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function calcularIdade(dataNascimento: Date, referencia: Date = new Date()): number {
  let idade = referencia.getUTCFullYear() - dataNascimento.getUTCFullYear();
  const aindaNaoFezAniversario =
    referencia.getUTCMonth() < dataNascimento.getUTCMonth() ||
    (referencia.getUTCMonth() === dataNascimento.getUTCMonth() &&
      referencia.getUTCDate() < dataNascimento.getUTCDate());

  if (aindaNaoFezAniversario) idade -= 1;

  return idade;
}

export const IDADE_MINIMA = 18;

export function ehMaiorDeIdade(dataNascimento: Date, referencia: Date = new Date()): boolean {
  return calcularIdade(dataNascimento, referencia) >= IDADE_MINIMA;
}

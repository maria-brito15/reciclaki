// src/lib/formatadores.ts
const LOCALE = 'pt-BR';
const FUSO = 'America/Sao_Paulo';

const numeroKg = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 0,
  maximumFractionDigits: 3,
});
const numeroInteiro = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const numeroDistancia = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});

function partesDaData(data: Date, fuso: string): Record<string, string> {
  const partes = new Intl.DateTimeFormat(LOCALE, {
    timeZone: fuso,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(data);

  return Object.fromEntries(partes.map((parte) => [parte.type, parte.value]));
}

function paraData(valor: string | Date): Date | null {
  const data = valor instanceof Date ? valor : new Date(valor);

  return Number.isNaN(data.getTime()) ? null : data;
}

export function formatarKg(kg: number): string {
  return `${numeroKg.format(kg)} kg`;
}

export function formatarPontos(pontos: number): string {
  return numeroInteiro.format(pontos);
}

export function formatarPercentual(percentual: number): string {
  return `${numeroInteiro.format(percentual)}%`;
}

export function formatarDistancia(metros: number): string {
  if (metros < 1000) return `${numeroInteiro.format(metros)} m`;

  return `${numeroDistancia.format(metros / 1000)} km`;
}

export function formatarDataHora(valor: string | Date): string {
  const data = paraData(valor);

  if (!data) return '';

  const p = partesDaData(data, FUSO);

  return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}`;
}

export function formatarData(valor: string | Date): string {
  const data = paraData(valor);

  if (!data) return '';

  const p = partesDaData(data, FUSO);

  return `${p.day}/${p.month}/${p.year}`;
}

export function formatarDataNascimento(valor: string | Date): string {
  const data = paraData(valor);

  if (!data) return '';

  const p = partesDaData(data, 'UTC');

  return `${p.day}/${p.month}/${p.year}`;
}

/** Mês e ano (base 1) de uma data, no fuso de São Paulo (não o do navegador). */
export function mesEAnoEmSaoPaulo(valor: string | Date): { mes: number; ano: number } {
  const partes = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    month: 'numeric',
    year: 'numeric',
  }).formatToParts(typeof valor === 'string' ? new Date(valor) : valor);

  return {
    mes: Number(partes.find((p) => p.type === 'month')?.value),
    ano: Number(partes.find((p) => p.type === 'year')?.value),
  };
}

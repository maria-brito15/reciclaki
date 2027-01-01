// src/schemas/comum.ts
import { z } from 'zod';

export { DIAS_SEMANA } from '@/models/comum';

/** Distingue o campo que faltou do campo preenchido com o tipo errado. */
export function obrigatorio(ausente: string, tipoErrado: string) {
  return ({ input }: { input?: unknown }) => (input === undefined ? ausente : tipoErrado);
}

export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Identificador inválido.');

/** Identificador de um campo de seleção: vazio pede a escolha em vez de acusar "identificador inválido". */
export function idObrigatorio(mensagem: string) {
  return z.string({ error: mensagem }).min(1, mensagem).pipe(objectIdSchema);
}

export const enderecoSchema = z.object({
  logradouro: z.string().trim().min(1, 'Informe o logradouro.'),
  numero: z.string().trim().min(1, 'Informe o número.'),
  complemento: z.string().trim().optional(),
  bairro: z.string().trim().min(1, 'Informe o bairro.'),
  cidade: z.string().trim().min(1, 'Informe a cidade.'),
  estado: z.string().trim().length(2, 'Use a sigla do estado (2 letras).').toUpperCase(),
  cep: z
    .string()
    .trim()
    .regex(/^\d{5}-?\d{3}$/, 'CEP inválido.'),
});

export const coordenadasSchema = z.tuple([
  z.number().min(-180, 'Longitude inválida.').max(180, 'Longitude inválida.'),
  z.number().min(-90, 'Latitude inválida.').max(90, 'Latitude inválida.'),
]);

export const pesoKgSchema = z
  .number({ error: obrigatorio('Informe o peso em kg.', 'Informe o peso em kg (ex.: 2,5).') })
  .positive('O peso deve ser maior que 0.');

export const urlFotoSchema = z
  .string()
  .url('URL da foto inválida.')
  .refine((url) => /^https?:\/\//i.test(url), 'URL da foto inválida.');

export type Endereco = z.infer<typeof enderecoSchema>;

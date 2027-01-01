// src/schemas/denuncias.ts
import { z } from 'zod';
import { paginacaoSchema } from '@/lib/paginacao';
import { SITUACOES_DENUNCIA } from '@/models/comum';
import { coordenadasSchema } from './comum';

export const DESCRICAO_DENUNCIA_MIN = 10;
export const DESCRICAO_DENUNCIA_MAX = 500;

export const REGEX_PROTOCOLO = /^REC-\d{4}-\d{5}$/;

export const criarDenunciaSchema = z.object({
  localizacao: z
    .unknown()
    .refine((valor) => valor !== undefined && valor !== null, {
      message: 'Informe a localização da ocorrência.',
    })
    .pipe(coordenadasSchema),
  fotoUrl: z
    .string({ error: 'A foto é obrigatória.' })
    .trim()
    .min(1, 'A foto é obrigatória.')
    .url('URL da foto inválida.'),
  descricao: z
    .string({ error: 'Informe a descrição.' })
    .trim()
    .min(
      DESCRICAO_DENUNCIA_MIN,
      `Descreva a ocorrência com ao menos ${DESCRICAO_DENUNCIA_MIN} caracteres.`,
    )
    .max(DESCRICAO_DENUNCIA_MAX, `A descrição pode ter até ${DESCRICAO_DENUNCIA_MAX} caracteres.`),
});

export const protocoloDenunciaSchema = z.object({
  protocolo: z.string().regex(REGEX_PROTOCOLO, 'Protocolo inválido.'),
});

export const situacaoDenunciaSchema = z.enum(SITUACOES_DENUNCIA, {
  error: 'Situação inválida.',
});

const fotoHttpsSchema = z.preprocess(
  (valor) => (typeof valor === 'string' && valor.trim() === '' ? undefined : valor),
  z
    .string({ error: 'URL da foto inválida.' })
    .trim()
    .max(2048, 'URL da foto inválida.')
    .url('URL da foto inválida.')
    .refine((url) => url.toLowerCase().startsWith('https://'), 'A URL da foto deve usar https.')
    .optional(),
);

export const atualizarDenunciaSchema = z
  .object({
    situacao: situacaoDenunciaSchema,
    fotoUrl: fotoHttpsSchema,
  })
  .strict();

export const listarDenunciasGestorSchema = paginacaoSchema.extend({
  situacao: situacaoDenunciaSchema.optional(),
});

export type CriarDenunciaEntrada = z.infer<typeof criarDenunciaSchema>;
export type AtualizarDenunciaEntrada = z.infer<typeof atualizarDenunciaSchema>;
export type ListarDenunciasGestorEntrada = z.infer<typeof listarDenunciasGestorSchema>;

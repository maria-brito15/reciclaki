// src/schemas/sugestoes.ts
import { z } from 'zod';
import { paginacaoSchema } from '@/lib/paginacao';
import { coordenadasSchema, objectIdSchema, urlFotoSchema } from './comum';

export const criarSugestaoSchema = z.object({
  localizacao: coordenadasSchema,
  fotoUrl: z
    .string({ error: 'A foto é obrigatória.' })
    .min(1, 'A foto é obrigatória.')
    .pipe(urlFotoSchema),
  descricao: z
    .string({ error: 'Informe a descrição.' })
    .trim()
    .min(10, 'Descreva a sugestão com ao menos 10 caracteres.')
    .max(500, 'A descrição pode ter até 500 caracteres.'),
});

export const listarSugestoesQuerySchema = paginacaoSchema
  .extend({
    lat: z.coerce
      .number({ error: 'Latitude inválida.' })
      .min(-90, 'Latitude inválida.')
      .max(90, 'Latitude inválida.')
      .optional(),
    lng: z.coerce
      .number({ error: 'Longitude inválida.' })
      .min(-180, 'Longitude inválida.')
      .max(180, 'Longitude inválida.')
      .optional(),
    raio: z.coerce.number({ error: 'Raio inválido.' }).positive('Raio inválido.').optional(),
  })
  .superRefine((filtro, ctx) => {
    if (filtro.lat !== undefined && filtro.lng === undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['lng'],
        message: 'Informe a longitude junto com a latitude.',
      });
    }
    if (filtro.lng !== undefined && filtro.lat === undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['lat'],
        message: 'Informe a latitude junto com a longitude.',
      });
    }
  });

export type CriarSugestaoEntrada = z.infer<typeof criarSugestaoSchema>;
export type ListarSugestoesFiltro = z.infer<typeof listarSugestoesQuerySchema>;

export const DECISOES_SUGESTAO = ['APROVADA', 'REJEITADA'] as const;

export const moderarSugestaoSchema = z.object({
  decisao: z.enum(DECISOES_SUGESTAO, {
    error: 'A decisão deve ser APROVADA ou REJEITADA.',
  }),
});

export type ModerarSugestaoEntrada = z.infer<typeof moderarSugestaoSchema>;

export const idSugestaoSchema = z.object({ id: objectIdSchema });

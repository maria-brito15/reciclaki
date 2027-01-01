// src/schemas/descartes.ts
import { z } from 'zod';
import { idObrigatorio, pesoKgSchema, urlFotoSchema } from './comum';

export const itemDescarteSchema = z.object({
  tipoMaterialId: idObrigatorio('Escolha o material.'),
  pesoKg: pesoKgSchema,
  unidades: z
    .number({ error: 'As unidades devem ser um número.' })
    .int('As unidades devem ser um número inteiro.')
    .positive('As unidades devem ser maiores que 0.')
    .optional(),
});

export const registrarDescarteSchema = z.object({
  pontoColetaId: idObrigatorio('Escolha o ponto de coleta.'),
  itens: z
    .array(itemDescarteSchema, { error: 'Informe ao menos um item.' })
    .min(1, 'Informe ao menos um item.')
    .superRefine((itens, ctx) => {
      const vistos = new Set<string>();

      itens.forEach((item, indice) => {
        if (vistos.has(item.tipoMaterialId)) {
          ctx.addIssue({
            code: 'custom',
            path: [indice, 'tipoMaterialId'],
            message: 'Este material já foi informado em outro item.',
          });
        }
        vistos.add(item.tipoMaterialId);
      });
    }),
  observacoes: z.string().trim().max(500, 'Use no máximo 500 caracteres.').optional(),
  fotoComprovanteUrl: urlFotoSchema.optional(),
});

export type ItemDescarteEntrada = z.infer<typeof itemDescarteSchema>;
export type RegistrarDescarteEntrada = z.infer<typeof registrarDescarteSchema>;

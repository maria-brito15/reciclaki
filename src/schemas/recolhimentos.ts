// src/schemas/recolhimentos.ts
import { z } from 'zod';
import { paginacaoSchema } from '@/lib/paginacao';
import { idObrigatorio, objectIdSchema, obrigatorio, pesoKgSchema } from './comum';

export const itemRecolhimentoSchema = z.object({
  tipoMaterialId: idObrigatorio('Escolha o material.'),
  pesoKg: z
    .number({ error: obrigatorio('Informe o peso.', 'Informe o peso em kg.') })
    .positive('O peso deve ser maior que 0.'),
});

export const criarRecolhimentoSchema = z.object({
  pontoColetaId: idObrigatorio('Escolha o ponto de coleta.'),
  organizacaoId: idObrigatorio('Escolha a organização.'),
  itens: z
    .array(itemRecolhimentoSchema)
    .min(1, 'Informe ao menos um material.')
    .superRefine((itens, ctx) => {
      const vistos = new Set<string>();

      itens.forEach((item, indice) => {
        if (item.tipoMaterialId && vistos.has(item.tipoMaterialId)) {
          ctx.addIssue({
            code: 'custom',
            path: [indice, 'tipoMaterialId'],
            message: 'Material repetido. Some os pesos em um único item.',
          });
        }
        vistos.add(item.tipoMaterialId);
      });
    }),

  pesoTotalKg: pesoKgSchema.optional(),
  placaVeiculo: z.string().trim().max(10, 'A placa deve ter no máximo 10 caracteres.').optional(),
  nomeResponsavel: z
    .string()
    .trim()
    .max(120, 'O nome deve ter no máximo 120 caracteres.')
    .optional(),
});

export const listarRecolhimentosSchema = paginacaoSchema.extend({
  pontoColetaId: objectIdSchema.optional(),
  organizacaoId: objectIdSchema.optional(),
  de: z.coerce.date({ error: 'Data inicial inválida.' }).optional(),
  ate: z.coerce.date({ error: 'Data final inválida.' }).optional(),
});

export const ocupacaoQuerySchema = z.object({
  pontoColetaId: objectIdSchema.optional(),
  somenteAlerta: z
    .enum(['true', 'false'])
    .transform((valor) => valor === 'true')
    .optional(),
});

export type ItemRecolhimentoEntrada = z.infer<typeof itemRecolhimentoSchema>;
export type CriarRecolhimentoEntrada = z.infer<typeof criarRecolhimentoSchema>;
export type ListarRecolhimentosEntrada = z.infer<typeof listarRecolhimentosSchema>;
export type OcupacaoQuery = z.infer<typeof ocupacaoQuerySchema>;

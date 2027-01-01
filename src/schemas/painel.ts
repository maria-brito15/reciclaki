// src/schemas/painel.ts
import { z } from 'zod';

export const painelSchema = z.object({
  pontosAtivos: z.number().int().nonnegative(),
  denunciasResolvidas: z.number().int().nonnegative(),

  descartes: z.object({
    totalKg: z.number().nonnegative(),
    porPerfil: z.object({
      CIDADAO: z.number().nonnegative(),
      CATADOR: z.number().nonnegative(),
    }),
  }),

  recolhimentos: z.object({ totalKg: z.number().nonnegative() }),

  atualizadoEm: z.string().datetime(),
});

export type Painel = z.infer<typeof painelSchema>;

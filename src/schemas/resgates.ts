// src/schemas/resgates.ts
import { z } from 'zod';
import { objectIdSchema } from './comum';

export const resgatarSchema = z
  .object({
    recompensaId: objectIdSchema,
  })
  .strict();

export type ResgatarEntrada = z.infer<typeof resgatarSchema>;

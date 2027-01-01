// src/schemas/busca.ts
import { z } from 'zod';

function coordenada(nome: string, limite: number) {
  const mensagem = `${nome} inválida.`;

  return z.coerce
    .number({ error: mensagem })
    .min(-limite, mensagem)
    .max(limite, mensagem)
    .optional();
}

export const buscaPorMaterialSchema = z
  .object({
    material: z
      .string({ error: 'Informe o material.' })
      .trim()
      .min(1, 'Informe o material.')
      .max(100, 'O material deve ter no máximo 100 caracteres.'),
    lat: coordenada('Latitude', 90),
    lng: coordenada('Longitude', 180),
  })
  .refine((entrada) => (entrada.lat === undefined) === (entrada.lng === undefined), {
    message: 'Informe latitude e longitude juntas.',
    path: ['lat'],
  });

export type BuscaPorMaterialEntrada = z.infer<typeof buscaPorMaterialSchema>;

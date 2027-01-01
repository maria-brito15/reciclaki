// src/app/api/pontos/busca/route.ts
import { lerQuery, rotaPublica } from '@/lib/api-handler';
import { buscaPorMaterialSchema } from '@/schemas/busca';
import { buscaPorMaterial } from '@/services/busca';

export const runtime = 'nodejs';

export const GET = rotaPublica(async ({ req }) =>
  buscaPorMaterial(lerQuery(req, buscaPorMaterialSchema)),
);

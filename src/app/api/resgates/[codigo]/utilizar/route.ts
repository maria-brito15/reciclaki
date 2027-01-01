// src/app/api/resgates/[codigo]/utilizar/route.ts
import { rotaProtegida } from '@/lib/api-handler';
import { SOMENTE_GESTOR } from '@/lib/perfis';
import { marcarUtilizado } from '@/services/resgates';

export const runtime = 'nodejs';

export const PATCH = rotaProtegida<{ codigo: string }>(SOMENTE_GESTOR, async ({ params }) =>
  marcarUtilizado(params.codigo),
);

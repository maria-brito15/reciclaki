// src/app/api/gestor/resgates/[codigo]/route.ts
import { rotaProtegida } from '@/lib/api-handler';
import { SOMENTE_GESTOR } from '@/lib/perfis';
import { consultar } from '@/services/resgates';

export const runtime = 'nodejs';

export const GET = rotaProtegida<{ codigo: string }>(SOMENTE_GESTOR, async ({ params }) =>
  consultar(params.codigo),
);

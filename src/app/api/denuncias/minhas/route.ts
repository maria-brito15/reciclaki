// src/app/api/denuncias/minhas/route.ts
import { rotaProtegida } from '@/lib/api-handler';
import { TODOS_LOGADOS } from '@/lib/perfis';
import { listarMinhasDenuncias } from '@/services/denuncias';

export const runtime = 'nodejs';

export const GET = rotaProtegida(TODOS_LOGADOS, async ({ sessao }) =>
  listarMinhasDenuncias(sessao),
);

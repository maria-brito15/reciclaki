// src/app/api/sugestoes/[id]/route.ts
import { rotaProtegida } from '@/lib/api-handler';
import { TODOS_LOGADOS } from '@/lib/perfis';
import { buscarSugestao } from '@/services/sugestoes';

export const runtime = 'nodejs';

export const GET = rotaProtegida<{ id: string }>(TODOS_LOGADOS, async ({ params, sessao }) =>
  buscarSugestao(sessao.id, params.id),
);

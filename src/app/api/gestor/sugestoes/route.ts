// src/app/api/gestor/sugestoes/route.ts
import { rotaProtegida } from '@/lib/api-handler';
import { SOMENTE_GESTOR } from '@/lib/perfis';
import { listarSugestoesGestor } from '@/services/sugestoes';

export const runtime = 'nodejs';

export const GET = rotaProtegida(SOMENTE_GESTOR, async ({ sessao }) =>
  listarSugestoesGestor(sessao.id),
);

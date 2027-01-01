// src/app/api/gestor/sugestoes/[id]/route.ts
import { lerCorpo, rotaProtegida } from '@/lib/api-handler';
import { SOMENTE_GESTOR } from '@/lib/perfis';
import { moderarSugestaoSchema } from '@/schemas/sugestoes';
import { moderarSugestao } from '@/services/sugestoes';

export const runtime = 'nodejs';

export const PATCH = rotaProtegida<{ id: string }>(
  SOMENTE_GESTOR,
  async ({ req, params, sessao }) =>
    moderarSugestao(sessao.id, params.id, await lerCorpo(req, moderarSugestaoSchema)),
);

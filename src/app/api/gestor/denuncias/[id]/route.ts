// src/app/api/gestor/denuncias/[id]/route.ts
import { lerCorpo, rotaProtegida } from '@/lib/api-handler';
import { SOMENTE_GESTOR } from '@/lib/perfis';
import { atualizarDenunciaSchema } from '@/schemas/denuncias';
import { atualizarDenuncia, obterDenunciaGestor } from '@/services/denuncias';

export const runtime = 'nodejs';

export const GET = rotaProtegida<{ id: string }>(SOMENTE_GESTOR, async ({ params }) =>
  obterDenunciaGestor(params.id),
);

export const PATCH = rotaProtegida<{ id: string }>(
  SOMENTE_GESTOR,
  async ({ req, params, sessao }) =>
    atualizarDenuncia(params.id, await lerCorpo(req, atualizarDenunciaSchema), sessao),
);

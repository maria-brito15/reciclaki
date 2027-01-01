// src/app/api/pontos/[id]/route.ts
import { lerCorpo, rotaProtegida, rotaPublica } from '@/lib/api-handler';
import { SOMENTE_GESTOR } from '@/lib/perfis';
import { editarPontoSchema } from '@/schemas/pontos';
import { editarPonto, obterPonto } from '@/services/pontos';

export const runtime = 'nodejs';

export const GET = rotaPublica<{ id: string }>(async ({ params, sessao }) =>
  obterPonto(params.id, { gestor: sessao?.perfil === 'GESTOR' }),
);

export const PATCH = rotaProtegida<{ id: string }>(SOMENTE_GESTOR, async ({ req, params }) =>
  editarPonto(params.id, await lerCorpo(req, editarPontoSchema)),
);

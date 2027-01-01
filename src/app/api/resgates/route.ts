// src/app/api/resgates/route.ts
import { criado, lerCorpo, rotaProtegida } from '@/lib/api-handler';
import { PARTICIPANTES } from '@/lib/perfis';
import { resgatarSchema } from '@/schemas/resgates';
import { resgatar } from '@/services/resgates';

export const runtime = 'nodejs';

export const POST = rotaProtegida(PARTICIPANTES, async ({ req, sessao }) => {
  const entrada = await lerCorpo(req, resgatarSchema);

  return criado(await resgatar(sessao, entrada));
});

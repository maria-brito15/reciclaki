// src/app/api/descartes/catador/route.ts
import { criado, lerCorpo, rotaProtegida } from '@/lib/api-handler';
import { SOMENTE_CATADOR } from '@/lib/perfis';
import { registrarDescarteSchema } from '@/schemas/descartes';
import { registrarDescarte } from '@/services/descartes';

export const runtime = 'nodejs';

export const POST = rotaProtegida(SOMENTE_CATADOR, async ({ req, sessao }) => {
  const entrada = await lerCorpo(req, registrarDescarteSchema);

  return criado(await registrarDescarte(sessao, entrada, { perfis: SOMENTE_CATADOR }));
});

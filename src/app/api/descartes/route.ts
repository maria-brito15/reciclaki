// src/app/api/descartes/route.ts
import { criado, lerCorpo, rotaProtegida } from '@/lib/api-handler';
import { PARTICIPANTES } from '@/lib/perfis';
import { registrarDescarteSchema } from '@/schemas/descartes';
import { registrarDescarte } from '@/services/descartes';

export const runtime = 'nodejs';

export const POST = rotaProtegida(PARTICIPANTES, async ({ req, sessao }) => {
  const entrada = await lerCorpo(req, registrarDescarteSchema);

  return criado(await registrarDescarte(sessao, entrada));
});

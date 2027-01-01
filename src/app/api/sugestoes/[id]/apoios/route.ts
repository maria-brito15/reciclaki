// src/app/api/sugestoes/[id]/apoios/route.ts
import { rotaProtegida } from '@/lib/api-handler';
import { erro } from '@/lib/erros';
import { PARTICIPANTES } from '@/lib/perfis';
import { idSugestaoSchema } from '@/schemas/sugestoes';
import { apoiarSugestao } from '@/services/sugestoes';

export const runtime = 'nodejs';

export const POST = rotaProtegida<{ id: string }>(PARTICIPANTES, async ({ params, sessao }) => {
  const parsed = idSugestaoSchema.safeParse(params);

  if (!parsed.success) throw erro('NAO_ENCONTRADO', 'Sugestão não encontrada.');

  return apoiarSugestao(sessao, parsed.data.id);
});

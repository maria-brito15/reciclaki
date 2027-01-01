// src/app/api/sugestoes/route.ts
import { criado, lerCorpo, lerQuery, rotaProtegida } from '@/lib/api-handler';
import { PARTICIPANTES, TODOS_LOGADOS } from '@/lib/perfis';
import { criarSugestaoSchema, listarSugestoesQuerySchema } from '@/schemas/sugestoes';
import { criarSugestao, listarSugestoes } from '@/services/sugestoes';

export const runtime = 'nodejs';

export const POST = rotaProtegida(PARTICIPANTES, async ({ req, sessao }) => {
  const entrada = await lerCorpo(req, criarSugestaoSchema);

  return criado(await criarSugestao(sessao, entrada));
});

export const GET = rotaProtegida(TODOS_LOGADOS, async ({ req, sessao }) => {
  const filtro = lerQuery(req, listarSugestoesQuerySchema);

  return listarSugestoes(sessao.id, filtro);
});

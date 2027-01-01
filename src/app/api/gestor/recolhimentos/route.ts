// src/app/api/gestor/recolhimentos/route.ts
import { criado, lerCorpo, lerQuery, rotaProtegida } from '@/lib/api-handler';
import { SOMENTE_GESTOR } from '@/lib/perfis';
import { criarRecolhimentoSchema, listarRecolhimentosSchema } from '@/schemas/recolhimentos';
import {
  listarRecolhimentos,
  registrarRecolhimento,
  resumoMovimentacao,
} from '@/services/recolhimentos';
import type { ListaRecolhimentos } from '@/types/api';

export const runtime = 'nodejs';

export const GET = rotaProtegida(SOMENTE_GESTOR, async ({ req }): Promise<ListaRecolhimentos> => {
  const filtro = lerQuery(req, listarRecolhimentosSchema);
  const [pagina, resumo] = await Promise.all([listarRecolhimentos(filtro), resumoMovimentacao()]);

  return { ...pagina, resumo };
});

export const POST = rotaProtegida(SOMENTE_GESTOR, async ({ req }) => {
  const entrada = await lerCorpo(req, criarRecolhimentoSchema);

  return criado(await registrarRecolhimento(entrada));
});

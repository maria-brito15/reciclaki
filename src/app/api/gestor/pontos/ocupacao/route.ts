// src/app/api/gestor/pontos/ocupacao/route.ts
import { lerQuery, rotaProtegida } from '@/lib/api-handler';
import { SOMENTE_GESTOR } from '@/lib/perfis';
import { ocupacaoQuerySchema } from '@/schemas/recolhimentos';
import { listarOcupacao } from '@/services/ocupacao';

export const runtime = 'nodejs';

export const GET = rotaProtegida(SOMENTE_GESTOR, async ({ req }) =>
  listarOcupacao(lerQuery(req, ocupacaoQuerySchema)),
);

// src/app/api/descartes/meus/route.ts
import { lerQuery, rotaProtegida } from '@/lib/api-handler';
import { paginacaoSchema } from '@/lib/paginacao';
import { PARTICIPANTES } from '@/lib/perfis';
import { listarMeusDescartes } from '@/services/descartes';

export const runtime = 'nodejs';

export const GET = rotaProtegida(PARTICIPANTES, async ({ req, sessao }) =>
  listarMeusDescartes(sessao.id, lerQuery(req, paginacaoSchema)),
);

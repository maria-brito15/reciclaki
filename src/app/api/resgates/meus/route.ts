// src/app/api/resgates/meus/route.ts
import { rotaProtegida } from '@/lib/api-handler';
import { PARTICIPANTES } from '@/lib/perfis';
import { listarMeusResgates } from '@/services/resgates';

export const runtime = 'nodejs';

export const GET = rotaProtegida(PARTICIPANTES, async ({ sessao }) => listarMeusResgates(sessao));

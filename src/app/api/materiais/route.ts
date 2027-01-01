// src/app/api/materiais/route.ts
import { rotaPublica } from '@/lib/api-handler';
import { listarMateriais } from '@/services/pontos';

export const runtime = 'nodejs';

export const GET = rotaPublica(async () => listarMateriais());

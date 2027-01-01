// src/app/api/recompensas/route.ts
import { rotaPublica } from '@/lib/api-handler';
import { listarRecompensas } from '@/services/resgates';

export const runtime = 'nodejs';

export const GET = rotaPublica(async () => listarRecompensas());

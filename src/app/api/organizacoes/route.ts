// src/app/api/organizacoes/route.ts
import { ok, rotaPublica } from '@/lib/api-handler';
import { listarOrganizacoes } from '@/services/organizacoes';

export const GET = rotaPublica(async () => ok(await listarOrganizacoes()));

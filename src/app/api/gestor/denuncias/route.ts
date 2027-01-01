// src/app/api/gestor/denuncias/route.ts
import { lerQuery, rotaProtegida } from '@/lib/api-handler';
import { SOMENTE_GESTOR } from '@/lib/perfis';
import { listarDenunciasGestorSchema } from '@/schemas/denuncias';
import { listarDenunciasGestor } from '@/services/denuncias';

export const runtime = 'nodejs';

export const GET = rotaProtegida(SOMENTE_GESTOR, async ({ req }) =>
  listarDenunciasGestor(lerQuery(req, listarDenunciasGestorSchema)),
);

// src/app/api/pontos/route.ts
import { criado, lerCorpo, lerQuery, rotaProtegida, rotaPublica } from '@/lib/api-handler';
import { SOMENTE_GESTOR } from '@/lib/perfis';
import { criarPontoSchema, listarPontosQuerySchema } from '@/schemas/pontos';
import { criarPonto, listarPontos } from '@/services/pontos';

export const runtime = 'nodejs';

export const GET = rotaPublica(async ({ req, sessao }) =>
  listarPontos(lerQuery(req, listarPontosQuerySchema), { gestor: sessao?.perfil === 'GESTOR' }),
);

export const POST = rotaProtegida(SOMENTE_GESTOR, async ({ req }) =>
  criado(await criarPonto(await lerCorpo(req, criarPontoSchema))),
);

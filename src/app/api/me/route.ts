// src/app/api/me/route.ts
import { lerCorpo, ok, rotaProtegida } from '@/lib/api-handler';
import { usuarioPublico } from '@/lib/dto';
import { TODOS_LOGADOS } from '@/lib/perfis';
import { atualizarMeSchema } from '@/schemas/auth';
import { atualizarPerfil, obterUsuario } from '@/services/usuarios';

export const GET = rotaProtegida(TODOS_LOGADOS, async ({ sessao }) =>
  ok(usuarioPublico(await obterUsuario(sessao))),
);

export const PATCH = rotaProtegida(TODOS_LOGADOS, async ({ req, sessao }) =>
  ok(usuarioPublico(await atualizarPerfil(sessao, await lerCorpo(req, atualizarMeSchema)))),
);

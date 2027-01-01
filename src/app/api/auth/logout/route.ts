// src/app/api/auth/logout/route.ts
import { rotaProtegida, semConteudo } from '@/lib/api-handler';
import { cookieDeLogout } from '@/lib/auth';
import { TODOS_LOGADOS } from '@/lib/perfis';

export const POST = rotaProtegida(TODOS_LOGADOS, async () => {
  const resposta = semConteudo();

  resposta.headers.append('Set-Cookie', cookieDeLogout());

  return resposta;
});

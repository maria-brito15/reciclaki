// src/app/api/auth/login/route.ts
import { lerCorpo, ok, rotaPublica } from '@/lib/api-handler';
import { cookieDeSessao, criarToken } from '@/lib/auth';
import { usuarioPublico } from '@/lib/dto';
import { ehErroApp } from '@/lib/erros';
import {
  exigirTentativaDisponivel,
  ipDaRequisicao,
  limparFalhas,
  registrarFalha,
} from '@/lib/limite-tentativas';
import { loginSchema } from '@/schemas/auth';
import { autenticar } from '@/services/autenticacao';

export const POST = rotaPublica(async ({ req }) => {
  const entrada = await lerCorpo(req, loginSchema);
  const chave = `${entrada.email}|${ipDaRequisicao(req)}`;

  exigirTentativaDisponivel(chave);

  const usuario = await autenticar(entrada).catch((e: unknown) => {
    if (ehErroApp(e) && e.codigo === 'CREDENCIAIS_INVALIDAS') registrarFalha(chave);
    throw e;
  });

  limparFalhas(chave);

  const resposta = ok(usuarioPublico(usuario));

  resposta.headers.append(
    'Set-Cookie',
    cookieDeSessao(await criarToken({ id: String(usuario._id), perfil: usuario.perfil })),
  );

  return resposta;
});

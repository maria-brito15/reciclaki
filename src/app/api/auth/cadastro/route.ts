// src/app/api/auth/cadastro/route.ts
import { criado, lerCorpo, rotaPublica } from '@/lib/api-handler';
import { cookieDeSessao, criarToken } from '@/lib/auth';
import { usuarioPublico } from '@/lib/dto';
import { cadastroSchema } from '@/schemas/auth';
import { cadastrar } from '@/services/autenticacao';

export const POST = rotaPublica(async ({ req }) => {
  const usuario = await cadastrar(await lerCorpo(req, cadastroSchema));
  const resposta = criado(usuarioPublico(usuario));

  resposta.headers.append(
    'Set-Cookie',
    cookieDeSessao(await criarToken({ id: String(usuario._id), perfil: usuario.perfil })),
  );

  return resposta;
});

// src/app/api/upload/route.ts
import { rotaProtegida } from '@/lib/api-handler';
import { erro } from '@/lib/erros';
import { TODOS_LOGADOS } from '@/lib/perfis';
import { enviarFoto } from '@/lib/upload';

export const runtime = 'nodejs';

export const POST = rotaProtegida(TODOS_LOGADOS, async ({ req }) => {
  const formulario = await req.formData().catch(() => null);
  const arquivo = formulario?.get('arquivo');

  if (!(arquivo instanceof File))
    throw erro('ARQUIVO_INVALIDO', 'Envie a imagem no campo "arquivo".');

  return { url: await enviarFoto(arquivo, new URL(req.url).origin) };
});

// src/app/api/painel/route.ts
import { NextResponse } from 'next/server';
import { respostaDeErro } from '@/lib/api-handler';
import { erro } from '@/lib/erros';
import { obterPainel } from '@/services/painel';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const dados = await obterPainel();

    return NextResponse.json(dados, {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=30',
      },
    });
  } catch (e) {
    console.error('Erro ao consultar painel:', e);

    return respostaDeErro(
      erro('ERRO_INTERNO', 'Não foi possível carregar o painel de transparência.'),
    );
  }
}

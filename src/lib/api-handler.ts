// src/lib/api-handler.ts
import { NextResponse } from 'next/server';
import { ZodError, type z } from 'zod';
import { exigir, sessaoOpcional, type Sessao } from './auth';
import { ErroApp, erro, ehErroApp } from './erros';
import type { Perfil } from './perfis';

export function ok<T>(dados: T, status = 200): NextResponse {
  return NextResponse.json(dados, { status });
}

export function criado<T>(dados: T): NextResponse {
  return NextResponse.json(dados, { status: 201 });
}

export function semConteudo(): NextResponse {
  return new NextResponse(null, { status: 204 });
}

export function respostaDeErro(e: ErroApp): NextResponse {
  return NextResponse.json(
    { erro: { codigo: e.codigo, mensagem: e.message, campos: e.campos } },
    { status: e.status },
  );
}

function camposDoZod(e: ZodError): Record<string, string> {
  const campos: Record<string, string> = {};

  for (const problema of e.issues) {
    const caminho = problema.path.join('.') || '_';

    campos[caminho] ??= problema.message;
  }

  return campos;
}

function erroDeValidacao(e: ZodError): ErroApp {
  return erro('VALIDACAO', 'Os dados enviados são inválidos.', camposDoZod(e));
}

export async function lerCorpo<T>(req: Request, schema: z.ZodType<T>): Promise<T> {
  let bruto: unknown;

  try {
    bruto = await req.json();
  } catch {
    throw erro('VALIDACAO', 'O corpo da requisição deve ser um JSON válido.');
  }

  const resultado = schema.safeParse(bruto);

  if (!resultado.success) throw erroDeValidacao(resultado.error);

  return resultado.data;
}

export function lerQuery<T>(req: Request, schema: z.ZodType<T>): T {
  const bruto: Record<string, string | string[]> = {};

  for (const chave of new URL(req.url).searchParams.keys()) {
    if (chave in bruto) continue;

    const valores = new URL(req.url).searchParams.getAll(chave);

    bruto[chave] = valores.length > 1 ? valores : valores[0]!;
  }

  const resultado = schema.safeParse(bruto);

  if (!resultado.success) throw erroDeValidacao(resultado.error);

  return resultado.data;
}

const METODOS_SEGUROS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function verificarOrigem(req: Request): void {
  if (METODOS_SEGUROS.has(req.method)) return;
  if (req.headers.get('sec-fetch-site') === 'cross-site')
    throw erro('SEM_PERMISSAO', 'Origem não permitida.');

  const origem = req.headers.get('origin');

  if (!origem) return;

  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  let hostDaOrigem: string;

  try {
    hostDaOrigem = new URL(origem).host;
  } catch {
    throw erro('SEM_PERMISSAO', 'Origem não permitida.');
  }
  if (host && hostDaOrigem !== host) throw erro('SEM_PERMISSAO', 'Origem não permitida.');
}

type ParamsDaRota = Record<string, string>;
type ContextoNext<P> = { params: Promise<P> };

export interface ContextoPublico<P extends ParamsDaRota = ParamsDaRota> {
  req: Request;
  params: P;

  sessao: Sessao | null;
}

export interface ContextoProtegido<P extends ParamsDaRota = ParamsDaRota> {
  req: Request;
  params: P;
  sessao: Sessao;
}

function paraResposta(resultado: unknown): Response {
  if (resultado instanceof Response) return resultado;
  if (resultado === undefined) return semConteudo();

  return ok(resultado);
}

function converterErro(e: unknown): Response {
  if (ehErroApp(e)) return respostaDeErro(e);
  if (e instanceof ZodError) return respostaDeErro(erroDeValidacao(e));
  console.error('[api] erro inesperado:', e);

  return respostaDeErro(erro('ERRO_INTERNO'));
}

async function executar<P extends ParamsDaRota>(
  req: Request,
  ctx: ContextoNext<P> | undefined,
  corpo: (params: P) => Promise<unknown>,
): Promise<Response> {
  try {
    verificarOrigem(req);

    const params = ctx ? await ctx.params : ({} as P);

    return paraResposta(await corpo(params));
  } catch (e) {
    return converterErro(e);
  }
}

export function rotaPublica<P extends ParamsDaRota = ParamsDaRota>(
  handler: (ctx: ContextoPublico<P>) => Promise<unknown>,
) {
  return (req: Request, ctx: ContextoNext<P>): Promise<Response> =>
    executar(req, ctx, async (params) =>
      handler({ req, params, sessao: await sessaoOpcional(req) }),
    );
}

export function rotaProtegida<P extends ParamsDaRota = ParamsDaRota>(
  perfis: readonly Perfil[],
  handler: (ctx: ContextoProtegido<P>) => Promise<unknown>,
) {
  return (req: Request, ctx: ContextoNext<P>): Promise<Response> =>
    executar(req, ctx, async (params) =>
      handler({ req, params, sessao: await exigir(req, perfis) }),
    );
}

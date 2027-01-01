// src/services/autenticacao.test.ts
import bcrypt from 'bcryptjs';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ehErroApp } from '@/lib/erros';
import { restheart } from '@/lib/restheart';
import { Organizacao, Usuario } from '@/models';
import type { CadastroEntrada } from '@/schemas/auth';
import { autenticar, cadastrar } from '@/services/autenticacao';
import { encerrarBanco, iniciarBanco, limparBanco } from '@/test/banco';
import { cpfValido, criarUsuario, SENHA_DE_TESTE } from '@/test/fabricas';

const AGORA = new Date('2026-06-15T12:00:00Z');

beforeAll(async () => {
  process.env.JWT_SECRET = 'segredo-de-teste-com-mais-de-32-caracteres';
  await iniciarBanco();
});
afterAll(encerrarBanco);
beforeEach(limparBanco);

function entrada(sobrescrever: Partial<CadastroEntrada> = {}): CadastroEntrada {
  return {
    nome: 'Maria da Silva',
    cpf: cpfValido(),
    email: `maria${Math.random().toString(36).slice(2)}@Teste.com`,
    senha: 'senha-segura-123',
    telefone: '31999990000',
    dataNascimento: '1990-05-10',
    perfil: 'CIDADAO',
    endereco: {
      logradouro: 'Rua A',
      numero: '10',
      bairro: 'Centro',
      cidade: 'Belo Horizonte',
      estado: 'MG',
      cep: '30110000',
    },
    ...sobrescrever,
  };
}

async function criarOrganizacao() {
  return Organizacao.create({
    tipoOrganizacao: 'COOPERATIVA',
    razaoSocial: 'Cooperativa Teste',
    cnpj: '11.222.333/0001-81',
    nomeContato: 'Contato',
    telefone: '31333344444',
    email: 'coop@teste.com',
    endereco: {
      logradouro: 'Rua B',
      numero: '1',
      bairro: 'Barreiro',
      cidade: 'Belo Horizonte',
      estado: 'MG',
      cep: '30000000',
    },
  });
}

async function total(): Promise<number> {
  return (await Usuario.listar()).length;
}

async function falha(promessa: Promise<unknown>) {
  try {
    await promessa;
  } catch (e) {
    if (ehErroApp(e)) return e;
    throw e;
  }
  throw new Error('Era esperado um erro de aplicação.');
}

describe('cadastro', () => {
  it('TC-01: cadastra CIDADAO com saldo 0, CPF mascarado, e-mail em minúsculas e senha em hash', async () => {
    const dados = entrada({ cpf: '52998224725', email: 'Cidadao@Teste.COM' });
    const usuario = await cadastrar(dados, { agora: () => AGORA });
    const [salvo] = await Usuario.listar();

    expect(usuario.perfil).toBe('CIDADAO');
    expect(salvo?.saldoPontos).toBe(0);
    expect(salvo?.cpf).toBe('529.982.247-25');
    expect(salvo?.email).toBe('cidadao@teste.com');
    expect(salvo?.senhaHash).toMatch(/^\$2[aby]\$10\$/);
    expect(salvo?.senhaHash).not.toBe(dados.senha);
    expect(await bcrypt.compare(dados.senha, salvo!.senhaHash)).toBe(true);
    expect(salvo?.criadoEm.getTime()).toBe(AGORA.getTime());
    expect(salvo?.organizacaoId).toBeUndefined();
  });

  it('TC-02: cadastra CATADOR com organização existente', async () => {
    const organizacao = await criarOrganizacao();
    const usuario = await cadastrar(
      entrada({ perfil: 'CATADOR', organizacaoId: organizacao._id.toString() }),
    );
    const [salvo] = await Usuario.listar();

    expect(usuario.perfil).toBe('CATADOR');
    expect(String(salvo?.organizacaoId)).toBe(organizacao._id.toString());
    expect(salvo?.saldoPontos).toBe(0);
  });

  it('TC-03: recusa CPF com dígito verificador inválido', async () => {
    const e = await falha(cadastrar(entrada({ cpf: '529.982.247-24' })));

    expect(e.codigo).toBe('CPF_INVALIDO');
    expect(e.campos.cpf).toBeTruthy();
    expect(await total()).toBe(0);
  });

  it('TC-04: recusa menor de 18 anos com relógio fixo', async () => {
    const e = await falha(
      cadastrar(entrada({ dataNascimento: '2012-01-01' }), { agora: () => AGORA }),
    );

    expect(e.codigo).toBe('MENOR_DE_IDADE');
    expect(e.campos.dataNascimento).toBeTruthy();
    expect(await total()).toBe(0);
  });

  it('TC-05: recusa quem faz 18 anos amanhã', async () => {
    const e = await falha(
      cadastrar(entrada({ dataNascimento: '2008-06-16' }), { agora: () => AGORA }),
    );

    expect(e.codigo).toBe('MENOR_DE_IDADE');
    expect(await total()).toBe(0);
  });

  it('TC-06: aceita quem faz 18 anos hoje', async () => {
    await cadastrar(entrada({ dataNascimento: '2008-06-15' }), { agora: () => AGORA });

    expect(await total()).toBe(1);
  });

  it('TC-07: data impossível é VALIDACAO', async () => {
    const e = await falha(cadastrar(entrada({ dataNascimento: '2000-02-31' })));

    expect(e.codigo).toBe('VALIDACAO');
    expect(e.campos.dataNascimento).toBeTruthy();
    expect(await total()).toBe(0);
  });

  it('TC-08: recusa CPF duplicado com e sem máscara', async () => {
    const cpf = cpfValido();

    await cadastrar(entrada({ cpf }));

    const semMascara = await falha(cadastrar(entrada({ cpf })));
    const comMascara = await falha(
      cadastrar(
        entrada({
          cpf: `${cpf.slice(0, 3)}.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-${cpf.slice(9)}`,
        }),
      ),
    );

    expect(semMascara.codigo).toBe('CPF_DUPLICADO');
    expect(comMascara.codigo).toBe('CPF_DUPLICADO');
    expect(comMascara.campos.cpf).toBeTruthy();
    expect(await total()).toBe(1);
  });

  it('TC-09: recusa e-mail duplicado sem diferenciar maiúsculas', async () => {
    await cadastrar(entrada({ email: 'duplo@teste.com' }));

    const e = await falha(cadastrar(entrada({ email: 'DUPLO@Teste.com' })));

    expect(e.codigo).toBe('EMAIL_DUPLICADO');
    expect(e.campos.email).toBeTruthy();
    expect(await total()).toBe(1);
  });

  it('TC-10: dois cadastros simultâneos com o mesmo CPF gravam só um', async () => {
    const cpf = cpfValido();
    const resultados = await Promise.allSettled([
      cadastrar(entrada({ cpf })),
      cadastrar(entrada({ cpf })),
    ]);
    const sucessos = resultados.filter((r) => r.status === 'fulfilled');
    const falhas = resultados.filter((r) => r.status === 'rejected');

    expect(sucessos).toHaveLength(1);
    expect(falhas).toHaveLength(1);
    expect((falhas[0] as PromiseRejectedResult).reason).toMatchObject({ codigo: 'CPF_DUPLICADO' });
    expect(await total()).toBe(1);
  });

  it('TC-11: recusa GESTOR no cadastro público sem gravar nada', async () => {
    const e = await falha(cadastrar(entrada({ perfil: 'GESTOR' })));

    expect(e.codigo).toBe('PERFIL_NAO_PERMITIDO');
    expect(e.status).toBe(403);
    expect(await total()).toBe(0);
  });

  it('TC-12: organização inexistente é VALIDACAO em organizacaoId', async () => {
    const e = await falha(
      cadastrar(entrada({ perfil: 'CATADOR', organizacaoId: '665f0000000000000000ffff' })),
    );

    expect(e.codigo).toBe('VALIDACAO');
    expect(e.campos.organizacaoId).toBeTruthy();
    expect(await total()).toBe(0);
  });

  it('TC-13: CIDADAO com organização é VALIDACAO em organizacaoId', async () => {
    const organizacao = await criarOrganizacao();
    const e = await falha(
      cadastrar(entrada({ perfil: 'CIDADAO', organizacaoId: organizacao._id.toString() })),
    );

    expect(e.codigo).toBe('VALIDACAO');
    expect(e.campos.organizacaoId).toBeTruthy();
    expect(await total()).toBe(0);
  });
});

describe('login', () => {
  it('TC-14: entra com e-mail e senha corretos', async () => {
    const criado = await criarUsuario({ email: 'login@teste.com' });
    const usuario = await autenticar({ email: 'login@teste.com', senha: SENHA_DE_TESTE });

    expect(String(usuario._id)).toBe(String(criado._id));
  });

  it('TC-15: e-mail inexistente e senha errada dão o mesmo erro', async () => {
    await criarUsuario({ email: 'existe@teste.com' });

    const inexistente = await falha(
      autenticar({ email: 'nao@teste.com', senha: 'qualquer-coisa' }),
    );
    const errada = await falha(autenticar({ email: 'existe@teste.com', senha: 'senha-errada-1' }));

    expect(inexistente.codigo).toBe('CREDENCIAIS_INVALIDAS');
    expect(errada.codigo).toBe('CREDENCIAIS_INVALIDAS');
    expect(inexistente.message).toBe(errada.message);
    expect(inexistente.campos).toEqual(errada.campos);
  });

  it('TC-16: e-mail com maiúsculas no login funciona', async () => {
    await criarUsuario({ email: 'caixa@teste.com' });

    const usuario = await autenticar({ email: 'CAIXA@Teste.com', senha: SENHA_DE_TESTE });

    expect(usuario.email).toBe('caixa@teste.com');
  });
});

describe('índice único', () => {
  it('os índices cpf_1 e email_1 existem na coleção de usuários', async () => {
    const { dados } = await restheart.requisitar<{ _id?: string }[]>(
      `/${process.env.RESTHEART_DATABASE}/usuarios/_indexes`,
    );

    expect(dados.map((i) => i._id)).toEqual(expect.arrayContaining(['cpf_1', 'email_1']));
  });
});

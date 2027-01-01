// src/services/usuarios.test.ts
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ehErroApp } from '@/lib/erros';
import { Organizacao, Usuario } from '@/models';
import { atualizarMeSchema } from '@/schemas/auth';
import { autenticar } from '@/services/autenticacao';
import { listarOrganizacoes } from '@/services/organizacoes';
import { atualizarPerfil, obterUsuario } from '@/services/usuarios';
import { encerrarBanco, iniciarBanco, limparBanco } from '@/test/banco';
import { criarUsuario, SENHA_DE_TESTE } from '@/test/fabricas';

beforeAll(async () => {
  process.env.JWT_SECRET = 'segredo-de-teste-com-mais-de-32-caracteres';
  await iniciarBanco();
});
afterAll(encerrarBanco);
beforeEach(limparBanco);

const ENDERECO = {
  logradouro: 'Avenida Nova',
  numero: '500',
  complemento: 'Apto 2',
  bairro: 'Savassi',
  cidade: 'Belo Horizonte',
  estado: 'MG',
  cep: '30140000',
};

describe('perfil', () => {
  it('TC-17: obterUsuario devolve o próprio usuário com saldo', async () => {
    const criado = await criarUsuario({ saldoPontos: 12 });
    const usuario = await obterUsuario({ id: String(criado._id), perfil: 'CIDADAO' });

    expect(String(usuario._id)).toBe(String(criado._id));
    expect(usuario.saldoPontos).toBe(12);
    expect(usuario.criadoEm).toBeInstanceOf(Date);
  });

  it('TC-18: usuário inexistente ou id malformado dá NAO_AUTENTICADO', async () => {
    for (const id of ['665f0000000000000000ffff', 'nao-e-um-id']) {
      const promessa = obterUsuario({ id, perfil: 'CIDADAO' });

      await expect(promessa).rejects.toSatisfy(
        (e) => ehErroApp(e) && e.codigo === 'NAO_AUTENTICADO',
      );
    }
  });

  it('TC-19: atualizarPerfil muda nome, telefone e endereço', async () => {
    const criado = await criarUsuario();
    const atualizado = await atualizarPerfil(
      { id: String(criado._id), perfil: 'CIDADAO' },
      { nome: 'Novo Nome', telefone: '31988887777', endereco: ENDERECO },
    );
    const salvo = await obterUsuario({ id: String(criado._id), perfil: 'CIDADAO' });

    expect(atualizado.nome).toBe('Novo Nome');
    expect(salvo.telefone).toBe('31988887777');
    expect(salvo.endereco).toMatchObject(ENDERECO);
    expect(salvo.cpf).toBe(criado.cpf);
    expect(salvo.email).toBe(criado.email);
  });

  it('TC-20: nova senha permite login com ela e não com a antiga', async () => {
    const criado = await criarUsuario();
    const sessao = { id: String(criado._id), perfil: 'CIDADAO' as const };

    await atualizarPerfil(sessao, { senha: 'outra-senha-456', senhaAtual: SENHA_DE_TESTE });

    expect((await autenticar({ email: criado.email, senha: 'outra-senha-456' })).email).toBe(
      criado.email,
    );
    await expect(autenticar({ email: criado.email, senha: SENHA_DE_TESTE })).rejects.toMatchObject({
      codigo: 'CREDENCIAIS_INVALIDAS',
    });
  });

  it.each([undefined, 'senha-errada-1'])(
    'trocar a senha com senha atual %s é recusado e a antiga continua valendo',
    async (senhaAtual) => {
      const criado = await criarUsuario();
      const sessao = { id: String(criado._id), perfil: 'CIDADAO' as const };

      await expect(
        atualizarPerfil(sessao, { senha: 'outra-senha-456', senhaAtual }),
      ).rejects.toMatchObject({ codigo: 'VALIDACAO', campos: { senhaAtual: expect.any(String) } });
      expect((await autenticar({ email: criado.email, senha: SENHA_DE_TESTE })).email).toBe(
        criado.email,
      );
    },
  );

  it('TC-21: perfil, cpf, saldoPontos, e-mail e outros campos são recusados', async () => {
    const criado = await criarUsuario();

    for (const campo of [
      { perfil: 'GESTOR' },
      { cpf: '111.111.111-11' },
      { saldoPontos: 9999 },
      { email: 'outro@teste.com' },
      { organizacaoId: '665f00000000000000000401' },
    ]) {
      expect(atualizarMeSchema.safeParse({ nome: 'Fulano de Tal', ...campo }).success).toBe(false);
    }

    const [salvo] = await Usuario.listar();

    expect(salvo?.perfil).toBe('CIDADAO');
    expect(salvo?.nome).toBe(criado.nome);
    expect(salvo?.saldoPontos).toBe(0);
  });

  it('TC-22: listarOrganizacoes devolve só id e razaoSocial, em ordem', async () => {
    const base = {
      tipoOrganizacao: 'COOPERATIVA' as const,
      nomeContato: 'Contato',
      telefone: '31333344444',
      email: 'coop@teste.com',
      endereco: ENDERECO,
    };

    await Organizacao.create({ ...base, razaoSocial: 'Zeta', cnpj: '11.222.333/0001-81' });
    await Organizacao.create({ ...base, razaoSocial: 'Alfa', cnpj: '22.333.444/0001-81' });

    const lista = await listarOrganizacoes();

    expect(lista.map((o) => o.razaoSocial)).toEqual(['Alfa', 'Zeta']);
    expect(lista.every((o) => Object.keys(o).sort().join() === 'id,razaoSocial')).toBe(true);
  });
});

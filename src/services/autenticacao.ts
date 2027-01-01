// src/services/autenticacao.ts
import bcrypt from 'bcryptjs';
import { erro, indiceDuplicado } from '@/lib/erros';
import { ehMaiorDeIdade, normalizarCpf, normalizarEmail, validarCpf } from '@/lib/documentos';
import { PERFIS_DE_CADASTRO, type Perfil } from '@/lib/perfis';
import { restheart, type Documento } from '@/lib/restheart';
import { ObjectId } from '@/models/comum';
import { Usuario, type IUsuario } from '@/models/usuarios';
import type { CadastroEntrada, LoginEntrada } from '@/schemas/auth';
import { paraUsuario } from './usuarios';

const HASH_FIXO = '$2a$10$ZDRB5tn4ufUe4amDVq9eRuOdiOkaNyrDt3IxyU9utuiv.hCVJ4m9.';

export interface DependenciasCadastro {
  agora?: () => Date;
}

function dataDeNascimento(texto: string): Date {
  const data = new Date(`${texto}T00:00:00Z`);

  if (Number.isNaN(data.getTime()) || data.toISOString().slice(0, 10) !== texto) {
    throw erro('VALIDACAO', 'Os dados enviados são inválidos.', {
      dataNascimento: 'Data de nascimento inválida.',
    });
  }

  return data;
}

async function existePor(campo: 'cpf' | 'email', valor: string): Promise<boolean> {
  const encontrados = await restheart.listarFiltrado('usuarios', {
    filtro: { [campo]: valor },
    limite: 1,
  });

  return encontrados.length > 0;
}

function erroOrganizacao(mensagem: string) {
  return erro('VALIDACAO', 'Os dados enviados são inválidos.', { organizacaoId: mensagem });
}

function erroCpfDuplicado() {
  return erro('CPF_DUPLICADO', undefined, { cpf: 'Já existe um cadastro com este CPF.' });
}

function erroEmailDuplicado() {
  return erro('EMAIL_DUPLICADO', undefined, { email: 'Já existe um cadastro com este e-mail.' });
}

export async function cadastrar(
  entrada: CadastroEntrada,
  { agora = () => new Date() }: DependenciasCadastro = {},
): Promise<IUsuario> {
  if (!(PERFIS_DE_CADASTRO as readonly Perfil[]).includes(entrada.perfil)) {
    throw erro('PERFIL_NAO_PERMITIDO', 'Este perfil não pode ser criado por cadastro público.');
  }

  if (!validarCpf(entrada.cpf)) {
    throw erro('CPF_INVALIDO', undefined, { cpf: 'CPF inválido.' });
  }

  const nascimento = dataDeNascimento(entrada.dataNascimento);

  if (!ehMaiorDeIdade(nascimento, agora())) {
    throw erro('MENOR_DE_IDADE', undefined, {
      dataNascimento: 'É preciso ter 18 anos ou mais.',
    });
  }

  const cpf = normalizarCpf(entrada.cpf);
  const email = normalizarEmail(entrada.email);

  if (entrada.organizacaoId !== undefined) {
    if (entrada.perfil !== 'CATADOR') {
      throw erroOrganizacao('Somente catadores podem informar organização.');
    }
    if (!/^[a-f\d]{24}$/i.test(entrada.organizacaoId)) {
      throw erroOrganizacao('Identificador inválido.');
    }
    if (!(await restheart.obter('organizacoes', entrada.organizacaoId))) {
      throw erroOrganizacao('Organização não encontrada.');
    }
  }

  if (await existePor('cpf', cpf)) throw erroCpfDuplicado();
  if (await existePor('email', email)) throw erroEmailDuplicado();

  const documento: Partial<IUsuario> = {
    perfil: entrada.perfil,
    nome: entrada.nome,
    cpf,
    email,
    senhaHash: await bcrypt.hash(entrada.senha, 10),
    telefone: entrada.telefone,
    dataNascimento: nascimento,
    saldoPontos: 0,
    ...(entrada.organizacaoId ? { organizacaoId: new ObjectId(entrada.organizacaoId) } : {}),
    endereco: entrada.endereco,
    criadoEm: agora(),
  };

  try {
    Usuario.validar(documento);
  } catch (e) {
    throw erro('VALIDACAO', e instanceof Error ? e.message : undefined);
  }

  try {
    return paraUsuario((await Usuario.create(documento)) as unknown as Documento);
  } catch (e) {
    const indice = indiceDuplicado(e);

    if (indice === 'cpf_1') throw erroCpfDuplicado();
    if (indice === 'email_1') throw erroEmailDuplicado();

    throw e;
  }
}

export async function autenticar(entrada: LoginEntrada): Promise<IUsuario> {
  const [documento] = await restheart.listarFiltrado('usuarios', {
    filtro: { email: normalizarEmail(entrada.email) },
    limite: 1,
  });
  const senhaHash = typeof documento?.senhaHash === 'string' ? documento.senhaHash : null;
  const confere = await bcrypt.compare(entrada.senha, senhaHash ?? HASH_FIXO);

  if (!documento || !senhaHash || !confere) throw erro('CREDENCIAIS_INVALIDAS');

  return paraUsuario(documento);
}

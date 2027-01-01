// src/services/usuarios.ts
import bcrypt from 'bcryptjs';
import { erro } from '@/lib/erros';
import type { Sessao } from '@/lib/auth';
import { restheart, type Documento } from '@/lib/restheart';
import { ObjectId, validarEndereco, type IEndereco } from '@/models/comum';
import type { IUsuario } from '@/models/usuarios';
import type { AtualizarMeEntrada } from '@/schemas/auth';

export function paraData(valor: unknown): Date {
  return valor instanceof Date ? valor : new Date(String(valor));
}

export function paraUsuario(documento: Documento): IUsuario {
  const usuario = documento as unknown as IUsuario;

  return {
    ...usuario,
    _id: String(documento._id),
    dataNascimento: paraData(usuario.dataNascimento),
    criadoEm: paraData(usuario.criadoEm),
  };
}

function idDaSessao(sessao: Sessao): string {
  try {
    return new ObjectId(sessao.id).toString();
  } catch {
    throw erro('NAO_AUTENTICADO');
  }
}

export async function obterUsuario(sessao: Sessao): Promise<IUsuario> {
  const documento = await restheart.obter('usuarios', idDaSessao(sessao));

  if (!documento) throw erro('NAO_AUTENTICADO');

  return paraUsuario(documento);
}

export async function atualizarPerfil(
  sessao: Sessao,
  entrada: AtualizarMeEntrada,
): Promise<IUsuario> {
  const atual = await obterUsuario(sessao);
  const alteracoes: Record<string, unknown> = {};

  if (entrada.nome !== undefined) alteracoes.nome = entrada.nome;
  if (entrada.telefone !== undefined) alteracoes.telefone = entrada.telefone;

  if (entrada.endereco !== undefined) {
    try {
      validarEndereco(entrada.endereco as IEndereco);
    } catch (e) {
      throw erro('VALIDACAO', 'Os dados enviados são inválidos.', {
        endereco: e instanceof Error ? e.message : 'Endereço inválido.',
      });
    }
    alteracoes.endereco = entrada.endereco;
  }

  if (entrada.senha !== undefined) {
    // Uma sessão esquecida aberta não pode bastar para tomar a conta.
    if (!(await bcrypt.compare(entrada.senhaAtual ?? '', atual.senhaHash))) {
      throw erro('VALIDACAO', 'A senha atual está incorreta.', {
        senhaAtual: 'A senha atual está incorreta.',
      });
    }
    alteracoes.senhaHash = await bcrypt.hash(entrada.senha, 10);
  }
  if (Object.keys(alteracoes).length === 0) return atual;

  const atualizado = await restheart.atualizarPorId('usuarios', String(atual._id), alteracoes);

  if (!atualizado) throw erro('NAO_AUTENTICADO');

  return paraUsuario(atualizado);
}

// src/models/usuarios.ts
import { ModeloRestHeart, exigir, texto, numero } from './repository';
import { PERFIS, type Perfil } from '@/lib/perfis';
import { validarEndereco, type IEndereco, type Id } from './comum';
export interface IUsuario {
  _id: Id;
  perfil: Perfil;
  nome: string;
  cpf: string;
  email: string;
  senhaHash: string;
  telefone: string;
  dataNascimento: Date;
  saldoPontos: number;
  organizacaoId?: Id;
  endereco: IEndereco;
  criadoEm: Date;
}
export const Usuario = new ModeloRestHeart<IUsuario>('usuarios', (d) => {
  exigir((PERFIS as readonly string[]).includes(String(d.perfil)), 'Perfil inválido.');
  for (const c of ['nome', 'cpf', 'email', 'senhaHash', 'telefone'] as const)
    exigir(texto(d[c]), `${c} é obrigatório.`);
  exigir(
    d.dataNascimento instanceof Date || typeof d.dataNascimento === 'string',
    'dataNascimento é obrigatória.',
  );
  exigir(
    numero(d.saldoPontos ?? 0) && (d.saldoPontos ?? 0) >= 0 && Number.isInteger(d.saldoPontos ?? 0),
    'saldoPontos inválido.',
  );
  exigir(d.endereco, 'endereco é obrigatório.');
  validarEndereco(d.endereco);
  if (d.organizacaoId && d.perfil !== 'CATADOR')
    throw new Error('Somente CATADOR pode ter organização.');
});

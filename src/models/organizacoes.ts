// src/models/organizacoes.ts
import { ModeloRestHeart, exigir, texto } from './repository';
import {
  validarEndereco,
  type IEndereco,
  type Id,
  type TipoOrganizacao,
  TIPOS_ORGANIZACAO,
} from './comum';
export interface IOrganizacao {
  _id: Id;
  tipoOrganizacao: TipoOrganizacao;
  razaoSocial: string;
  cnpj: string;
  nomeContato: string;
  telefone: string;
  email: string;
  endereco: IEndereco;
  materiaisProcessadosIds: Id[];
}
export const Organizacao = new ModeloRestHeart<IOrganizacao>('organizacoes', (d) => {
  exigir(
    (TIPOS_ORGANIZACAO as readonly string[]).includes(String(d.tipoOrganizacao)),
    'Tipo de organização inválido.',
  );
  for (const c of ['razaoSocial', 'cnpj', 'nomeContato', 'telefone', 'email'] as const)
    exigir(texto(d[c]), `${c} é obrigatório.`);
  exigir(d.endereco, 'endereco é obrigatório.');
  validarEndereco(d.endereco);
});

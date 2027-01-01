// src/components/perfil/ResumoPerfil.tsx
import { LinkBotao } from '@/components/ui/link-botao';
import { formatarDataNascimento, formatarPontos } from '@/lib/formatadores';
import type { Usuario } from '@/types/api';

interface ResumoPerfilProps {
  usuario: Usuario;
  organizacaoNome?: string;
}

const ROTULO_PERFIL = { CIDADAO: 'Cidadão', CATADOR: 'Catador', GESTOR: 'Gestor' } as const;

export function ResumoPerfil({ usuario, organizacaoNome }: ResumoPerfilProps) {
  const { endereco } = usuario;

  return (
    <section aria-labelledby="titulo-resumo">
      <h2 id="titulo-resumo">Dados da conta</h2>
      {usuario.perfil !== 'GESTOR' ? (
        <div className="rk-saldo-card">
          <div>
            <span className="rk-saldo-card__rotulo">Seu saldo</span>
            <span className="rk-saldo-card__valor">
              {formatarPontos(usuario.saldoPontos)} <small>pontos</small>
            </span>
          </div>
          <LinkBotao variante="laranja" href="/recompensas">
            Resgatar recompensas
          </LinkBotao>
        </div>
      ) : null}
      <dl className="rk-dl">
        <dt>Perfil</dt>
        <dd>{ROTULO_PERFIL[usuario.perfil]}</dd>
        <dt>Nome</dt>
        <dd>{usuario.nome}</dd>
        <dt>E-mail</dt>
        <dd>{usuario.email}</dd>
        <dt>CPF</dt>
        <dd>{usuario.cpf}</dd>
        <dt>Data de nascimento</dt>
        <dd>{formatarDataNascimento(usuario.dataNascimento)}</dd>
        <dt>Telefone</dt>
        <dd>{usuario.telefone}</dd>
        <dt>Endereço</dt>
        <dd>
          {endereco.logradouro}, {endereco.numero}
          {endereco.complemento ? `, ${endereco.complemento}` : ''} - {endereco.bairro},{' '}
          {endereco.cidade}/{endereco.estado} - CEP {endereco.cep}
        </dd>
        {usuario.perfil === 'CATADOR' ? (
          <>
            <dt>Organização</dt>
            <dd>{usuario.organizacaoId ? (organizacaoNome ?? '...') : 'Autônomo'}</dd>
          </>
        ) : null}
      </dl>
    </section>
  );
}

// src/app/perfil/page.tsx
'use client';

import { EstadoCarregando } from '@/components/comum/EstadoCarregando';
import { EstadoErro } from '@/components/comum/EstadoErro';
import { PageHeader } from '@/components/ui/page-header';
import { FormularioPerfil } from '@/components/perfil/FormularioPerfil';
import { ResumoPerfil } from '@/components/perfil/ResumoPerfil';
import { useOrganizacoes } from '@/hooks/useOrganizacoes';
import { useMe } from '@/hooks/useMe';
import { mensagemDeErro } from '@/lib/fetcher';

export default function PaginaPerfil() {
  const { usuario, isPending, isError, error, refetch } = useMe();
  const organizacoes = useOrganizacoes();

  if (isPending) return <EstadoCarregando mensagem="Carregando seu perfil..." />;
  if (isError || !usuario) {
    return (
      <EstadoErro
        nivel={1}
        titulo="Não foi possível carregar seu perfil"
        mensagem={mensagemDeErro(error)}
        aoTentarDeNovo={() => void refetch()}
      />
    );
  }

  const organizacaoNome = organizacoes.data?.find(
    (o) => o.id === usuario.organizacaoId,
  )?.razaoSocial;

  return (
    <section>
      <PageHeader titulo="Meu perfil" descricao="Seus dados, seu saldo e as informações que você pode editar." />
      <ResumoPerfil usuario={usuario} organizacaoNome={organizacaoNome} />
      <FormularioPerfil key={usuario.id} usuario={usuario} />
    </section>
  );
}

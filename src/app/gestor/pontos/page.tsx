// src/app/gestor/pontos/page.tsx
'use client';

import { EstadoCarregando } from '@/components/comum/EstadoCarregando';
import { EstadoErro } from '@/components/comum/EstadoErro';
import { ListaPontos } from '@/components/pontos/ListaPontos';
import { usePontosDoGestor } from '@/hooks/usePontos';
import { LinkBotao } from '@/components/ui/link-botao';
import { PageHeader } from '@/components/ui/page-header';
import { mensagemDeErro } from '@/lib/fetcher';

export default function PaginaGestorPontos() {
  const { data, isPending, isError, error, refetch } = usePontosDoGestor();

  return (
    <section>
      <PageHeader
        titulo="Pontos de coleta"
        descricao="Todos os pontos, inclusive os inativos, com capacidade e peso acumulado."
        acoes={
          <LinkBotao variante="laranja" href="/gestor/pontos/novo">
            Novo ponto
          </LinkBotao>
        }
      />

      {isPending ? <EstadoCarregando mensagem="Carregando pontos..." /> : null}
      {isError ? (
        <EstadoErro
          mensagem={mensagemDeErro(error)}
          aoTentarDeNovo={() => void refetch()}
        />
      ) : null}
      {data ? (
        <ListaPontos
          pontos={data}
          mensagemVazia="Cadastre o primeiro ponto de coleta."
          acaoVazia={<LinkBotao variante="laranja" href="/gestor/pontos/novo">Novo ponto</LinkBotao>}
          acoes={(ponto) => <LinkBotao variante="contorno" href={`/gestor/pontos/${ponto.id}`}>Editar</LinkBotao>}
        />
      ) : null}
    </section>
  );
}

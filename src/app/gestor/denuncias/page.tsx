// src/app/gestor/denuncias/page.tsx
'use client';

import { Suspense } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { EstadoCarregando } from '@/components/comum/EstadoCarregando';
import { EstadoErro } from '@/components/comum/EstadoErro';
import { EstadoVazio } from '@/components/comum/EstadoVazio';
import { ROTULO_SITUACAO_DENUNCIA } from '@/components/denuncias/situacoes';
import { PageHeader } from '@/components/ui/page-header';
import { Paginacao } from '@/components/ui/paginacao';
import { TabelaDenuncias } from '@/components/gestor/TabelaDenuncias';
import { Select } from '@/components/ui/select';
import { useDenunciasGestor } from '@/hooks/useGestorDenuncias';
import { LIMITE_LISTA_DENUNCIAS, montarQueryRetorno } from '@/lib/denuncias-gestor';
import { ehApiErro, mensagemDeErro } from '@/lib/fetcher';
import type { SituacaoDenuncia } from '@/types/api';

const SITUACOES = Object.keys(ROTULO_SITUACAO_DENUNCIA) as SituacaoDenuncia[];

function lerSituacao(valor: string | null): SituacaoDenuncia | undefined {
  return SITUACOES.find((situacao) => situacao === valor);
}

function lerPagina(valor: string | null): number {
  const pagina = Number(valor);

  return Number.isInteger(pagina) && pagina >= 1 ? pagina : 1;
}

function ListaDenuncias() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const situacao = lerSituacao(params.get('situacao'));
  const pagina = lerPagina(params.get('pagina'));
  const { data, isPending, isError, error, refetch } = useDenunciasGestor({
    situacao,
    pagina,
    limite: LIMITE_LISTA_DENUNCIAS,
  });

  function navegar(novaSituacao: SituacaoDenuncia | undefined, novaPagina: number) {
    router.replace(`${pathname}${montarQueryRetorno(novaSituacao ?? null, novaPagina)}`);
  }

  function conteudo() {
    if (isPending) return <EstadoCarregando mensagem="Carregando denúncias..." />;
    if (isError) {
      if (ehApiErro(error) && error.status === 403) {
        return (
          <EstadoErro
            titulo="Acesso restrito"
            mensagem="Esta área é de acesso restrito a gestores."
          />
        );
      }

      return (
        <EstadoErro
          mensagem={mensagemDeErro(error)}
          aoTentarDeNovo={() => void refetch()}
        />
      );
    }
    if (data.itens.length === 0) {
      return (
        <EstadoVazio
          titulo="Nenhuma denúncia encontrada"
          mensagem={
            situacao
              ? 'Não há denúncias nesta situação. Escolha outro filtro para ver mais resultados.'
              : 'Quando os cidadãos registrarem denúncias, elas aparecem aqui.'
          }
        />
      );
    }

    return (
      <>
        <TabelaDenuncias
          denuncias={data.itens}
          retorno={montarQueryRetorno(situacao ?? null, pagina)}
        />
        <Paginacao
          pagina={data.pagina}
          limite={data.limite}
          total={data.total}
          aoMudar={(nova) => navegar(situacao, nova)}
          rotuloItens={['denúncia', 'denúncias']}
        />
      </>
    );
  }

  return (
    <>
      <div className="rk-campo rk-filtro">
        <label className="rk-label" htmlFor="filtro-situacao">Situação</label>
        <Select
          id="filtro-situacao"
          value={situacao ?? ''}
          onChange={(e) => navegar(lerSituacao(e.target.value), 1)}
        >
          <option value="">Todas</option>
          {SITUACOES.map((s) => (
            <option key={s} value={s}>
              {ROTULO_SITUACAO_DENUNCIA[s]}
            </option>
          ))}
        </Select>
      </div>
      {conteudo()}
    </>
  );
}

export default function PaginaGestaoDenuncias() {
  return (
    <section>
      <PageHeader
        titulo="Gestão de denúncias"
        descricao="Acompanhe as denúncias dos cidadãos e avance cada uma até a resolução."
      />
      <Suspense fallback={<EstadoCarregando mensagem="Carregando denúncias..." />}>
        <ListaDenuncias />
      </Suspense>
    </section>
  );
}

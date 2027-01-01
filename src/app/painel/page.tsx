// src/app/painel/page.tsx
'use client';

import { EstadoErro } from '@/components/comum/EstadoErro';
import { PageHeader } from '@/components/ui/page-header';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { usePainel } from '@/hooks/usePainel';
import { mensagemDeErro } from '@/lib/fetcher';
import { formatarDataHora, formatarKg } from '@/lib/formatadores';

interface StatCardProps {
  rotulo: string;
  valor: string;
  destaque?: boolean;
}

function StatCard({ rotulo, valor, destaque }: StatCardProps) {
  return (
    <div className="rk-stats-card" data-destaque={destaque || undefined}>
      <dt>{rotulo}</dt>
      <dd>{valor}</dd>
    </div>
  );
}

export default function PainelPage() {
  const { data: dados, isPending, isError, error, refetch } = usePainel();

  return (
    <section>
      <PageHeader
        titulo="Painel de Transparência"
        descricao="Acompanhe os resultados das ações de reciclagem em Belo Horizonte. Os dados são anônimos."
      />

      {isError ? (
        <EstadoErro mensagem={mensagemDeErro(error)} aoTentarDeNovo={() => void refetch()} />
      ) : isPending ? (
        <Skeleton altura={112} quantidade={3} rotulo="Carregando indicadores..." />
      ) : (
        <>
          <section className="rk-painel__grupo" aria-labelledby="painel-descartes">
            <h2 id="painel-descartes">Descartes da população</h2>
            <p>Material levado por cidadãos e catadores aos pontos de coleta.</p>
            <dl className="rk-stats-grid">
              <StatCard
                rotulo="Total de descartes"
                valor={formatarKg(dados.descartes.totalKg)}
                destaque
              />
              <StatCard
                rotulo="Descartes realizados por cidadãos"
                valor={formatarKg(dados.descartes.porPerfil.CIDADAO)}
              />
              <StatCard
                rotulo="Descartes realizados por catadores"
                valor={formatarKg(dados.descartes.porPerfil.CATADOR)}
              />
            </dl>
            <Progress
              valor={dados.descartes.porPerfil.CATADOR}
              maximo={Math.max(dados.descartes.totalKg, 1)}
              rotulo="Parcela dos descartes feita por catadores"
              texto={
                dados.descartes.totalKg > 0
                  ? `Catadores: ${formatarKg(dados.descartes.porPerfil.CATADOR)} de ${formatarKg(dados.descartes.totalKg)}`
                  : 'Ainda não há descartes registrados'
              }
            />
            <table className="rk-table">
              <caption>Descartes por perfil (mesmos valores do gráfico)</caption>
              <thead>
                <tr>
                  <th scope="col">Perfil</th>
                  <th scope="col">Peso</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Cidadãos</th>
                  <td>{formatarKg(dados.descartes.porPerfil.CIDADAO)}</td>
                </tr>
                <tr>
                  <th scope="row">Catadores</th>
                  <td>{formatarKg(dados.descartes.porPerfil.CATADOR)}</td>
                </tr>
              </tbody>
            </table>
          </section>

          <section className="rk-painel__grupo" aria-labelledby="painel-recolhimentos">
            <h2 id="painel-recolhimentos">Recolhimentos das organizações</h2>
            <p>Material retirado dos pontos por cooperativas e associações.</p>
            <dl className="rk-stats-grid">
              <StatCard
                rotulo="Recolhimentos realizados"
                valor={formatarKg(dados.recolhimentos.totalKg)}
                destaque
              />
            </dl>
          </section>

          <p className="rk-aviso rk-aviso--info">
            Descartes e recolhimentos são etapas diferentes do processo e por isso aparecem
            separados: seus pesos não devem ser somados.
          </p>

          <section className="rk-painel__grupo" aria-labelledby="painel-cidade">
            <h2 id="painel-cidade">Cidade</h2>
            <dl className="rk-stats-grid">
              <StatCard
                rotulo="Denúncias resolvidas"
                valor={dados.denunciasResolvidas.toLocaleString('pt-BR')}
              />
              <StatCard
                rotulo="Pontos de coleta ativos"
                valor={dados.pontosAtivos.toLocaleString('pt-BR')}
              />
            </dl>
          </section>

          <p className="rk-dica">
            Fonte: registros do próprio Reciclaki. Atualizado em {formatarDataHora(dados.atualizadoEm)}{' '}
            (os números podem levar até 1 minuto para refletir novos registros).
          </p>
        </>
      )}
    </section>
  );
}

// src/app/gestor/recolhimentos/page.tsx
'use client';

import { useState } from 'react';
import { EstadoCarregando } from '@/components/comum/EstadoCarregando';
import { EstadoErro } from '@/components/comum/EstadoErro';
import { EstadoVazio } from '@/components/comum/EstadoVazio';
import { PageHeader } from '@/components/ui/page-header';
import { ResumoMovimentacao } from '@/components/gestor/ResumoMovimentacao';
import { Card } from '@/components/ui/card';
import { useRecolhimentos } from '@/hooks/useGestorRecolhimentos';
import { formatarDataHora, formatarKg } from '@/lib/formatadores';
import { LinkBotao } from '@/components/ui/link-botao';
import { Paginacao } from '@/components/ui/paginacao';
import { mensagemDeErro } from '@/lib/fetcher';

const LIMITE = 10;

export default function RecolhimentosPage() {
  const [pagina, setPagina] = useState(1);
  const { data, isPending, isError, error, refetch, isFetching } = useRecolhimentos({
    pagina,
    limite: LIMITE,
  });

  return (
    <section>
      <PageHeader
        titulo="Recolhimentos"
        descricao="Material retirado dos pontos pelas organizações. Os descartes da população são contados à parte."
        acoes={
          <>
            <LinkBotao variante="contorno" href="/gestor/ocupacao">Ver ocupação</LinkBotao>
            <LinkBotao variante="laranja" href="/gestor/recolhimentos/novo">Novo recolhimento</LinkBotao>
          </>
        }
      />

      {isPending ? <EstadoCarregando mensagem="Carregando recolhimentos..." /> : null}
      {isError ? <EstadoErro mensagem={mensagemDeErro(error)} aoTentarDeNovo={() => void refetch()} /> : null}

      {data ? (
        <div className="rk-gestor-detalhe">
          <ResumoMovimentacao resumo={data.resumo} />

          {data.total === 0 ? (
            <EstadoVazio
              titulo="Nenhum recolhimento registrado"
              mensagem="Quando uma organização retirar material de um ponto, registre aqui para abater o acumulado."
              acao={<LinkBotao variante="laranja" href="/gestor/recolhimentos/novo">Registrar recolhimento</LinkBotao>}
            />
          ) : (
            <Card>
              <div className="rk-tabela">
                <table className="rk-table rk-table--cartoes">
                  <caption>Histórico de recolhimentos</caption>
                  <thead>
                    <tr>
                      <th scope="col">Data</th>
                      <th scope="col">Ponto de coleta</th>
                      <th scope="col">Organização</th>
                      <th scope="col">Itens</th>
                      <th scope="col">Peso total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.itens.map((r) => (
                      <tr key={r.id}>
                        <td data-rotulo="Data">{formatarDataHora(r.dataHora)}</td>
                        <td data-rotulo="Ponto de coleta">{r.pontoNome}</td>
                        <td data-rotulo="Organização">
                          <p>{r.organizacaoNome}</p>
                          {r.nomeResponsavel || r.placaVeiculo ? (
                            <p>{[r.nomeResponsavel, r.placaVeiculo].filter(Boolean).join(' · ')}</p>
                          ) : null}
                        </td>
                        <td data-rotulo="Itens">
                          <ul className="rk-lista-texto">
                            {r.itens.map((item) => (
                              <li key={item.tipoMaterialId}>
                                {item.nome} <span>{formatarKg(item.pesoKg)}</span>
                              </li>
                            ))}
                          </ul>
                        </td>
                        <td data-rotulo="Peso total">{formatarKg(r.pesoTotalKg)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Paginacao
                pagina={pagina}
                limite={data.limite}
                total={data.total}
                aoMudar={setPagina}
                desabilitado={isFetching}
                rotuloItens={['recolhimento', 'recolhimentos']}
              />
            </Card>
          )}
        </div>
      ) : null}
    </section>
  );
}

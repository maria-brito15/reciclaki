// src/app/gestor/ocupacao/page.tsx
'use client';

import { useState } from 'react';
import { EstadoCarregando } from '@/components/comum/EstadoCarregando';
import { EstadoErro } from '@/components/comum/EstadoErro';
import { EstadoVazio } from '@/components/comum/EstadoVazio';
import { BarraOcupacao } from '@/components/gestor/BarraOcupacao';
import { PageHeader } from '@/components/ui/page-header';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { useOcupacao } from '@/hooks/useGestorRecolhimentos';
import { LIMIAR_ALERTA_OCUPACAO } from '@/lib/ocupacao';
import { LinkBotao } from '@/components/ui/link-botao';
import { mensagemDeErro } from '@/lib/fetcher';

export default function OcupacaoPage() {
  const [somenteAlerta, setSomenteAlerta] = useState(false);
  const { data, isPending, isError, error, refetch } = useOcupacao(somenteAlerta ? { somenteAlerta } : {});
  const emAlerta = data?.filter((p) => p.alerta).length ?? 0;

  return (
    <section>
      <PageHeader
        titulo="Ocupação dos pontos"
        descricao={`Acumulado e capacidade por material. A partir de ${LIMIAR_ALERTA_OCUPACAO}% o ponto entra em alerta e precisa de recolhimento.`}
        acoes={<LinkBotao variante="laranja" href="/gestor/recolhimentos/novo">Registrar recolhimento</LinkBotao>}
      />

      <div className="rk-barra-filtro">
        <p aria-live="polite">
          {data ? (
            emAlerta > 0 ? (
              <span>
                {emAlerta} {emAlerta === 1 ? 'ponto em alerta' : 'pontos em alerta'}
              </span>
            ) : (
              'Nenhum ponto em alerta.'
            )
          ) : null}
        </p>
        <label className="rk-check">
          <input className="rk-checkbox"
            type="checkbox"
            checked={somenteAlerta}
            onChange={(e) => setSomenteAlerta(e.target.checked)}
          />
          Mostrar só pontos em alerta
        </label>
      </div>

      {isPending ? <EstadoCarregando mensagem="Carregando ocupação..." /> : null}
      {isError ? <EstadoErro mensagem={mensagemDeErro(error)} aoTentarDeNovo={() => void refetch()} /> : null}

      {data && data.length === 0 ? (
        <EstadoVazio
          titulo={somenteAlerta ? 'Nenhum ponto em alerta' : 'Nenhum ponto cadastrado'}
          mensagem={
            somenteAlerta
              ? `Todos os pontos estão com ocupação abaixo de ${LIMIAR_ALERTA_OCUPACAO}%.`
              : 'Cadastre pontos de coleta para acompanhar a ocupação.'
          }
        />
      ) : null}

      {data && data.length > 0 ? (
        <ul className="rk-lista">
          {data.map((ponto) => (
            <li key={ponto.pontoId}>
              <Card data-alerta={ponto.alerta}>
                <CardHeader>
                  <h2 className="rk-card-title">{ponto.nome}</h2>
                  <div className="rk-acoes">
                    {ponto.alerta ? (
                      <Badge variante="alerta">A partir de {LIMIAR_ALERTA_OCUPACAO}% da capacidade</Badge>
                    ) : null}
                    <Badge variante={ponto.situacao === 'ATIVO' ? 'sucesso' : 'neutro'}>
                      {ponto.situacao === 'ATIVO' ? 'Ativo' : 'Inativo'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <BarraOcupacao
                    rotulo="Total do ponto"
                    contexto={ponto.nome}
                    acumuladoKg={ponto.acumuladoKg}
                    capacidadeMaximaKg={ponto.capacidadeMaximaKg}
                  />
                  {ponto.materiais.length > 0 ? (
                    <div className="rk-lista">
                      {ponto.materiais.map((material) => (
                        <BarraOcupacao
                          key={material.tipoMaterialId}
                          rotulo={material.nome}
                          contexto={ponto.nome}
                          acumuladoKg={material.acumuladoKg}
                          capacidadeMaximaKg={material.capacidadeMaximaKg}
                        />
                      ))}
                    </div>
                  ) : (
                    <p>Nenhum material catalogado.</p>
                  )}
                  <LinkBotao variante="contorno" href={`/gestor/recolhimentos/novo?ponto=${ponto.pontoId}`}>
                    Recolher deste ponto
                  </LinkBotao>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

// src/app/sugestoes/page.tsx
'use client';

import { LocateFixed } from 'lucide-react';
import { useState } from 'react';
import { MENSAGEM_LOCALIZACAO } from '@/components/busca/BuscaMaterial';
import { EstadoCarregando } from '@/components/comum/EstadoCarregando';
import { EstadoErro } from '@/components/comum/EstadoErro';
import { EstadoVazio } from '@/components/comum/EstadoVazio';
import { CardSugestao } from '@/components/sugestoes/CardSugestao';
import { Button } from '@/components/ui/button';
import { LinkBotao } from '@/components/ui/link-botao';
import { PageHeader } from '@/components/ui/page-header';
import { Paginacao } from '@/components/ui/paginacao';
import { useGeolocalizacao } from '@/hooks/useGeolocalizacao';
import { useSugestoes } from '@/hooks/useSugestoes';
import { mensagemDeErro } from '@/lib/fetcher';

export default function PaginaSugestoes() {
  // A localização só é pedida quando a pessoa clica: a lista carrega antes, sem coordenadas.
  const geo = useGeolocalizacao({ automatico: false });
  const [pagina, setPagina] = useState(1);
  const filtro = geo.coordenadas
    ? { lat: geo.coordenadas.lat, lng: geo.coordenadas.lng, pagina }
    : { pagina };
  const { data, isLoading, isError, error, refetch } = useSugestoes(filtro);

  return (
    <section>
      <PageHeader
        titulo="Sugestões de novos pontos"
        descricao="Veja ideias de novos pontos de coleta e apoie as que você quer ver acontecer."
        acoes={
          <LinkBotao variante="laranja" href="/sugestoes/nova">
            Sugerir novo ponto
          </LinkBotao>
        }
      />

      <div className="rk-busca__local">
        <Button
          variante="contorno"
          carregando={geo.status === 'carregando'}
          onClick={() => {
            setPagina(1);
            geo.obter();
          }}
        >
          <LocateFixed size={18} aria-hidden="true" />
          {geo.coordenadas ? 'Atualizar localização' : 'Usar minha localização'}
        </Button>
        <p aria-live="polite">
          {geo.coordenadas
            ? 'Mostrando as sugestões perto de você.'
            : geo.status === 'inicial'
              ? 'Mostrando as sugestões mais recentes de todas as regiões.'
              : MENSAGEM_LOCALIZACAO[geo.status]}
        </p>
      </div>

      {isLoading ? <EstadoCarregando mensagem="Carregando sugestões..." /> : null}
      {isError ? (
        <EstadoErro mensagem={mensagemDeErro(error)} aoTentarDeNovo={() => void refetch()} />
      ) : null}
      {data && data.itens.length === 0 ? (
        <EstadoVazio
          titulo="Nenhuma sugestão na sua região"
          mensagem="Seja o primeiro a sugerir um novo ponto de coleta."
          acao={
            <LinkBotao variante="laranja" href="/sugestoes/nova">
              Sugerir novo ponto
            </LinkBotao>
          }
        />
      ) : null}
      {data && data.itens.length > 0 ? (
        <ul className="rk-cards-grid">
          {data.itens.map((sugestao) => (
            <li key={sugestao.id}>
              <CardSugestao sugestao={sugestao} />
            </li>
          ))}
        </ul>
      ) : null}
      {data && Math.ceil(data.total / data.limite) > 1 ? (
        <Paginacao
          pagina={pagina}
          limite={data.limite}
          total={data.total}
          aoMudar={setPagina}
          rotuloItens={['sugestão', 'sugestões']}
        />
      ) : null}
    </section>
  );
}

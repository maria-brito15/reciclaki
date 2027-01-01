// src/components/pontos/DetalhePonto.tsx
'use client';

import { EstadoCarregando } from '@/components/comum/EstadoCarregando';
import { EstadoErro } from '@/components/comum/EstadoErro';
import { EstadoVazio } from '@/components/comum/EstadoVazio';
import { CardPonto } from '@/components/mapa/CardPonto';
import { MapaBase } from '@/components/mapa/MapaBase';
import { useMe } from '@/hooks/useMe';
import { usePonto } from '@/hooks/usePontos';
import { ehApiErro, mensagemDeErro } from '@/lib/fetcher';
import { paraLatLng, type Coordenadas } from '@/lib/geo';
import { LinkBotao } from '@/components/ui/link-botao';

export function DetalhePonto({ id }: { id: string }) {
  const { data: ponto, isPending, isError, error, refetch } = usePonto(id);
  const { usuario } = useMe();

  if (isPending) return <EstadoCarregando mensagem="Carregando ponto de coleta..." />;

  if (isError) {
    if (ehApiErro(error) && error.status === 404) {
      return (
        <EstadoVazio
          titulo="Ponto não encontrado"
          mensagem="Este ponto de coleta não existe ou não está mais disponível."
          acao={<LinkBotao variante="primario" href="/">Ver o mapa</LinkBotao>}
        />
      );
    }

    return <EstadoErro mensagem={mensagemDeErro(error)} aoTentarDeNovo={() => void refetch()} />;
  }

  const [lat, lng] = paraLatLng(ponto.localizacao as Coordenadas);

  return (
    <div className="rk-gestor-detalhe">
      <CardPonto
        titulo="h2"
        ponto={ponto}
        acoes={
          usuario?.perfil === 'GESTOR' ? (
            <LinkBotao variante="contorno" href={`/gestor/pontos/${ponto.id}`}>Editar ponto</LinkBotao>
          ) : null
        }
      />
      <MapaBase
        centro={{ lat, lng }}
        zoom={16}
        pontos={[ponto]}
        altura="24rem"
        rotulo={`Mapa com a localização de ${ponto.nome}`}
      />
    </div>
  );
}

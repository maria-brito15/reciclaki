// src/components/busca/BuscaMaterial.tsx
'use client';

import { LocateFixed, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EstadoCarregando } from '@/components/comum/EstadoCarregando';
import { EstadoErro } from '@/components/comum/EstadoErro';
import { EstadoVazio } from '@/components/comum/EstadoVazio';
import { Lixeira } from '@/components/comum/Lixeira';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAtrasado } from '@/hooks/useAtrasado';
import { useBuscaMaterial } from '@/hooks/useBuscaMaterial';
import { useGeolocalizacao, type StatusGeolocalizacao } from '@/hooks/useGeolocalizacao';
import { useMateriais } from '@/hooks/useMateriais';
import { mensagemDeErro } from '@/lib/fetcher';
import type { Material, Ponto } from '@/types/api';
import { CartaoMaterial, SEM_LOCAL_ATIVO } from './CartaoMaterial';

export const MENSAGEM_LOCALIZACAO: Record<StatusGeolocalizacao, string> = {
  inicial: 'Use sua localização para ver os pontos mais perto primeiro.',
  carregando: 'Obtendo sua localização...',
  permitido: 'Pontos ordenados do mais perto para o mais longe.',
  negado: 'Sem permissão para usar sua localização. Os pontos aparecem em ordem alfabética.',
  indisponivel: 'Não foi possível obter sua localização. Os pontos aparecem em ordem alfabética.',
};

/** Resultado da busca para quem quiser refletir no mapa: `null` quando não há busca ativa. */
export interface ResultadoBusca {
  material: string;
  pontos: Ponto[];
}

interface BuscaMaterialProps {
  /** Localização compartilhada com o mapa; sem ela o componente usa a própria. */
  localizacao?: ReturnType<typeof useGeolocalizacao>;
  aoMudarResultado?: (resultado: ResultadoBusca | null) => void;
  /** Mostra os cartões de resultado (padrão). No mapa da home a lista fica ao lado do mapa. */
  mostrarResultados?: boolean;
}

function Catalogo({
  escolhido,
  aoEscolher,
}: {
  escolhido: Material | null;
  aoEscolher: (material: Material) => void;
}) {
  const catalogo = useMateriais();

  if (!catalogo.data || catalogo.data.length === 0) return null;

  return (
    <div className="rk-busca__catalogo">
      <span className="rk-busca__legenda">Ou escolha no catálogo:</span>
      <ul className="rk-lista rk-lista--chips" aria-label="Catálogo de materiais">
        {catalogo.data.map((material) => {
          const ativo = escolhido?.id === material.id;

          return (
            <li key={material.id}>
              <button
                type="button"
                className="rk-chip"
                aria-pressed={ativo}
                onClick={() => aoEscolher(material)}
              >
                <Lixeira cor={material.corLixeira} />
                {material.nome}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function BuscaMaterial({
  localizacao: localizacaoExterna,
  aoMudarResultado,
  mostrarResultados = true,
}: BuscaMaterialProps) {
  const [texto, setTexto] = useState('');
  const [escolhido, setEscolhido] = useState<Material | null>(null);
  const textoAtrasado = useAtrasado(texto);
  const interna = useGeolocalizacao({ automatico: false });
  const localizacao = localizacaoExterna ?? interna;
  const termo = escolhido ? escolhido.id : textoAtrasado.trim();
  const consulta = useBuscaMaterial(termo, localizacao.coordenadas);
  const dados = consulta.data;

  // A home abre o mapa já buscando o material escolhido (/mapa?busca=Papel).
  useEffect(() => {
    const pedido = new URLSearchParams(window.location.search).get('busca');

    if (pedido) setTexto(pedido.slice(0, 100));
  }, []);

  useEffect(() => {
    if (!aoMudarResultado) return;

    if (!termo) {
      aoMudarResultado(null);

      return;
    }
    if (!dados) return;

    const unicos = new Map<string, Ponto>();

    for (const material of dados) {
      for (const ponto of material.pontos) unicos.set(ponto.id, ponto);
    }
    aoMudarResultado({
      material: escolhido?.nome ?? textoAtrasado.trim(),
      pontos: [...unicos.values()],
    });
    // O callback pode mudar a cada render do pai; só reagimos à busca em si.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dados, termo]);

  function escolher(material: Material) {
    setEscolhido(material);
    setTexto(material.nome);
  }

  function limpar() {
    setEscolhido(null);
    setTexto('');
  }

  function resultados() {
    if (!termo || !mostrarResultados) return null;
    if (consulta.isPending) return <EstadoCarregando mensagem="Buscando pontos de coleta..." />;

    if (consulta.isError) {
      return (
        <EstadoErro mensagem={mensagemDeErro(consulta.error)} aoTentarDeNovo={() => void consulta.refetch()} />
      );
    }

    if (consulta.data.length === 0) {
      return (
        <EstadoVazio
          titulo={SEM_LOCAL_ATIVO}
          mensagem={`Nenhum material do catálogo corresponde a "${textoAtrasado.trim()}". Tente outra palavra ou escolha um material no catálogo.`}
          acao={<Button onClick={limpar}>Limpar busca</Button>}
        />
      );
    }

    return (
      <ul className="rk-lista" aria-label="Resultados da busca" aria-busy={consulta.isPlaceholderData}>
        {consulta.data.map((material) => (
          <li key={material.id}>
            <CartaoMaterial material={material} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section className="rk-busca" aria-label="Buscar material">
      <form className="rk-form" role="search" onSubmit={(evento) => evento.preventDefault()}>
        <div className="rk-campo">
          <Label htmlFor="busca-material">O que você quer descartar?</Label>
          <div className="rk-busca__entrada">
            <Search size={20} aria-hidden="true" />
            <Input
              id="busca-material"
              type="search"
              value={texto}
              maxLength={100}
              placeholder="Ex.: papelão, pilhas, garrafa PET"
              autoComplete="off"
              onChange={(evento) => {
                setEscolhido(null);
                setTexto(evento.target.value);
              }}
            />
          </div>
        </div>

        <Catalogo escolhido={escolhido} aoEscolher={escolher} />

        <div className="rk-busca__local">
          <Button
            variante="contorno"
            carregando={localizacao.status === 'carregando'}
            onClick={localizacao.obter}
          >
            <LocateFixed size={18} aria-hidden="true" />
            {localizacao.coordenadas ? 'Atualizar localização' : 'Usar minha localização'}
          </Button>
          <p aria-live="polite">{MENSAGEM_LOCALIZACAO[localizacao.status]}</p>
        </div>
      </form>

      <div aria-live="polite">{resultados()}</div>
    </section>
  );
}

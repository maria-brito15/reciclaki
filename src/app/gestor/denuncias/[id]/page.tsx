// src/app/gestor/denuncias/[id]/page.tsx
'use client';

import { Suspense, use } from 'react';
import { ImagemComFallback } from '@/components/comum/ImagemComFallback';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { EstadoCarregando } from '@/components/comum/EstadoCarregando';
import { EstadoErro } from '@/components/comum/EstadoErro';
import { LinhaDoTempo } from '@/components/denuncias/LinhaDoTempo';
import { ROTULO_SITUACAO_DENUNCIA, VARIANTE_SITUACAO_DENUNCIA } from '@/components/denuncias/situacoes';
import { BotaoAvancarStatus } from '@/components/gestor/BotaoAvancarStatus';
import { MapaBase } from '@/components/mapa/MapaBase';
import { Badge } from '@/components/ui/badge';
import { useDenunciaGestor } from '@/hooks/useGestorDenuncias';
import { ehApiErro, mensagemDeErro } from '@/lib/fetcher';
import { formatarDataHora } from '@/lib/formatadores';
import { paraLatLng } from '@/lib/geo';

function DetalheDenuncia({ id }: { id: string }) {
  const params = useSearchParams();
  const retorno = new URLSearchParams();

  for (const chave of ['situacao', 'pagina']) {
    const valor = params.get(chave);

    if (valor) retorno.set(chave, valor);
  }

  const texto = retorno.toString();
  const urlLista = `/gestor/denuncias${texto ? `?${texto}` : ''}`;
  const { data, isLoading, isError, error, refetch } = useDenunciaGestor(id);

  const linkVoltar = <Link href={urlLista}>Voltar para a lista</Link>;

  if (isLoading) return <EstadoCarregando mensagem="Carregando denúncia..." />;
  if (isError) {
    const status = ehApiErro(error) ? error.status : 0;

    if (status === 404) {
      return (
        <div>
          {linkVoltar}
          <EstadoErro
            titulo="Denúncia não encontrada"
            mensagem="Ela pode ter sido removida ou o endereço está incorreto."
          />
        </div>
      );
    }
    if (status === 403) {
      return (
        <EstadoErro
          titulo="Acesso restrito"
          mensagem="Esta área é de acesso restrito a gestores."
        />
      );
    }

    return (
      <div>
        {linkVoltar}
        <EstadoErro
          mensagem={mensagemDeErro(error)}
          aoTentarDeNovo={() => void refetch()}
        />
      </div>
    );
  }
  if (!data) return null;

  const [longitude, latitude] = data.localizacao;
  const posicao = { lat: paraLatLng(data.localizacao)[0], lng: paraLatLng(data.localizacao)[1] };

  return (
    <article className="rk-gestor-detalhe">
      <p>{linkVoltar}</p>
      <header>
        <h1>Denúncia {data.protocolo}</h1>
        <p>
          Situação:{' '}
          <Badge variante={VARIANTE_SITUACAO_DENUNCIA[data.situacao]} data-testid="situacao-atual">
            {ROTULO_SITUACAO_DENUNCIA[data.situacao]}
          </Badge>
        </p>
        <p>Aberta em {formatarDataHora(data.criadoEm)}</p>
      </header>

      <div className="rk-grade-2 rk-grade-2--larga">
        <section aria-label="Dados da denúncia">
          <ImagemComFallback src={data.fotoUrl} alt="Foto da ocorrência" />
          <p>{data.descricao}</p>
          {data.usuarioNome ? <p>Denunciante: {data.usuarioNome}</p> : null}
        </section>

        <section aria-label="Localização">
          <MapaBase
            centro={posicao}
            selecionado={posicao}
            zoom={16}
            altura="18rem"
            rotulo={`Localização da denúncia ${data.protocolo}`}
          />
          <p data-testid="coordenadas">
            Coordenadas: {latitude.toFixed(5)}, {longitude.toFixed(5)}
          </p>
        </section>
      </div>

      <section aria-label="Ação">
        <BotaoAvancarStatus denuncia={data} />
      </section>

      <section aria-labelledby="titulo-linha-tempo">
        <h2 id="titulo-linha-tempo">Linha do tempo</h2>
        <LinhaDoTempo historico={data.historico} />
      </section>
    </article>
  );
}

export default function PaginaDetalheDenunciaGestor({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  return (
    <div>
      <Suspense fallback={<EstadoCarregando />}>
        <DetalheDenuncia id={id} />
      </Suspense>
    </div>
  );
}

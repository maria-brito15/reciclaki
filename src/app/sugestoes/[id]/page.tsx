// src/app/sugestoes/[id]/page.tsx
'use client';

import { MapPin } from 'lucide-react';
import { use } from 'react';
import Link from 'next/link';
import { EstadoCarregando } from '@/components/comum/EstadoCarregando';
import { EstadoErro } from '@/components/comum/EstadoErro';
import { ImagemComFallback } from '@/components/comum/ImagemComFallback';
import { BotaoApoiar } from '@/components/sugestoes/BotaoApoiar';
import { ContagemApoios } from '@/components/sugestoes/ContagemApoios';
import { SeloDemandaPopular } from '@/components/sugestoes/SeloDemandaPopular';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { useSugestao } from '@/hooks/useSugestoes';
import { ehApiErro, mensagemDeErro } from '@/lib/fetcher';
import { formatarData } from '@/lib/formatadores';
import { linkDeRota } from '@/lib/geo';

export default function PaginaDetalheSugestao({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, isLoading, isError, error, refetch } = useSugestao(id);

  if (isLoading) return <EstadoCarregando />;
  if (isError) {
    const naoEncontrada = ehApiErro(error) && error.status === 404;

    return (
      <EstadoErro
        nivel={1}
        titulo={naoEncontrada ? 'Sugestão não encontrada' : undefined}
        mensagem={naoEncontrada ? 'Ela pode ter sido removida.' : mensagemDeErro(error)}
        aoTentarDeNovo={naoEncontrada ? undefined : () => void refetch()}
      />
    );
  }
  if (!data) return null;

  return (
    <article className="rk-denuncia">
      <p>
        <Link href="/sugestoes">Voltar</Link>
      </p>
      <PageHeader titulo="Sugestão de ponto de coleta" />
      <p>
        Situação:{' '}
        <Badge variante={data.situacao === 'APROVADA' ? 'sucesso' : 'neutro'}>
          {data.situacao === 'EM_ANALISE'
            ? 'Em análise'
            : data.situacao === 'APROVADA'
              ? 'Aprovada'
              : 'Rejeitada'}
        </Badge>
      </p>
      {data.demandaPopular ? <SeloDemandaPopular /> : null}
      <ImagemComFallback src={data.fotoUrl} alt="Foto do local sugerido" />
      <p>{data.descricao}</p>
      <ContagemApoios total={data.totalApoios} />
      <p className="rk-dica">Sugerida em {formatarData(data.criadoEm)}</p>
      <a
        className="rk-btn rk-btn--contorno"
        href={linkDeRota(data.localizacao)}
        target="_blank"
        rel="noreferrer"
      >
        <MapPin size={18} aria-hidden="true" />
        Ver no mapa
      </a>
      {data.situacao === 'EM_ANALISE' ? (
        <div className="rk-acoes">
          <BotaoApoiar
            sugestaoId={data.id}
            apoiadaPorMim={data.apoiadaPorMim}
            desabilitado={data.minha}
          />
        </div>
      ) : (
        <p className="rk-aviso rk-aviso--info">Esta sugestão não está mais em análise.</p>
      )}
    </article>
  );
}

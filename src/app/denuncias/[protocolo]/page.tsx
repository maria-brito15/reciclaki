// src/app/denuncias/[protocolo]/page.tsx
'use client';

import { MapPin } from 'lucide-react';
import { use } from 'react';
import Link from 'next/link';
import { EstadoCarregando } from '@/components/comum/EstadoCarregando';
import { EstadoErro } from '@/components/comum/EstadoErro';
import { ImagemComFallback } from '@/components/comum/ImagemComFallback';
import { LinhaDoTempo } from '@/components/denuncias/LinhaDoTempo';
import {
  ROTULO_SITUACAO_DENUNCIA,
  VARIANTE_SITUACAO_DENUNCIA,
} from '@/components/denuncias/situacoes';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { useDenuncia } from '@/hooks/useDenuncias';
import { ehApiErro, mensagemDeErro } from '@/lib/fetcher';
import { formatarDataHora } from '@/lib/formatadores';
import { linkDeRota } from '@/lib/geo';

export default function PaginaDetalheDenuncia({
  params,
}: {
  params: Promise<{ protocolo: string }>;
}) {
  const { protocolo } = use(params);
  const { data, isLoading, isError, error, refetch } = useDenuncia(protocolo);

  if (isLoading) return <EstadoCarregando />;
  if (isError) {
    const status = ehApiErro(error) ? error.status : 0;

    if (status === 403) {
      return (
        <EstadoErro
          nivel={1}
          titulo="Sem acesso a esta denúncia"
          mensagem="Só quem registrou a denúncia pode acompanhá-la."
        />
      );
    }
    if (status === 404) {
      return (
        <EstadoErro
          nivel={1}
          titulo="Denúncia não encontrada"
          mensagem="Confira o protocolo e tente novamente."
        />
      );
    }

    return <EstadoErro nivel={1} mensagem={mensagemDeErro(error)} aoTentarDeNovo={() => void refetch()} />;
  }
  if (!data) return null;

  return (
    <article className="rk-denuncia">
      <p>
        <Link href="/denuncias">Voltar</Link>
      </p>
      <PageHeader titulo={`Denúncia ${data.protocolo}`} />
      <p data-testid="situacao-atual">
        Situação:{' '}
        <Badge variante={VARIANTE_SITUACAO_DENUNCIA[data.situacao]}>
          {ROTULO_SITUACAO_DENUNCIA[data.situacao]}
        </Badge>
      </p>
      <p>
        Aberta em {formatarDataHora(data.criadoEm)}
        {data.usuarioNome ? ` · Denunciante: ${data.usuarioNome}` : ''}
      </p>
      <ImagemComFallback src={data.fotoUrl} alt="Foto da ocorrência" />
      <p>{data.descricao}</p>
      <a
        className="rk-btn rk-btn--contorno"
        href={linkDeRota(data.localizacao)}
        target="_blank"
        rel="noreferrer"
      >
        <MapPin size={18} aria-hidden="true" />
        Ver no mapa
      </a>

      <h2>Linha do tempo</h2>
      <LinhaDoTempo historico={data.historico} />
    </article>
  );
}

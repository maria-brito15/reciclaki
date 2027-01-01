import Link from 'next/link';
import { ImagemComFallback } from '@/components/comum/ImagemComFallback';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { formatarDataHora } from '@/lib/formatadores';
import type { Denuncia } from '@/types/api';
import { ROTULO_SITUACAO_DENUNCIA, VARIANTE_SITUACAO_DENUNCIA } from './situacoes';

interface CardDenunciaProps {
  denuncia: Denuncia;
}

export function CardDenuncia({ denuncia }: CardDenunciaProps) {
  const { protocolo, situacao, descricao, criadoEm, fotoUrl } = denuncia;

  return (
    <Card data-testid="card-denuncia">
      <CardHeader>
        <ImagemComFallback src={fotoUrl} alt="Foto da ocorrência" largura={400} altura={300} />
        <h2 className="rk-card-title">
          <Link href={`/denuncias/${protocolo}`}>{protocolo}</Link>
        </h2>
        <p>
          Situação:{' '}
          <Badge variante={VARIANTE_SITUACAO_DENUNCIA[situacao]}>
            {ROTULO_SITUACAO_DENUNCIA[situacao]}
          </Badge>
        </p>
      </CardHeader>
      <CardContent>
        <p>{descricao}</p>
        <p>Aberta em {formatarDataHora(criadoEm)}</p>
      </CardContent>
    </Card>
  );
}

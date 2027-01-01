import Link from 'next/link';
import { ImagemComFallback } from '@/components/comum/ImagemComFallback';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { formatarData } from '@/lib/formatadores';
import type { Sugestao } from '@/types/api';
import { BotaoApoiar } from './BotaoApoiar';
import { ContagemApoios } from './ContagemApoios';
import { SeloDemandaPopular } from './SeloDemandaPopular';

interface CardSugestaoProps {
  sugestao: Sugestao;
}

export function CardSugestao({ sugestao }: CardSugestaoProps) {
  const { id, fotoUrl, descricao, totalApoios, demandaPopular, apoiadaPorMim, minha, criadoEm } =
    sugestao;

  return (
    <Card data-testid="card-sugestao">
      <CardHeader>
        <ImagemComFallback src={fotoUrl} alt="Foto do local sugerido" largura={400} altura={300} />
        <h2 className="rk-card-title">
          <Link href={`/sugestoes/${id}`}>{descricao}</Link>
        </h2>
        <p>
          <Badge variante="neutro">Em análise</Badge>
        </p>
        {demandaPopular ? <SeloDemandaPopular /> : null}
      </CardHeader>
      <CardContent>
        <ContagemApoios total={totalApoios} />
        <p className="rk-dica">Sugerida em {formatarData(criadoEm)}</p>
      </CardContent>
      <CardFooter>
        <BotaoApoiar sugestaoId={id} apoiadaPorMim={apoiadaPorMim} desabilitado={minha} />
      </CardFooter>
    </Card>
  );
}

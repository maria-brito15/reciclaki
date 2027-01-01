import { Badge } from '@/components/ui/badge';

/** Selo com a explicação sempre visível (não depende de `title`/hover). */
export function SeloDemandaPopular() {
  return (
    <p className="rk-selo-demanda">
      <Badge variante="info">Demanda popular</Badge>
      <span className="rk-dica">
        Muitas pessoas apoiaram: é um sinal de interesse e não aprova a sugestão nem cria ponto de
        coleta.
      </span>
    </p>
  );
}

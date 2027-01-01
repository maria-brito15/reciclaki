import { Progress } from '@/components/ui/progress';

/** Quantidade de apoios distintos que marca a "demanda popular" (valor do servidor: 15). */
export const APOIOS_PARA_DEMANDA_POPULAR = 15;

/** Apoios recebidos: "X de 15". É um sinal de interesse, não uma aprovação. */
export function ContagemApoios({ total }: { total: number }) {
  return (
    <Progress
      valor={total}
      maximo={APOIOS_PARA_DEMANDA_POPULAR}
      rotulo="Apoios recebidos"
      texto={`${total} de ${APOIOS_PARA_DEMANDA_POPULAR} apoios`}
    />
  );
}

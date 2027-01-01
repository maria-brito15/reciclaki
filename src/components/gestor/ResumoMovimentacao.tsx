import { Card } from '@/components/ui/card';
import { formatarKg, formatarPontos } from '@/lib/formatadores';
import type { ResumoMovimentacao as Resumo, TotaisMovimentacao } from '@/types/api';

function Indicador({
  titulo,
  descricao,
  totais,
}: {
  titulo: string;
  descricao: string;
  totais: TotaisMovimentacao;
}) {
  return (
    <Card>
      <div className="rk-resumo__item">
        <p>{titulo}</p>
        <p className="rk-resumo__valor">{formatarKg(totais.totalKg)}</p>
        <p>
          {formatarPontos(totais.quantidade)} {descricao}
        </p>
      </div>
    </Card>
  );
}

export function ResumoMovimentacao({ resumo }: { resumo: Resumo }) {
  return (
    <section className="rk-resumo" aria-label="Resumo de movimentação">
      <Indicador
        titulo="Recolhido pelas organizações"
        descricao={resumo.recolhimentos.quantidade === 1 ? 'recolhimento' : 'recolhimentos'}
        totais={resumo.recolhimentos}
      />
      <Indicador
        titulo="Descartado pela população"
        descricao={resumo.descartes.quantidade === 1 ? 'descarte' : 'descartes'}
        totais={resumo.descartes}
      />
    </section>
  );
}

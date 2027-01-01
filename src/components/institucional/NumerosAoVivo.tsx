'use client';

import { usePainel } from '@/hooks/usePainel';
import { formatarKg } from '@/lib/formatadores';

/** Indicadores reais do painel público. Descartes e recolhimentos ficam separados (sem soma). */
export function NumerosAoVivo() {
  const { data, isPending, isError } = usePainel();
  const v = (texto: string | undefined) => (isPending || !data ? '—' : (texto ?? '—'));

  const itens = [
    { rotulo: 'Pontos de coleta ativos', valor: v(data ? String(data.pontosAtivos) : undefined) },
    { rotulo: 'Material descartado', valor: v(data ? formatarKg(data.descartes.totalKg) : undefined) },
    { rotulo: 'Material recolhido', valor: v(data ? formatarKg(data.recolhimentos.totalKg) : undefined) },
    {
      rotulo: 'Denúncias resolvidas',
      valor: v(data ? String(data.denunciasResolvidas) : undefined),
    },
  ];

  return (
    <section className="rk-numeros" aria-label="Números da cidade">
      <div className="rk-container">
      <dl className="rk-numeros__grade">
        {itens.map((i) => (
          <div key={i.rotulo} className="rk-numeros__item">
            <dd>
              {i.valor}
              {i.valor === '—' ? (
                <span className="rk-sr-only">{isError ? 'indisponível' : 'carregando'}</span>
              ) : null}
            </dd>
            <dt>{i.rotulo}</dt>
          </div>
        ))}
      </dl>
      <p className="rk-numeros__nota" role={isError ? 'alert' : undefined}>
        {isError
          ? 'Não foi possível carregar os números agora. Atualize a página para tentar de novo.'
          : 'Dados reais e anônimos do painel. Descartes e recolhimentos são etapas diferentes e nunca são somados.'}
      </p>
      </div>
    </section>
  );
}

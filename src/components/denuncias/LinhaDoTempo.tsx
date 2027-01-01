import { ImagemComFallback } from '@/components/comum/ImagemComFallback';
import { formatarDataHora } from '@/lib/formatadores';
import type { HistoricoDenuncia } from '@/types/api';
import { ROTULO_SITUACAO_DENUNCIA } from './situacoes';

interface LinhaDoTempoProps {
  historico: HistoricoDenuncia[];
}

/** Linha do tempo vertical: ordem cronológica, com a situação atual explicada em texto. */
export function LinhaDoTempo({ historico }: LinhaDoTempoProps) {
  const ultima = historico.length - 1;

  return (
    <ol className="rk-timeline" aria-label="Linha do tempo da denúncia">
      {historico.map((etapa, indice) => {
        const atual = indice === ultima;

        return (
          <li
            key={`${etapa.situacao}-${etapa.dataHora}`}
            className="rk-timeline__item"
            data-atual={atual || undefined}
            aria-current={atual ? 'step' : undefined}
          >
            <span className="rk-timeline__marcador" aria-hidden="true" />
            <div className="rk-timeline__conteudo">
              <strong>{ROTULO_SITUACAO_DENUNCIA[etapa.situacao]}</strong>
              {atual ? <span className="rk-timeline__atual"> (situação atual)</span> : null}
              <time dateTime={etapa.dataHora}>{formatarDataHora(etapa.dataHora)}</time>
              {etapa.fotoUrl ? (
                <ImagemComFallback
                  src={etapa.fotoUrl}
                  alt={`Foto da etapa ${ROTULO_SITUACAO_DENUNCIA[etapa.situacao]}`}
                  largura={400}
                  altura={300}
                />
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

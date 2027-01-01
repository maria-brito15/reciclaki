import { formatarKg, formatarPercentual } from '@/lib/formatadores';
import { calcularPercentual, emAlerta, LIMIAR_ALERTA_OCUPACAO } from '@/lib/ocupacao';

interface BarraOcupacaoProps {
  rotulo: string;
  acumuladoKg: number;
  capacidadeMaximaKg: number;

  contexto?: string;
}

export function BarraOcupacao({
  rotulo,
  acumuladoKg,
  capacidadeMaximaKg,
  contexto,
}: BarraOcupacaoProps) {
  const percentual = calcularPercentual(acumuladoKg, capacidadeMaximaKg);
  const alerta = emAlerta(percentual);
  const descricao = `${formatarKg(acumuladoKg)} de ${formatarKg(capacidadeMaximaKg)}`;

  return (
    <div className="rk-barra" data-alerta={alerta}>
      <p className="rk-barra__titulo">
        <span>{rotulo}</span> <span>{formatarPercentual(percentual)}</span>
        {alerta ? <strong> Alerta: a partir de {LIMIAR_ALERTA_OCUPACAO}%</strong> : null}
      </p>
      <progress
        className="rk-progress"
        data-alerta={alerta || undefined}
        max={100}
        value={Math.min(percentual, 100)}
        aria-label={contexto ? `Ocupação de ${rotulo} em ${contexto}` : `Ocupação de ${rotulo}`}
        aria-valuetext={descricao}
      />
      <p className="rk-dica">{descricao}</p>
    </div>
  );
}

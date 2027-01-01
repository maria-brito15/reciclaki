interface ProgressProps {
  valor: number;
  maximo: number;
  rotulo: string;
  /** Texto exibido ao lado, ex.: "12 de 15 apoios". */
  texto?: string;
  alerta?: boolean;
}

export function Progress({ valor, maximo, rotulo, texto, alerta }: ProgressProps) {
  return (
    <div className="rk-progresso">
      <progress
        className="rk-progress"
        value={Math.min(valor, maximo)}
        max={maximo}
        aria-label={rotulo}
        data-alerta={alerta || undefined}
      />
      {texto ? <span className="rk-progresso__texto">{texto}</span> : null}
    </div>
  );
}

interface StepperProps {
  etapas: readonly string[];
  /** Índice (base 0) da etapa atual. */
  atual: number;
}

/** Indicador de etapas: texto explícito e `aria-current="step"` na etapa atual. */
export function Stepper({ etapas, atual }: StepperProps) {
  return (
    <nav aria-label="Etapas">
      <ol className="rk-stepper">
        {etapas.map((etapa, indice) => (
          <li
            key={etapa}
            className="rk-stepper__item"
            aria-current={indice === atual ? 'step' : undefined}
            data-estado={indice < atual ? 'concluida' : indice === atual ? 'atual' : 'pendente'}
          >
            <span className="rk-stepper__numero" aria-hidden="true">
              {indice + 1}
            </span>
            <span className="rk-stepper__rotulo">
              {etapa}
              <span className="rk-sr-only">
                {indice < atual ? ' (concluída)' : indice === atual ? ' (etapa atual)' : ''}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </nav>
  );
}

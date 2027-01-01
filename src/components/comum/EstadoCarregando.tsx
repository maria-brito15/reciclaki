interface EstadoCarregandoProps {
  mensagem?: string;
}

export function EstadoCarregando({ mensagem = 'Carregando...' }: EstadoCarregandoProps) {
  return (
    <div className="rk-estado-carregando" role="status" aria-busy="true">
      <span className="rk-spinner" aria-hidden="true" />
      <span>{mensagem}</span>
    </div>
  );
}

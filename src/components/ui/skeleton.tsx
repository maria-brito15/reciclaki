interface SkeletonProps {
  /** Altura reservada (px) para o layout não pular quando o conteúdo chega. */
  altura?: number;
  rotulo?: string;
  quantidade?: number;
}

/** Placeholder de carregamento com o tamanho aproximado do conteúdo final. */
export function Skeleton({ altura = 96, rotulo = 'Carregando...', quantidade = 1 }: SkeletonProps) {
  return (
    <div className="rk-skeleton-grupo" role="status" aria-busy="true" aria-label={rotulo}>
      {Array.from({ length: quantidade }, (_, indice) => (
        <div key={indice} className="rk-skeleton" style={{ height: altura }} />
      ))}
    </div>
  );
}

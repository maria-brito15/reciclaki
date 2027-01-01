import type { ReactNode } from 'react';

interface PageHeaderProps {
  titulo: string;
  descricao?: string;
  acoes?: ReactNode;
}

/** Cabeçalho de página: o único `h1` da tela, com descrição e ações. */
export function PageHeader({ titulo, descricao, acoes }: PageHeaderProps) {
  return (
    <div className="rk-page-header">
      <div className="rk-page-header__texto">
        <h1>{titulo}</h1>
        {descricao ? <p>{descricao}</p> : null}
      </div>
      {acoes ? <div className="rk-acoes">{acoes}</div> : null}
    </div>
  );
}

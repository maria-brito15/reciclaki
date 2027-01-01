import { Button } from './button';

interface PaginacaoProps {
  pagina: number;
  limite: number;
  total: number;
  aoMudar: (pagina: number) => void;
  /** Singular e plural dos itens, ex.: ['denúncia', 'denúncias']. */
  rotuloItens?: [string, string];
  desabilitado?: boolean;
}

export function Paginacao({
  pagina,
  limite,
  total,
  aoMudar,
  rotuloItens = ['item', 'itens'],
  desabilitado,
}: PaginacaoProps) {
  const totalPaginas = Math.max(1, Math.ceil(total / limite));

  return (
    <nav className="rk-paginacao" aria-label="Paginação">
      <span data-testid="total-itens">
        {total} {total === 1 ? rotuloItens[0] : rotuloItens[1]}
      </span>
      <div className="rk-acoes">
        <Button
          variante="contorno"
          disabled={desabilitado || pagina <= 1}
          onClick={() => aoMudar(pagina - 1)}
        >
          Anterior
        </Button>
        <span aria-live="polite" data-testid="pagina-atual">
          Página {pagina} de {totalPaginas}
        </span>
        <Button
          variante="contorno"
          disabled={desabilitado || pagina >= totalPaginas}
          onClick={() => aoMudar(pagina + 1)}
        >
          Próxima
        </Button>
      </div>
    </nav>
  );
}

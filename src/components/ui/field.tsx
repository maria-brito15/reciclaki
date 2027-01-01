import { CircleAlert } from 'lucide-react';
import { useId, type ReactElement, type ReactNode } from 'react';
import { Label } from './label';

interface CampoProps {
  rotulo: string;
  erro?: string;
  ajuda?: ReactNode;
  /** Recebe `id`, `aria-invalid` e `aria-describedby` já ligados ao rótulo, dica e erro. */
  children: (props: {
    id: string;
    'aria-invalid': boolean;
    'aria-describedby'?: string;
  }) => ReactElement;
}

/** Campo genérico: rótulo persistente, dica e mensagem de erro associados ao controle. */
export function Campo({ rotulo, erro, ajuda, children }: CampoProps) {
  const id = useId();
  const idAjuda = `${id}-ajuda`;
  const idErro = `${id}-erro`;
  const descricoes = [ajuda ? idAjuda : null, erro ? idErro : null].filter(Boolean).join(' ');

  return (
    <div className="rk-campo">
      <Label htmlFor={id}>{rotulo}</Label>
      {children({
        id,
        'aria-invalid': Boolean(erro),
        'aria-describedby': descricoes || undefined,
      })}
      {ajuda ? (
        <p className="rk-campo__dica" id={idAjuda}>
          {ajuda}
        </p>
      ) : null}
      {erro ? (
        <p className="rk-campo__erro" id={idErro} role="alert">
          <CircleAlert size={18} aria-hidden="true" />
          <span>{erro}</span>
        </p>
      ) : null}
    </div>
  );
}

import { CircleAlert } from 'lucide-react';
import type { InputHTMLAttributes } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface CampoTextoProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  rotulo: string;
  erro?: string;
  dica?: string;
}

/** Campo com rótulo persistente, dica opcional e erro ligado por `aria-describedby`. */
export function CampoTexto({ id, rotulo, erro, dica, ...resto }: CampoTextoProps) {
  const ids = [dica ? `${id}-dica` : null, erro ? `${id}-erro` : null].filter(Boolean).join(' ');

  return (
    <div className="rk-campo">
      <Label htmlFor={id}>{rotulo}</Label>
      {dica ? (
        <p className="rk-campo__dica" id={`${id}-dica`}>
          {dica}
        </p>
      ) : null}
      <Input id={id} aria-invalid={Boolean(erro)} aria-describedby={ids || undefined} {...resto} />
      {erro ? (
        <p className="rk-campo__erro" id={`${id}-erro`} role="alert">
          <CircleAlert size={18} aria-hidden="true" />
          <span>{erro}</span>
        </p>
      ) : null}
    </div>
  );
}

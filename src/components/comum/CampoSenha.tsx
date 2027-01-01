'use client';

import { CircleAlert, Eye, EyeOff } from 'lucide-react';
import { forwardRef, useState, type InputHTMLAttributes } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface CampoSenhaProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  id: string;
  rotulo: string;
  erro?: string;
  dica?: string;
}

export const CampoSenha = forwardRef<HTMLInputElement, CampoSenhaProps>(function CampoSenha(
  { id, rotulo, erro, dica, ...resto },
  ref,
) {
  const [visivel, setVisivel] = useState(false);
  const ids = [dica ? `${id}-dica` : null, erro ? `${id}-erro` : null].filter(Boolean).join(' ');

  return (
    <div className="rk-campo">
      <Label htmlFor={id}>{rotulo}</Label>
      {dica ? (
        <p className="rk-campo__dica" id={`${id}-dica`}>
          {dica}
        </p>
      ) : null}
      <div style={{ position: 'relative' }}>
        <Input
          ref={ref}
          id={id}
          type={visivel ? 'text' : 'password'}
          aria-invalid={Boolean(erro)}
          aria-describedby={ids || undefined}
          style={{ paddingRight: '3rem' }}
          {...resto}
        />
        <button
          type="button"
          className="rk-btn rk-btn--fantasma"
          style={{
            position: 'absolute',
            right: 4,
            top: '50%',
            transform: 'translateY(-50%)',
            minWidth: 40,
            minHeight: 40,
            padding: 0,
          }}
          aria-label={visivel ? 'Ocultar senha' : 'Mostrar senha'}
          aria-pressed={visivel}
          onClick={() => setVisivel((v) => !v)}
        >
          {visivel ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
        </button>
      </div>
      {erro ? (
        <p className="rk-campo__erro" id={`${id}-erro`} role="alert">
          <CircleAlert size={18} aria-hidden="true" />
          <span>{erro}</span>
        </p>
      ) : null}
    </div>
  );
});

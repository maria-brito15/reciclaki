import * as React from 'react';

export type VarianteBadge = 'neutro' | 'sucesso' | 'alerta' | 'erro' | 'info';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variante?: VarianteBadge;
}

export function Badge({ variante = 'neutro', className, ...props }: BadgeProps) {
  return (
    <span
      className={['rk-badge', `rk-badge--${variante}`, className].filter(Boolean).join(' ')}
      {...props}
    />
  );
}

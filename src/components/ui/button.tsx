import * as React from 'react';

export type VarianteBotao =
  | 'primario'
  | 'laranja'
  | 'acento'
  | 'amarelo'
  | 'contorno'
  | 'sutil'
  | 'fantasma'
  | 'perigo'
  | 'tinta';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: VarianteBotao;
  tamanho?: 'padrao' | 'grande';
  bloco?: boolean;
  carregando?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      type = 'button',
      variante = 'primario',
      tamanho = 'padrao',
      bloco,
      carregando,
      disabled,
      className,
      children,
      ...props
    },
    ref,
  ) => (
    <button
      ref={ref}
      type={type}
      disabled={disabled || carregando}
      aria-busy={carregando || undefined}
      className={[
        'rk-btn',
        `rk-btn--${variante}`,
        tamanho === 'grande' ? 'rk-btn--grande' : null,
        bloco ? 'rk-btn--bloco' : null,
        carregando ? 'rk-btn--carregando' : null,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {carregando ? <span className="rk-spinner rk-spinner--sm" aria-hidden="true" /> : null}
      {children}
    </button>
  ),
);
Button.displayName = 'Button';

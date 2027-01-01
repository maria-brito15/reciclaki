import Link from 'next/link';
import type { ComponentProps } from 'react';
import type { VarianteBotao } from './button';

type LinkBotaoProps = ComponentProps<typeof Link> & {
  variante?: VarianteBotao;
  tamanho?: 'padrao' | 'grande';
  bloco?: boolean;
};

/** Link de navegação com a aparência de um Button (mesma altura e foco). */
export function LinkBotao({
  variante = 'primario',
  tamanho = 'padrao',
  bloco,
  className,
  ...props
}: LinkBotaoProps) {
  return (
    <Link
      className={[
        'rk-btn',
        `rk-btn--${variante}`,
        tamanho === 'grande' ? 'rk-btn--grande' : null,
        bloco ? 'rk-btn--bloco' : null,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    />
  );
}

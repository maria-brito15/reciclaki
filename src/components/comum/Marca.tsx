import Image from 'next/image';
import Link from 'next/link';

/** Símbolo e nome do Reciclaki: uma lixeira aberta com as quatro cores da coleta seletiva. */
export function Marca({ href = '/', clara = false }: { href?: string; clara?: boolean }) {
  return (
    <Link
      href={href}
      className={clara ? 'rk-brand rk-brand--clara' : 'rk-brand'}
      aria-label="Reciclaki — página inicial"
    >
      <Image src="/marca.svg" alt="" width={32} height={32} priority={!clara} unoptimized />
      <span className="rk-brand-title">Reciclaki</span>
    </Link>
  );
}

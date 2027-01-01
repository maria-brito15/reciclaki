'use client';

import { ImageOff } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';

interface ImagemComFallbackProps {
  src: string;
  alt: string;
  largura?: number;
  altura?: number;
}

/** Foto enviada pelo usuário; se a URL não carregar, mostra um aviso em vez de ícone quebrado. */
export function ImagemComFallback({
  src,
  alt,
  largura = 800,
  altura = 600,
}: ImagemComFallbackProps) {
  const [quebrada, setQuebrada] = useState(false);

  if (quebrada) {
    return (
      <div className="rk-imagem-falha" role="img" aria-label={`${alt} (indisponível)`}>
        <ImageOff size={28} aria-hidden="true" />
        <span>Foto indisponível</span>
      </div>
    );
  }

  return (
    <Image
      className="rk-imagem"
      src={src}
      alt={alt}
      width={largura}
      height={altura}
      unoptimized
      onError={() => setQuebrada(true)}
    />
  );
}

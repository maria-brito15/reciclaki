'use client';

import { ImageOff } from 'lucide-react';
import { useEffect, useState } from 'react';

interface ImagemComFallbackProps {
  src: string;
  alt: string;
  largura?: number;
  altura?: number;
}

/** As fotos dos dados de exemplo são desenhos; o nome do arquivo diz qual cena mostrar. */
function cenaDeExemplo(nome: string): string {
  if (/resolvida|limpo/.test(nome)) return 'limpo';
  if (/sugestao|beco/.test(nome)) return 'espaco';
  if (/entrega/.test(nome)) return 'entrega';

  return Number(/\d+/.exec(nome)?.[0] ?? 0) % 2 === 0 ? 'entulho' : 'pneus';
}

export function ImagemComFallback({
  src,
  alt,
  largura = 800,
  altura = 600,
}: ImagemComFallbackProps) {
  const enviada = /\/api\/upload\/arquivo\/.+/.exec(src)?.[0];
  const [endereco, setEndereco] = useState<string | null>(
    enviada
      ? null
      : `${process.env.NEXT_PUBLIC_DEMO_BASE}/fotos/${cenaDeExemplo(src.split('/').pop() ?? '')}.webp`,
  );
  const [quebrada, setQuebrada] = useState(false);

  useEffect(() => {
    if (!enviada) return;

    let url: string | undefined;
    let ativo = true;

    void fetch(enviada).then(async (r) => {
      if (!ativo) return;
      if (!r.ok) return setQuebrada(true);
      url = URL.createObjectURL(await r.blob());
      setEndereco(url);
    });

    return () => {
      ativo = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [enviada]);

  if (quebrada) {
    return (
      <div className="rk-imagem-falha" role="img" aria-label={`${alt} (indisponível)`}>
        <ImageOff size={28} aria-hidden="true" />
        <span>Foto indisponível</span>
      </div>
    );
  }
  if (!endereco) return <div className="rk-imagem-falha" aria-hidden="true" />;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="rk-imagem"
      src={endereco}
      alt={enviada ? alt : `${alt} (ilustração)`}
      width={largura}
      height={altura}
      onError={() => setQuebrada(true)}
    />
  );
}

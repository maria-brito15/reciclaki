'use client';

import { Camera, ImagePlus } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useUpload } from '@/hooks/useUpload';
import { mensagemDeErro } from '@/lib/fetcher';
import { ACCEPT_FOTO } from '@/lib/foto';
import { ImagemComFallback } from './ImagemComFallback';

interface CampoFotoProps {
  valor?: string | null;
  aoMudar: (url: string | null) => void;
  rotulo?: string;
  obrigatoria?: boolean;
  /** Mensagem de validação vinda do formulário. */
  erro?: string;
}

/**
 * Envio de foto (JPEG/PNG/WebP até 4 MB) com duas opções independentes:
 * tirar uma foto com a câmera ou escolher uma imagem da galeria. O `capture` fica apenas no
 * input da câmera: num input único ele impede o aparelho de abrir a galeria.
 */
export function CampoFoto({ valor, aoMudar, rotulo = 'Foto', obrigatoria, erro }: CampoFotoProps) {
  const id = useId();
  const galeria = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const enviando = useRef(false);
  const upload = useUpload();
  const [mensagemUpload, setMensagemUpload] = useState<string | null>(null);
  const [previa, setPrevia] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState(false);

  useEffect(() => {
    return () => {
      if (previa) URL.revokeObjectURL(previa);
    };
  }, [previa]);

  async function aoEscolher(arquivo: File | undefined) {
    if (galeria.current) galeria.current.value = '';
    if (camera.current) camera.current.value = '';

    if (!arquivo || enviando.current) return;

    enviando.current = true;
    setMensagemUpload(null);
    setSucesso(false);
    setPrevia(URL.createObjectURL(arquivo));

    try {
      const url = await upload.mutateAsync(arquivo);

      aoMudar(url);
      setSucesso(true);
    } catch (e) {
      setMensagemUpload(mensagemDeErro(e));
    } finally {
      enviando.current = false;
      setPrevia(null);
    }
  }

  function remover() {
    setSucesso(false);
    setMensagemUpload(null);
    aoMudar(null);
  }

  const ocupado = upload.isPending;
  const mensagemErro = mensagemUpload ?? erro;
  const idsDescricao = [`${id}-ajuda`, mensagemErro ? `${id}-erro` : null]
    .filter(Boolean)
    .join(' ');
  const propsInput = {
    className: 'rk-sr-only',
    type: 'file' as const,
    accept: ACCEPT_FOTO,
    disabled: ocupado,
    'aria-describedby': idsDescricao,
    'aria-invalid': Boolean(mensagemErro),
  };

  return (
    <div className="rk-campo-foto">
      <span className="rk-label" id={`${id}-rotulo`}>
        {rotulo}
        {obrigatoria ? ' *' : ''}
      </span>

      {previa ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="rk-imagem rk-campo-foto__previa" src={previa} alt="Prévia da foto escolhida" />
      ) : valor ? (
        <ImagemComFallback src={valor} alt="Foto enviada" />
      ) : null}

      <div className="rk-campo-foto__acoes">
        <input
          {...propsInput}
          ref={camera}
          id={`${id}-camera`}
          capture="environment"
          data-testid="campo-foto-camera"
          aria-label={`${rotulo}: tirar foto com a câmera`}
          onChange={(e) => void aoEscolher(e.target.files?.[0])}
        />
        <label
          htmlFor={`${id}-camera`}
          className="rk-btn rk-btn--contorno"
          aria-disabled={ocupado || undefined}
        >
          <Camera size={20} aria-hidden="true" />
          Tirar foto
        </label>

        <input
          {...propsInput}
          ref={galeria}
          id={id}
          data-testid="campo-foto"
          aria-label={`${rotulo}: escolher da galeria`}
          onChange={(e) => void aoEscolher(e.target.files?.[0])}
        />
        <label
          htmlFor={id}
          className="rk-btn rk-btn--contorno"
          aria-disabled={ocupado || undefined}
        >
          <ImagePlus size={20} aria-hidden="true" />
          Escolher da galeria
        </label>

        {valor && !ocupado ? (
          <Button variante="fantasma" onClick={remover}>
            Remover foto
          </Button>
        ) : null}
      </div>

      <div role="status" aria-live="polite">
        {ocupado ? (
          <span>
            <span className="rk-spinner rk-spinner--sm" aria-hidden="true" /> Enviando foto...
          </span>
        ) : sucesso && valor ? (
          <span className="rk-campo__dica">Foto enviada com sucesso.</span>
        ) : null}
      </div>

      <p className="rk-campo__dica" id={`${id}-ajuda`}>
        JPG, PNG ou WebP, até 4 MB.
      </p>
      {mensagemErro ? (
        <p className="rk-campo__erro" id={`${id}-erro`} role="alert">
          {mensagemErro}
        </p>
      ) : null}
    </div>
  );
}

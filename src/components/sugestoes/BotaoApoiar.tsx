'use client';

import { ThumbsUp } from 'lucide-react';
import { useId } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { useApoiarSugestao } from '@/hooks/useSugestoes';
import { mensagemDeErro } from '@/lib/fetcher';

interface BotaoApoiarProps {
  sugestaoId: string;
  apoiadaPorMim: boolean;
  /** O autor da sugestão não pode apoiá-la. */
  desabilitado?: boolean;
}

export function BotaoApoiar({ sugestaoId, apoiadaPorMim, desabilitado }: BotaoApoiarProps) {
  const apoiar = useApoiarSugestao();
  const toast = useToast();
  const idExplicacao = useId();

  async function aoClicar() {
    try {
      await apoiar.mutateAsync(sugestaoId);
      toast.sucesso('Apoio registrado. Obrigado!');
    } catch (e) {
      toast.erro(mensagemDeErro(e));
    }
  }

  if (apoiadaPorMim) {
    return <Button disabled>Você apoiou esta ideia</Button>;
  }

  return (
    <>
      <Button
        carregando={apoiar.isPending}
        disabled={desabilitado}
        aria-describedby={desabilitado ? idExplicacao : undefined}
        onClick={() => void aoClicar()}
      >
        <ThumbsUp size={18} aria-hidden="true" />
        {apoiar.isPending ? 'Apoiando...' : 'Apoiar esta ideia'}
      </Button>
      {desabilitado ? (
        <span className="rk-dica" id={idExplicacao}>
          Você enviou esta sugestão e não pode apoiá-la.
        </span>
      ) : null}
    </>
  );
}

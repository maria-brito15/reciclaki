// src/components/gestor/BotaoAvancarStatus.tsx
'use client';

import { useState } from 'react';
import { CampoFoto } from '@/components/comum/CampoFoto';
import {
  PROXIMA_SITUACAO_DENUNCIA,
  ROTULO_SITUACAO_DENUNCIA,
} from '@/components/denuncias/situacoes';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';
import { useAvancarDenuncia } from '@/hooks/useGestorDenuncias';
import { descreverErroAvanco, MENSAGEM_FOTO_OBRIGATORIA } from '@/lib/denuncias-gestor';
import type { DenunciaGestor, SituacaoDenuncia } from '@/types/api';

interface BotaoAvancarStatusProps {
  denuncia: Pick<DenunciaGestor, 'id' | 'situacao'>;
}

export function BotaoAvancarStatus({ denuncia }: BotaoAvancarStatusProps) {
  const avancar = useAvancarDenuncia();
  const toast = useToast();
  const [dialogoAberto, setDialogoAberto] = useState(false);
  const [foto, setFoto] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const proxima = PROXIMA_SITUACAO_DENUNCIA[denuncia.situacao];

  if (!proxima) return <Badge variante="sucesso">Denúncia resolvida</Badge>;

  const exigeFoto = proxima === 'RESOLVIDA';
  const rotuloProxima = ROTULO_SITUACAO_DENUNCIA[proxima];

  function fecharDialogo() {
    setDialogoAberto(false);
    setFoto(null);
  }

  async function enviar(situacao: SituacaoDenuncia, fotoUrl?: string) {
    setErro(null);

    try {
      await avancar.mutateAsync({ id: denuncia.id, situacao, fotoUrl });
      fecharDialogo();
      toast.sucesso(`Denúncia atualizada para ${ROTULO_SITUACAO_DENUNCIA[situacao]}.`);
    } catch (e) {
      const { mensagem, manterDialogo } = descreverErroAvanco(e);

      setErro(mensagem);
      toast.erro(mensagem);
      if (!manterDialogo) fecharDialogo();
    }
  }

  function aoClicarAvancar() {
    if (exigeFoto) {
      setErro(null);
      setDialogoAberto(true);

      return;
    }

    void enviar(proxima as SituacaoDenuncia);
  }

  function aoConfirmarResolucao() {
    if (!foto) return;

    void enviar('RESOLVIDA', foto);
  }

  return (
    <div>
      <Button
        onClick={aoClicarAvancar}
        carregando={avancar.isPending}
        data-testid="botao-avancar"
      >
        Avançar para {rotuloProxima}
      </Button>

      {erro && !dialogoAberto ? (
        <p className="rk-alerta" role="alert" data-testid="erro-avanco">
          {erro}
        </p>
      ) : null}

      {exigeFoto ? (
        <Dialog
          aberto={dialogoAberto}
          aoFechar={fecharDialogo}
          bloqueado={avancar.isPending}
          titulo="Resolver denúncia"
          descricao="Envie uma foto que comprove a resolução da ocorrência."
        >
          <div className="rk-campo">
            <CampoFoto obrigatoria rotulo="Foto de comprovação" valor={foto} aoMudar={setFoto} />
            {!foto ? (
              <p className="rk-campo__dica" id="aviso-foto-obrigatoria">
                {MENSAGEM_FOTO_OBRIGATORIA}
              </p>
            ) : null}
            {erro ? (
              <p className="rk-alerta" role="alert" data-testid="erro-avanco">
                {erro}
              </p>
            ) : null}
            <Button
              onClick={aoConfirmarResolucao}
              disabled={!foto}
              carregando={avancar.isPending}
              aria-describedby={foto ? undefined : 'aviso-foto-obrigatoria'}
              data-testid="confirmar-resolucao"
            >
              Confirmar resolução
            </Button>
          </div>
        </Dialog>
      ) : null}
    </div>
  );
}

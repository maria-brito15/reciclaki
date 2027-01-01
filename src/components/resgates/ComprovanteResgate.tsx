'use client';

import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatarDataHora } from '@/lib/formatadores';
import type { Resgate } from '@/types/api';
import { ROTULO_SITUACAO_RESGATE, rotuloPontos } from './rotulos';

interface ComprovanteResgateProps {
  resgate: Resgate & { usuarioNome?: string };
  titulo?: string;
}

export function ComprovanteResgate({
  resgate,
  titulo = 'Comprovante de resgate',
}: ComprovanteResgateProps) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(resgate.codigo);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 3000);
    } catch {
      setCopiado(false);
    }
  }

  return (
    <article className="rk-voucher" aria-labelledby="comprovante-titulo">
      <h2 id="comprovante-titulo">{titulo}</h2>
      <div className="rk-voucher__codigo">
        <p>Código do resgate</p>
        <p>
          <strong>{resgate.codigo}</strong>
        </p>
        <Button variante="contorno" onClick={() => void copiar()}>
          {copiado ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
          {copiado ? 'Código copiado' : 'Copiar código'}
        </Button>
        <span className="rk-sr-only" role="status">
          {copiado ? 'Código copiado' : ''}
        </span>
      </div>
      <dl className="rk-dl">
        <dt>Recompensa</dt>
        <dd>{resgate.descricao}</dd>
        {resgate.usuarioNome ? (
          <>
            <dt>Resgatado por</dt>
            <dd>{resgate.usuarioNome}</dd>
          </>
        ) : null}
        <dt>Data do resgate</dt>
        <dd>{formatarDataHora(resgate.dataHora)}</dd>
        <dt>Pontos utilizados</dt>
        <dd>{rotuloPontos(resgate.pontosUtilizados)}</dd>
        <dt>Situação</dt>
        <dd>
          <Badge variante={resgate.situacao === 'DISPONIVEL' ? 'sucesso' : 'neutro'}>
            {ROTULO_SITUACAO_RESGATE[resgate.situacao]}
          </Badge>
        </dd>
      </dl>
      {resgate.situacao === 'DISPONIVEL' ? (
        <p className="rk-dica">
          Apresente este código ao gestor para receber o benefício. A entrega acontece fora do
          sistema.
        </p>
      ) : null}
    </article>
  );
}

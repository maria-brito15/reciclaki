import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { LinkBotao } from '@/components/ui/link-botao';
import { formatarData } from '@/lib/formatadores';
import type { Recompensa } from '@/types/api';
import { rotuloPontos } from './rotulos';

export type AcaoRecompensa =
  | { tipo: 'nenhuma' }
  | { tipo: 'entrar' }
  | { tipo: 'resgatar'; saldoPontos: number; aoResgatar: (recompensa: Recompensa) => void };

interface CardRecompensaProps {
  recompensa: Recompensa;
  acao: AcaoRecompensa;
}

const LINK_ENTRAR = `/entrar?proxima=${encodeURIComponent('/recompensas')}`;

export function CardRecompensa({ recompensa, acao }: CardRecompensaProps) {
  const titulo = `recompensa-${recompensa.id}`;
  const explicacao = `${titulo}-explicacao`;
  const faltam =
    acao.tipo === 'resgatar' ? Math.max(0, recompensa.custoPontos - acao.saldoPontos) : 0;

  return (
    <article
      className="rk-recompensa"
      data-estado={recompensa.vencida ? 'vencida' : faltam > 0 ? 'insuficiente' : 'disponivel'}
      aria-labelledby={titulo}
    >
      <h3 id={titulo}>{recompensa.descricao}</h3>
      <p className="rk-recompensa__custo">Custa {rotuloPontos(recompensa.custoPontos)}</p>
      {recompensa.vencida ? (
        <p>
          <Badge variante="erro">Vencida</Badge> em {formatarData(recompensa.dataValidade)}
        </p>
      ) : (
        <p>Válida até {formatarData(recompensa.dataValidade)}</p>
      )}
      {recompensa.vencida ? (
        <p className="rk-dica" id={explicacao}>
          Esta recompensa não pode mais ser resgatada.
        </p>
      ) : acao.tipo === 'entrar' ? (
        <LinkBotao variante="laranja" href={LINK_ENTRAR}>
          Entrar para resgatar
        </LinkBotao>
      ) : acao.tipo === 'resgatar' ? (
        <>
          <Button
            onClick={() => acao.aoResgatar(recompensa)}
            disabled={faltam > 0}
            aria-label={`Resgatar ${recompensa.descricao}`}
            aria-describedby={faltam > 0 ? explicacao : undefined}
          >
            Resgatar
          </Button>
          {faltam > 0 ? (
            <p className="rk-dica" id={explicacao}>
              Faltam {rotuloPontos(faltam)} para resgatar.
            </p>
          ) : null}
        </>
      ) : null}
    </article>
  );
}

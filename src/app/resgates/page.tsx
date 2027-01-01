// src/app/resgates/page.tsx
'use client';

import Link from 'next/link';
import { EstadoCarregando } from '@/components/comum/EstadoCarregando';
import { EstadoErro } from '@/components/comum/EstadoErro';
import { EstadoVazio } from '@/components/comum/EstadoVazio';
import { ROTULO_SITUACAO_RESGATE, rotuloPontos } from '@/components/resgates/rotulos';
import { Badge } from '@/components/ui/badge';
import { LinkBotao } from '@/components/ui/link-botao';
import { PageHeader } from '@/components/ui/page-header';
import { useMeusResgates } from '@/hooks/useResgates';
import { mensagemDeErro } from '@/lib/fetcher';
import { formatarDataHora } from '@/lib/formatadores';

export default function MeusResgatesPage() {
  const consulta = useMeusResgates();

  return (
    <section>
      <PageHeader
        titulo="Meus resgates"
        descricao="Códigos das recompensas que você já resgatou."
        acoes={
          <LinkBotao variante="laranja" href="/recompensas">
            Ver recompensas
          </LinkBotao>
        }
      />
      {consulta.isPending ? (
        <EstadoCarregando mensagem="Carregando seus resgates..." />
      ) : consulta.isError ? (
        <EstadoErro
          mensagem={mensagemDeErro(consulta.error)}
          aoTentarDeNovo={() => void consulta.refetch()}
        />
      ) : consulta.data.length === 0 ? (
        <EstadoVazio
          titulo="Você ainda não resgatou nada"
          mensagem="Troque seus pontos por uma recompensa e o comprovante aparece aqui."
          acao={
            <LinkBotao variante="laranja" href="/recompensas">
              Ver recompensas
            </LinkBotao>
          }
        />
      ) : (
        <ul className="rk-lista">
          {consulta.data.map((resgate) => (
            <li key={resgate.id}>
              <article className="rk-item-card">
                <h2>
                  <Link href={`/resgates/${resgate.codigo}`}>{resgate.codigo}</Link>
                </h2>
                <p>{resgate.descricao}</p>
                <p>
                  {formatarDataHora(resgate.dataHora)} · {rotuloPontos(resgate.pontosUtilizados)}
                </p>
                <p>
                  Situação:{' '}
                  <Badge variante={resgate.situacao === 'DISPONIVEL' ? 'sucesso' : 'neutro'}>
                    {ROTULO_SITUACAO_RESGATE[resgate.situacao]}
                  </Badge>
                </p>
              </article>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

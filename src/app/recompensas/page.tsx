// src/app/recompensas/page.tsx
'use client';

import { useMemo, useState } from 'react';
import { EstadoCarregando } from '@/components/comum/EstadoCarregando';
import { EstadoErro } from '@/components/comum/EstadoErro';
import { EstadoVazio } from '@/components/comum/EstadoVazio';
import { CardRecompensa, type AcaoRecompensa } from '@/components/resgates/CardRecompensa';
import { ConfirmarResgate } from '@/components/resgates/ConfirmarResgate';
import { rotuloPontos } from '@/components/resgates/rotulos';
import { LinkBotao } from '@/components/ui/link-botao';
import { PageHeader } from '@/components/ui/page-header';
import { useMe } from '@/hooks/useMe';
import { useRecompensas } from '@/hooks/useResgates';
import { mensagemDeErro } from '@/lib/fetcher';
import type { Recompensa } from '@/types/api';

export default function RecompensasPage() {
  const consulta = useRecompensas();
  const { usuario, isPending: carregandoUsuario } = useMe();
  const [escolhida, setEscolhida] = useState<Recompensa | null>(null);

  const recompensas = useMemo(
    () =>
      [...(consulta.data ?? [])].sort(
        (a, b) => Number(a.vencida) - Number(b.vencida) || a.custoPontos - b.custoPontos,
      ),
    [consulta.data],
  );
  const participante = usuario && usuario.perfil !== 'GESTOR' ? usuario : null;

  function acaoDoCard(): AcaoRecompensa {
    if (carregandoUsuario || usuario?.perfil === 'GESTOR') return { tipo: 'nenhuma' };
    if (!participante) return { tipo: 'entrar' };

    return { tipo: 'resgatar', saldoPontos: participante.saldoPontos, aoResgatar: setEscolhida };
  }

  return (
    <section>
      <PageHeader
        titulo="Recompensas"
        descricao="Troque seus pontos acumulados na reciclagem por benefícios."
        acoes={
          participante ? (
            <LinkBotao variante="contorno" href="/resgates">
              Meus resgates
            </LinkBotao>
          ) : null
        }
      />

      {participante ? (
        <div className="rk-saldo-bar">
          <p>
            Seu saldo disponível: <strong>{rotuloPontos(participante.saldoPontos)}</strong>
          </p>
        </div>
      ) : null}

      {consulta.isPending ? (
        <EstadoCarregando mensagem="Carregando recompensas..." />
      ) : consulta.isError ? (
        <EstadoErro
          mensagem={mensagemDeErro(consulta.error)}
          aoTentarDeNovo={() => void consulta.refetch()}
        />
      ) : recompensas.length === 0 ? (
        <EstadoVazio
          titulo="Nenhuma recompensa por enquanto"
          mensagem="Assim que houver recompensas disponíveis, elas aparecem aqui."
        />
      ) : (
        <ul className="rk-cards-grid">
          {recompensas.map((recompensa) => (
            <li key={recompensa.id}>
              <CardRecompensa recompensa={recompensa} acao={acaoDoCard()} />
            </li>
          ))}
        </ul>
      )}
      {escolhida && participante ? (
        <ConfirmarResgate
          key={escolhida.id}
          recompensa={escolhida}
          saldoAtual={participante.saldoPontos}
          aoFechar={() => setEscolhida(null)}
        />
      ) : null}
    </section>
  );
}

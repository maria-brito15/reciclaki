// src/components/catador/HistoricoEntregas.tsx
'use client';

import { EstadoCarregando } from '@/components/comum/EstadoCarregando';
import { formatarData, formatarKg, formatarPontos, mesEAnoEmSaoPaulo } from '@/lib/formatadores';
import type { Descarte, Pagina } from '@/types/api';

interface HistoricoEntregasProps {
  historico: Pagina<Descarte> | undefined;
  carregando: boolean;
  falhou: boolean;
}

const pesoDoDescarte = (d: Descarte) => d.itens.reduce((soma, item) => soma + item.pesoKg, 0);

function ResumoDoMes({ entregas }: { entregas: Descarte[] }) {
  const agora = mesEAnoEmSaoPaulo(new Date());
  const doMes = entregas.filter((d) => {
    const data = mesEAnoEmSaoPaulo(d.dataHora);

    return data.mes === agora.mes && data.ano === agora.ano;
  });
  const kg = doMes.reduce((soma, d) => soma + pesoDoDescarte(d), 0);
  const pontos = doMes.reduce((soma, d) => soma + d.pontosGerados, 0);

  return (
    <div className="rk-catador__mes">
      <p>Total entregue no mês</p>
      <p className="rk-catador__mes-kg">{formatarKg(kg)}</p>
      <p>
        {doMes.length} {doMes.length === 1 ? 'entrega' : 'entregas'} · {formatarPontos(pontos)}{' '}
        pontos
      </p>
    </div>
  );
}

export function HistoricoEntregas({ historico, carregando, falhou }: HistoricoEntregasProps) {
  const entregas = historico?.itens ?? [];
  const incompleto = historico !== undefined && historico.total > entregas.length;

  return (
    <aside aria-labelledby="historico" className="rk-catador__historico">
      <h2 id="historico">Quanto entreguei</h2>

      <ResumoDoMes entregas={entregas} />
      {incompleto ? <p>Considerando as últimas {entregas.length} entregas.</p> : null}

      <h3>Entregas recentes</h3>

      {carregando ? (
        <EstadoCarregando mensagem="Carregando histórico..." />
      ) : falhou ? (
        <p className="rk-aviso rk-aviso--erro" role="alert">
          Não foi possível carregar o histórico. Tente novamente.
        </p>
      ) : entregas.length === 0 ? (
        <p>Você ainda não registrou nenhuma entrega.</p>
      ) : (
        <div className="rk-lista">
          {entregas.map((d) => (
            <article key={d.id} className="rk-catador__entrega">
              <div className="rk-catador__entrega-topo">
                <p>{formatarKg(pesoDoDescarte(d))}</p>
                <p className="rk-catador__pontos">+{formatarPontos(d.pontosGerados)} pontos</p>
              </div>
              <p>
                <strong>{d.pontoNome}</strong>
              </p>
              <p>{formatarData(d.dataHora)}</p>
              <ul className="rk-lista-texto">
                {d.itens.map((item) => (
                  <li key={item.tipoMaterialId}>
                    {item.nome}: {formatarKg(item.pesoKg)}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      )}
    </aside>
  );
}

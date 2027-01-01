// src/components/catador/SeletorPontoEntrega.tsx
'use client';

import { EstadoCarregando } from '@/components/comum/EstadoCarregando';
import type { Ponto } from '@/types/api';

interface SeletorPontoEntregaProps {
  pontos: Ponto[];
  carregando: boolean;
  falhou: boolean;
  valor: string | null;
  aoEscolher: (id: string) => void;
  erro?: string;
}

/** Escolha do ponto: radios nativos (setas navegam) estilizados como cartões grandes. */
export function SeletorPontoEntrega({
  pontos,
  carregando,
  falhou,
  valor,
  aoEscolher,
  erro,
}: SeletorPontoEntregaProps) {
  return (
    <section aria-labelledby="ponto" className="rk-catador__secao">
      <h2 id="ponto">1. Ponto de entrega</h2>

      {carregando ? (
        <EstadoCarregando mensagem="Carregando pontos..." />
      ) : falhou ? (
        <p className="rk-aviso rk-aviso--erro" role="alert">
          Não foi possível carregar os pontos de coleta. Tente novamente.
        </p>
      ) : pontos.length === 0 ? (
        <p>Nenhum ponto de coleta ativo disponível.</p>
      ) : (
        <div role="radiogroup" aria-labelledby="ponto" className="rk-catador__pontos">
          {pontos.map((p) => (
            <label key={p.id} className="rk-opcao rk-opcao--grande">
              <input
                className="rk-radio"
                type="radio"
                name="ponto-entrega"
                value={p.id}
                checked={valor === p.id}
                onChange={() => aoEscolher(p.id)}
              />
              <span>
                <strong>{p.nome}</strong>
                <span className="rk-opcao__dica">{p.endereco.bairro}</span>
              </span>
            </label>
          ))}
        </div>
      )}

      {erro ? (
        <p className="rk-campo__erro" role="alert">
          {erro}
        </p>
      ) : null}
    </section>
  );
}

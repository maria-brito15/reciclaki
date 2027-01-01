// src/components/catador/SeletorMateriaisEntrega.tsx
'use client';

import { Minus, Plus } from 'lucide-react';
import { formatarKg } from '@/lib/formatadores';
import type { MaterialAceito } from '@/types/api';
import { lerPeso, PESO_MAXIMO_KG } from './peso';

interface SeletorMateriaisEntregaProps {
  materiais: MaterialAceito[];
  pesos: Record<string, string>;
  errosPeso: Record<string, string>;
  erro?: string;
  aoAlternar: (id: string) => void;
  aoMudarPeso: (id: string, texto: string) => void;
  aoAjustarPeso: (id: string, direcao: 1 | -1) => void;
  aoSairDoPeso: (id: string) => void;
}

export function SeletorMateriaisEntrega({
  materiais,
  pesos,
  errosPeso,
  erro,
  aoAlternar,
  aoMudarPeso,
  aoAjustarPeso,
  aoSairDoPeso,
}: SeletorMateriaisEntregaProps) {
  const selecionados = Object.keys(pesos);
  const pesoTotal = selecionados.reduce((soma, id) => soma + (lerPeso(pesos[id] ?? '') ?? 0), 0);

  return (
    <>
      <section aria-labelledby="materiais" className="rk-catador__secao">
        <h2 id="materiais">Materiais aceitos</h2>
        <div className="rk-catador__chips">
          {materiais.map((m) => {
            const ativo = m.tipoMaterialId in pesos;

            return (
              <button
                key={m.tipoMaterialId}
                type="button"
                aria-pressed={ativo}
                className="rk-chip rk-chip--grande"
                onClick={() => aoAlternar(m.tipoMaterialId)}
              >
                {m.nome}
              </button>
            );
          })}
        </div>
        {erro ? (
          <p className="rk-campo__erro" role="alert">
            {erro}
          </p>
        ) : null}
      </section>

      {selecionados.length > 0 ? (
        <section aria-labelledby="peso" className="rk-catador__secao">
          <h2 id="peso">2. Peso de cada um</h2>
          <p>Pode usar fração, como 0,5 kg. Máximo de {PESO_MAXIMO_KG} kg por item.</p>
          <div className="rk-catador__pesos">
            {selecionados.map((id) => {
              const nome = materiais.find((m) => m.tipoMaterialId === id)?.nome ?? id;
              const erroDoItem = errosPeso[id];

              return (
                <div key={id} className="rk-catador__peso">
                  <label className="rk-label" htmlFor={`peso-${id}`}>
                    {nome}
                  </label>
                  <div className="rk-catador__controle">
                    <button
                      type="button"
                      className="rk-catador__passo"
                      aria-label={`Diminuir peso de ${nome}`}
                      onClick={() => aoAjustarPeso(id, -1)}
                    >
                      <Minus size={28} aria-hidden="true" />
                    </button>
                    <input
                      className="rk-input"
                      id={`peso-${id}`}
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      value={pesos[id] ?? ''}
                      aria-invalid={Boolean(erroDoItem)}
                      aria-describedby={erroDoItem ? `erro-peso-${id}` : undefined}
                      onChange={(e) => aoMudarPeso(id, e.target.value)}
                      onBlur={() => aoSairDoPeso(id)}
                    />
                    <span className="rk-catador__unidade" aria-hidden="true">
                      kg
                    </span>
                    <button
                      type="button"
                      className="rk-catador__passo"
                      aria-label={`Aumentar peso de ${nome}`}
                      onClick={() => aoAjustarPeso(id, 1)}
                    >
                      <Plus size={28} aria-hidden="true" />
                    </button>
                  </div>
                  {erroDoItem ? (
                    <p className="rk-campo__erro" id={`erro-peso-${id}`} role="alert">
                      {erroDoItem}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
          <p className="rk-catador__total">Peso total: {formatarKg(pesoTotal)}</p>
        </section>
      ) : null}
    </>
  );
}

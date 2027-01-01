'use client';

import { useState } from 'react';
import { LinkBotao } from '@/components/ui/link-botao';

const LIXEIRAS = [
  { cor: 'azul', nome: 'Papel', feminina: 'azul', itens: 'jornal, caixa, caderno' },
  { cor: 'vermelho', nome: 'Plástico', feminina: 'vermelha', itens: 'garrafa PET, pote, sacola' },
  { cor: 'amarelo', nome: 'Metal', feminina: 'amarela', itens: 'latinha, lata de conserva' },
  { cor: 'verde', nome: 'Vidro', feminina: 'verde', itens: 'garrafa, pote, frasco' },
] as const;

type Cor = (typeof LIXEIRAS)[number]['cor'];

const OBJETOS: { rotulo: string; cor: Cor }[] = [
  { rotulo: 'Caixa de papelão', cor: 'azul' },
  { rotulo: 'Garrafa PET', cor: 'vermelho' },
  { rotulo: 'Latinha', cor: 'amarelo' },
  { rotulo: 'Pote de vidro', cor: 'verde' },
];

/** Abertura da home: a pessoa toca no que tem na mão e a lixeira certa se abre. */
export function Lixeiras() {
  const [aberta, setAberta] = useState<Cor>('vermelho');
  const atual = LIXEIRAS.find((l) => l.cor === aberta) ?? LIXEIRAS[1];

  return (
    <section className="rk-abre" aria-labelledby="titulo-home">
      <div className="rk-container rk-abre__topo">
        <h1 id="titulo-home">Em qual lixeira vai isso?</h1>
        <p>
          Toque no que você tem na mão. O Reciclaki mostra a cor certa e o ponto de coleta em Belo
          Horizonte.
        </p>
        <div className="rk-abre__objetos" role="group" aria-label="O que você tem na mão">
          {OBJETOS.map((o) => (
            <button
              key={o.rotulo}
              type="button"
              aria-pressed={o.cor === aberta}
              onClick={() => setAberta(o.cor)}
            >
              {o.rotulo}
            </button>
          ))}
        </div>

        <div className="rk-abre__lixeiras" role="group" aria-label="Lixeiras">
          {LIXEIRAS.map((l) => (
            <button
              key={l.cor}
              type="button"
              className={`rk-abre__lixeira rk-abre__lixeira--${l.cor}`}
              aria-pressed={l.cor === aberta}
              onClick={() => setAberta(l.cor)}
            >
              <span className="rk-abre__tampa" aria-hidden="true" />
              <span className="rk-abre__corpo">
                <svg aria-hidden="true" viewBox="0 0 58 52" fill="none" stroke="currentColor" strokeWidth="6" strokeLinejoin="round">
                  <path d="M20 20 29 5l9 15M44 29l9 16H36M22 45H5l9-16" />
                </svg>
                <strong>{l.nome}</strong>
                <span>{l.itens}</span>
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="rk-abre__resposta">
        <div className="rk-container">
          <p aria-live="polite">
            {atual.nome} vai na lixeira {atual.feminina}.
          </p>
          <LinkBotao variante="acento" tamanho="grande" href={`/mapa?busca=${encodeURIComponent(atual.nome)}`}>
            Ver pontos no mapa
          </LinkBotao>
        </div>
      </div>
    </section>
  );
}

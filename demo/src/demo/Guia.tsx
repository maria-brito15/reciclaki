'use client';

import { Check } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CONTAS } from './contas';
import { GRUPOS, ROTEIROS } from './funcoes';
import { EM_INGLES, RAIZ, SUFIXO } from './idioma';
import { useTroca } from './useTroca';

const CHAVE = `reciclaki-demo:vistas${SUFIXO}`;
const TELAS = `${RAIZ}/telas${EM_INGLES ? '/en' : ''}`;
const TOTAL = GRUPOS.reduce((n, g) => n + g.funcoes.length, 0);

export function Guia() {
  const { abrindo, abrir } = useTroca();
  const [vistas, setVistas] = useState<string[]>([]);

  useEffect(() => setVistas(JSON.parse(localStorage.getItem(CHAVE) ?? '[]') as string[]), []);

  function marcar(id: string) {
    const novas = [...new Set([...vistas, id])];

    localStorage.setItem(CHAVE, JSON.stringify(novas));
    setVistas(novas);
  }

  return (
    <>
      <nav className="demo-atalhos" aria-label="Funções por perfil">
        {GRUPOS.map((g) => (
          <a key={g.quem} href={`#${g.quem.toLowerCase()}`}>
            {g.titulo} <span>{g.funcoes.length}</span>
          </a>
        ))}
        <p role="status">
          {vistas.length} de {TOTAL} vistas
        </p>
      </nav>

      {GRUPOS.map((g) => (
        <section key={g.quem} id={g.quem.toLowerCase()} className="demo-grupo" aria-labelledby={`t-${g.quem}`}>
          <h2 id={`t-${g.quem}`}>{g.titulo}</h2>
          <p>{g.texto}</p>
          <ul className="demo-grade">
            {g.funcoes.map((f) => (
              <li key={f.id}>
                <button
                  type="button"
                  className="demo-cartao"
                  data-funcao={f.id}
                  aria-busy={abrindo === f.id || undefined}
                  disabled={abrindo !== null}
                  onClick={() => {
                    marcar(f.id);
                    void abrir(g.quem, f.href, f.id);
                  }}
                >
                  <span className="demo-cartao__tela">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`${TELAS}/${f.id}.webp`} alt="" width={360} height={450} loading="lazy" />
                    {vistas.includes(f.id) ? (
                      <span className="demo-cartao__vista">
                        <Check size={16} aria-hidden="true" /> Vista
                      </span>
                    ) : null}
                  </span>
                  <span className="demo-cartao__titulo">{abrindo === f.id ? 'Abrindo…' : f.titulo}</span>
                  <span className="demo-cartao__texto">{f.texto}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section className="demo-grupo" aria-labelledby="t-roteiros">
        <h2 id="t-roteiros">Veja um ciclo inteiro</h2>
        <p>O que uma pessoa faz aparece para a outra. Siga os passos na ordem.</p>
        <div className="demo-roteiros">
          {ROTEIROS.map((r, i) => (
            <div key={r.titulo}>
              <h3>{r.titulo}</h3>
              <ol>
                {r.passos.map((p, j) => (
                  <li key={p.texto}>
                    <button
                      type="button"
                      disabled={abrindo !== null}
                      onClick={() => void abrir(p.quem, p.href, `${i}-${j}`)}
                    >
                      <span>{CONTAS[p.quem].papel}</span>
                      {p.texto}
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

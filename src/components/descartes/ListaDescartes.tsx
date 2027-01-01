// src/components/descartes/ListaDescartes.tsx
'use client';

import { useState } from 'react';
import { EstadoCarregando } from '@/components/comum/EstadoCarregando';
import { EstadoErro } from '@/components/comum/EstadoErro';
import { EstadoVazio } from '@/components/comum/EstadoVazio';
import { useMeusDescartes } from '@/hooks/useDescartes';
import { mensagemDeErro } from '@/lib/fetcher';
import { formatarDataHora, formatarKg, formatarPontos } from '@/lib/formatadores';
import { LinkBotao } from '@/components/ui/link-botao';
import { Paginacao } from '@/components/ui/paginacao';

const LIMITE = 10;

export function ListaDescartes() {
  const [pagina, setPagina] = useState(1);
  const consulta = useMeusDescartes(pagina, LIMITE);

  if (consulta.isPending) return <EstadoCarregando mensagem="Carregando seus descartes..." />;

  if (consulta.isError) {
    return (
      <EstadoErro
        mensagem={mensagemDeErro(consulta.error)}
        aoTentarDeNovo={() => void consulta.refetch()}
      />
    );
  }

  const { itens, total } = consulta.data;
  const totalPaginas = Math.max(1, Math.ceil(total / LIMITE));

  if (total === 0) {
    return (
      <EstadoVazio
        titulo="Nenhum descarte ainda"
        mensagem="Você ainda não fez nenhum descarte."
        acao={<LinkBotao variante="laranja" href="/descartes/novo">Registrar descarte</LinkBotao>}
      />
    );
  }

  return (
    <div>
      <ul className="rk-lista" aria-busy={consulta.isPlaceholderData}>
        {itens.map((descarte) => (
          <li key={descarte.id} className="rk-item-card">
            <h2>{descarte.pontoNome}</h2>
            <p>
              <time dateTime={descarte.dataHora}>{formatarDataHora(descarte.dataHora)}</time> — +
              {formatarPontos(descarte.pontosGerados)} pontos
            </p>
            <ul className="rk-lista-texto">
              {descarte.itens.map((item) => (
                <li key={item.tipoMaterialId}>
                  {item.nome}: {formatarKg(item.pesoKg)}
                  {item.unidades ? ` (${item.unidades} un.)` : ''}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>

      {totalPaginas > 1 ? (
        <Paginacao
          pagina={pagina}
          limite={LIMITE}
          total={total}
          aoMudar={setPagina}
          desabilitado={consulta.isPlaceholderData}
          rotuloItens={['descarte', 'descartes']}
        />
      ) : null}
    </div>
  );
}

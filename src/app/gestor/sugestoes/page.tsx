// src/app/gestor/sugestoes/page.tsx
'use client';

import { useMemo, useState } from 'react';
import { EstadoCarregando } from '@/components/comum/EstadoCarregando';
import { EstadoErro } from '@/components/comum/EstadoErro';
import { EstadoVazio } from '@/components/comum/EstadoVazio';
import { ImagemComFallback } from '@/components/comum/ImagemComFallback';
import { ContagemApoios } from '@/components/sugestoes/ContagemApoios';
import { SeloDemandaPopular } from '@/components/sugestoes/SeloDemandaPopular';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { LinkBotao } from '@/components/ui/link-botao';
import { PageHeader } from '@/components/ui/page-header';
import { Paginacao } from '@/components/ui/paginacao';
import { Select } from '@/components/ui/select';
import { useToast } from '@/components/ui/toast';
import { useModerarSugestao, useSugestoesGestor } from '@/hooks/useSugestoesGestor';
import { mensagemDeErro } from '@/lib/fetcher';
import { formatarData } from '@/lib/formatadores';
import type { Coordenadas } from '@/lib/geo';
import { urlCadastroPontoDaSugestao } from '@/lib/sugestoes-gestor';
import type { SituacaoSugestao, Sugestao } from '@/types/api';

const POR_PAGINA = 10;

const ROTULO: Record<SituacaoSugestao, string> = {
  EM_ANALISE: 'Em análise',
  APROVADA: 'Aprovada',
  REJEITADA: 'Rejeitada',
};

const VARIANTE: Record<SituacaoSugestao, 'neutro' | 'sucesso' | 'erro'> = {
  EM_ANALISE: 'neutro',
  APROVADA: 'sucesso',
  REJEITADA: 'erro',
};

function CardModeracao({ sugestao }: { sugestao: Sugestao }) {
  const moderar = useModerarSugestao();
  const toast = useToast();
  const [decisao, setDecisao] = useState<'APROVADA' | 'REJEITADA' | null>(null);
  const emAnalise = sugestao.situacao === 'EM_ANALISE';

  async function confirmar() {
    if (!decisao) return;

    try {
      await moderar.mutateAsync({ id: sugestao.id, decisao });
      toast.sucesso(decisao === 'APROVADA' ? 'Sugestão aprovada.' : 'Sugestão rejeitada.');
      setDecisao(null);
    } catch (e) {
      toast.erro(mensagemDeErro(e));
      setDecisao(null);
    }
  }

  return (
    <Card data-testid="card-moderacao">
      <CardHeader>
        <ImagemComFallback
          src={sugestao.fotoUrl}
          alt="Foto do local sugerido"
          largura={400}
          altura={300}
        />
        <h2 className="rk-card-title">{sugestao.descricao}</h2>
        <p>
          Situação: <Badge variante={VARIANTE[sugestao.situacao]}>{ROTULO[sugestao.situacao]}</Badge>
        </p>
        {sugestao.demandaPopular ? <SeloDemandaPopular /> : null}
      </CardHeader>
      <CardContent>
        <ContagemApoios total={sugestao.totalApoios} />
        <p className="rk-dica">
          Coordenadas: {sugestao.localizacao[1].toFixed(5)}, {sugestao.localizacao[0].toFixed(5)} ·
          sugerida em {formatarData(sugestao.criadoEm)}
        </p>
      </CardContent>
      <CardFooter>
        {emAnalise ? (
          <>
            <Button onClick={() => setDecisao('APROVADA')}>Aprovar</Button>
            <Button variante="contorno" onClick={() => setDecisao('REJEITADA')}>
              Rejeitar
            </Button>
          </>
        ) : null}
        {sugestao.situacao === 'APROVADA' ? (
          <LinkBotao
            variante="contorno"
            href={urlCadastroPontoDaSugestao(sugestao.localizacao as Coordenadas)}
          >
            Cadastrar ponto a partir desta sugestão
          </LinkBotao>
        ) : null}
      </CardFooter>

      <ConfirmDialog
        aberto={decisao !== null}
        aoFechar={() => setDecisao(null)}
        aoConfirmar={() => void confirmar()}
        titulo={decisao === 'APROVADA' ? 'Aprovar sugestão?' : 'Rejeitar sugestão?'}
        descricao={
          decisao === 'APROVADA'
            ? 'Aprovar não cria o ponto de coleta: depois use o botão para abrir o cadastro com as coordenadas.'
            : 'A sugestão deixa de receber apoios. Esta decisão não pode ser desfeita.'
        }
        rotuloConfirmar={decisao === 'APROVADA' ? 'Confirmar aprovação' : 'Confirmar rejeição'}
        critico={decisao === 'REJEITADA'}
        carregando={moderar.isPending}
      >
        <p>{sugestao.descricao}</p>
      </ConfirmDialog>
    </Card>
  );
}

export default function PaginaSugestoesGestor() {
  const { data, isPending, isError, error, refetch } = useSugestoesGestor();
  const [filtro, setFiltro] = useState<SituacaoSugestao | ''>('');
  const [pagina, setPagina] = useState(1);

  const filtradas = useMemo(
    () => (data ?? []).filter((s) => !filtro || s.situacao === filtro),
    [data, filtro],
  );
  const visiveis = filtradas.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA);

  return (
    <section>
      <PageHeader
        titulo="Moderação de sugestões"
        descricao="Aprovar ou rejeitar não cria o ponto: depois de aprovar, use o botão para abrir o cadastro já com as coordenadas da sugestão."
      />

      <div className="rk-campo rk-filtro">
        <label className="rk-label" htmlFor="filtro-sugestoes">
          Situação
        </label>
        <Select
          id="filtro-sugestoes"
          value={filtro}
          onChange={(e) => {
            setFiltro(e.target.value as SituacaoSugestao | '');
            setPagina(1);
          }}
        >
          <option value="">Todas</option>
          {(Object.keys(ROTULO) as SituacaoSugestao[]).map((s) => (
            <option key={s} value={s}>
              {ROTULO[s]}
            </option>
          ))}
        </Select>
      </div>

      {isPending ? <EstadoCarregando mensagem="Carregando sugestões..." /> : null}
      {isError ? (
        <EstadoErro mensagem={mensagemDeErro(error)} aoTentarDeNovo={() => void refetch()} />
      ) : null}
      {data && filtradas.length === 0 ? (
        <EstadoVazio
          titulo="Nenhuma sugestão por enquanto"
          mensagem={
            filtro
              ? 'Não há sugestões nesta situação. Escolha outro filtro.'
              : 'Quando os cidadãos sugerirem novos pontos, elas aparecem aqui.'
          }
        />
      ) : null}
      {visiveis.length > 0 ? (
        <>
          <ul className="rk-lista">
            {visiveis.map((sugestao) => (
              <li key={sugestao.id}>
                <CardModeracao sugestao={sugestao} />
              </li>
            ))}
          </ul>
          <Paginacao
            pagina={pagina}
            limite={POR_PAGINA}
            total={filtradas.length}
            aoMudar={setPagina}
            rotuloItens={['sugestão', 'sugestões']}
          />
        </>
      ) : null}
    </section>
  );
}

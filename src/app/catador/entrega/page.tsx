// src/app/catador/entrega/page.tsx
'use client';

import { useState } from 'react';
import { CampoFoto } from '@/components/comum/CampoFoto';
import { HistoricoEntregas } from '@/components/catador/HistoricoEntregas';
import {
  ajustarPeso,
  erroDoPeso,
  lerPeso,
  PESO_INICIAL_KG,
  textoDoPeso,
} from '@/components/catador/peso';
import { ResumoEntrega } from '@/components/catador/ResumoEntrega';
import { SeletorMateriaisEntrega } from '@/components/catador/SeletorMateriaisEntrega';
import { SeletorPontoEntrega } from '@/components/catador/SeletorPontoEntrega';
import { useMeusDescartes } from '@/hooks/useDescartes';
import { useRegistrarEntrega } from '@/hooks/useEntregaCatador';
import { usePontosAtivos } from '@/hooks/usePontos';
import { Button } from '@/components/ui/button';
import { ehApiErro, mensagemDeErro } from '@/lib/fetcher';
import { LIMITE_MAXIMO } from '@/lib/paginacao';
import type { DescarteCriado } from '@/types/api';

interface Erros {
  ponto?: string;
  materiais?: string;
  foto?: string;
  pesos: Record<string, string>;
}

const SEM_ERROS: Erros = { pesos: {} };

export default function EntregaCatadorPage() {
  const pontos = usePontosAtivos();
  const historico = useMeusDescartes(1, LIMITE_MAXIMO);
  const registrar = useRegistrarEntrega();

  const [pontoId, setPontoId] = useState<string | null>(null);

  const [pesos, setPesos] = useState<Record<string, string>>({});
  const [fotoUrl, setFotoUrl] = useState<string | null>(null);
  const [erros, setErros] = useState<Erros>(SEM_ERROS);
  const [resultado, setResultado] = useState<DescarteCriado | null>(null);

  const pontoAtual = pontos.data?.find((p) => p.id === pontoId);
  const selecionados = Object.keys(pesos);

  const mudarPonto = (id: string) => {
    setPontoId(id);
    setPesos({});
    setErros(SEM_ERROS);
  };

  const alternarMaterial = (id: string) => {
    setPesos((atual) => {
      if (id in atual) return Object.fromEntries(Object.entries(atual).filter(([k]) => k !== id));

      return { ...atual, [id]: textoDoPeso(PESO_INICIAL_KG) };
    });
    setErros((atual) => ({ ...atual, materiais: undefined }));
  };

  const mudarPeso = (id: string, texto: string) => {
    setPesos((atual) => ({ ...atual, [id]: texto }));
    setErros((atual) => ({ ...atual, pesos: { ...atual.pesos, [id]: '' } }));
  };

  const ajustar = (id: string, direcao: 1 | -1) => {
    setPesos((atual) => ({ ...atual, [id]: ajustarPeso(atual[id] ?? '', direcao) }));
    setErros((atual) => ({ ...atual, pesos: { ...atual.pesos, [id]: '' } }));
  };

  const validarPesoDoItem = (id: string) => {
    const mensagem = erroDoPeso(pesos[id] ?? '') ?? '';

    setErros((atual) => ({ ...atual, pesos: { ...atual.pesos, [id]: mensagem } }));
  };

  const mudarFoto = (url: string | null) => {
    setFotoUrl(url);
    setErros((atual) => ({ ...atual, foto: undefined }));
  };

  const enviar = () => {
    const novos: Erros = { pesos: {} };

    if (!pontoId) novos.ponto = 'Escolha o ponto de entrega.';
    if (selecionados.length === 0) novos.materiais = 'Escolha pelo menos um material.';
    if (!fotoUrl) novos.foto = 'Adicione a foto do comprovante.';

    for (const id of selecionados) {
      const mensagem = erroDoPeso(pesos[id] ?? '');

      if (mensagem) novos.pesos[id] = mensagem;
    }

    setErros(novos);

    const invalido =
      novos.ponto || novos.materiais || novos.foto || Object.keys(novos.pesos).length > 0;

    if (invalido || !pontoId || !fotoUrl) return;

    registrar.mutate(
      {
        pontoColetaId: pontoId,
        itens: selecionados.map((id) => ({ tipoMaterialId: id, pesoKg: lerPeso(pesos[id]!)! })),
        fotoComprovanteUrl: fotoUrl,
      },
      {
        onSuccess: setResultado,
        onError: (e) => {
          if (ehApiErro(e) && e.codigo === 'FOTO_OBRIGATORIA') {
            setErros({ ...SEM_ERROS, foto: e.campos.fotoComprovanteUrl ?? e.message });
          }
        },
      },
    );
  };

  const novaEntrega = () => {
    setPontoId(null);
    setPesos({});
    setFotoUrl(null);
    setErros(SEM_ERROS);
    setResultado(null);
    registrar.reset();
  };

  return (
    <div className="rk-catador">
      <div className="rk-catador__grade">
        <div className="rk-catador__principal">
          {resultado ? (
            <ResumoEntrega resultado={resultado} aoNovaEntrega={novaEntrega} />
          ) : (
            <>
              <h1>O que você entregou?</h1>
              <p>Registre a entrega com foto do comprovante.</p>

              <SeletorPontoEntrega
                pontos={pontos.data ?? []}
                carregando={pontos.isPending}
                falhou={pontos.isError}
                valor={pontoId}
                aoEscolher={mudarPonto}
                erro={erros.ponto}
              />

              {pontoAtual ? (
                <SeletorMateriaisEntrega
                  materiais={pontoAtual.materiaisAceitos}
                  pesos={pesos}
                  errosPeso={erros.pesos}
                  erro={erros.materiais}
                  aoAlternar={alternarMaterial}
                  aoMudarPeso={mudarPeso}
                  aoAjustarPeso={ajustar}
                  aoSairDoPeso={validarPesoDoItem}
                />
              ) : null}

              <section aria-labelledby="foto" className="rk-catador__secao">
                <h2 id="foto">3. Comprovante</h2>
                <CampoFoto
                  valor={fotoUrl}
                  aoMudar={mudarFoto}
                  rotulo="Foto do comprovante"
                  obrigatoria
                  erro={erros.foto}
                />
              </section>

              {registrar.isError ? (
                <p className="rk-aviso rk-aviso--erro" role="alert">
                  {mensagemDeErro(registrar.error)}
                </p>
              ) : null}

              <Button tamanho="grande" bloco carregando={registrar.isPending} onClick={enviar}>
                Registrar entrega
              </Button>
            </>
          )}
        </div>

        <HistoricoEntregas
          historico={historico.data}
          carregando={historico.isPending}
          falhou={historico.isError}
        />
      </div>
    </div>
  );
}

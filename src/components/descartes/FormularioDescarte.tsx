// src/components/descartes/FormularioDescarte.tsx
'use client';

import { Plus } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { Controller, FormProvider, useFieldArray, useForm, type Path } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CampoFoto } from '@/components/comum/CampoFoto';
import { EstadoCarregando } from '@/components/comum/EstadoCarregando';
import { EstadoErro } from '@/components/comum/EstadoErro';
import { EstadoVazio } from '@/components/comum/EstadoVazio';
import { Button } from '@/components/ui/button';
import { Stepper } from '@/components/ui/stepper';
import { useRegistrarDescarte } from '@/hooks/useDescartes';
import { useMateriais } from '@/hooks/useMateriais';
import { useMe } from '@/hooks/useMe';
import { opcoesDoPonto, useOpcoesDoPonto } from '@/hooks/useOpcoesDoPonto';
import { usePontosAtivos } from '@/hooks/usePontos';
import { ehApiErro, mensagemDeErro } from '@/lib/fetcher';
import { formatarKg } from '@/lib/formatadores';
import { registrarDescarteSchema, type RegistrarDescarteEntrada } from '@/schemas/descartes';
import type { DescarteCriado, Material } from '@/types/api';
import { LinhaItemDescarte } from './LinhaItemDescarte';
import { PreviaPontos } from './PreviaPontos';
import { ResumoDescarte } from './ResumoDescarte';

const ITEM_VAZIO = { tipoMaterialId: '', pesoKg: undefined as unknown as number };

const VALORES_INICIAIS: RegistrarDescarteEntrada = {
  pontoColetaId: '',
  itens: [ITEM_VAZIO],
  observacoes: '',
};

const SEM_MATERIAIS: Material[] = [];

const CAMPO_DE_API =
  /^(pontoColetaId|observacoes|fotoComprovanteUrl|itens(\.\d+(\.(tipoMaterialId|pesoKg|unidades))?)?)$/;

type Etapa = 'ponto' | 'materiais' | 'comprovante' | 'revisao';

const ROTULO_DA_ETAPA: Record<Etapa, string> = {
  ponto: 'Ponto',
  materiais: 'Materiais e pesos',
  comprovante: 'Comprovante',
  revisao: 'Revisão',
};

export function FormularioDescarte({ pontoInicialId }: { pontoInicialId?: string }) {
  const pontos = usePontosAtivos();
  const materiais = useMateriais();
  const { usuario } = useMe();
  const registrar = useRegistrarDescarte();
  const [resultado, setResultado] = useState<DescarteCriado | null>(null);
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [indiceEtapa, setIndiceEtapa] = useState(0);
  const titulo = useRef<HTMLHeadingElement>(null);

  const formulario = useForm<RegistrarDescarteEntrada>({
    resolver: zodResolver(registrarDescarteSchema),
    defaultValues: pontoInicialId
      ? { ...VALORES_INICIAIS, pontoColetaId: pontoInicialId }
      : VALORES_INICIAIS,
  });
  const { control, register, handleSubmit, watch, getValues, setValue, setError, reset, trigger } =
    formulario;
  const { fields, append, remove } = useFieldArray({ control, name: 'itens' });
  const errors = formulario.formState.errors;

  const pontoColetaId = watch('pontoColetaId');
  const itens = watch('itens');
  const fotoUrl = watch('fotoComprovanteUrl');
  const observacoes = watch('observacoes');
  const ponto = pontos.data?.find((p) => p.id === pontoColetaId);
  const opcoes = useOpcoesDoPonto(ponto, materiais.data ?? SEM_MATERIAIS);
  const pontosPorQuilo = useMemo(
    () => new Map(opcoes.map((opcao) => [opcao.id, opcao.pontosPorQuilo])),
    [opcoes],
  );
  const fotoObrigatoria = usuario?.perfil === 'CATADOR';
  const etapas: Etapa[] = fotoObrigatoria
    ? ['ponto', 'materiais', 'comprovante', 'revisao']
    : ['ponto', 'materiais', 'revisao'];
  const etapa = etapas[Math.min(indiceEtapa, etapas.length - 1)];

  if (pontos.isPending || materiais.isPending) {
    return <EstadoCarregando mensagem="Carregando pontos e materiais..." />;
  }

  if (pontos.isError || materiais.isError) {
    return (
      <EstadoErro
        mensagem={mensagemDeErro(pontos.error ?? materiais.error)}
        aoTentarDeNovo={() => {
          void pontos.refetch();
          void materiais.refetch();
        }}
      />
    );
  }

  if (pontos.data.length === 0) {
    return (
      <EstadoVazio
        titulo="Nenhum ponto de coleta ativo"
        mensagem="No momento não há pontos de coleta ativos para registrar descartes."
      />
    );
  }

  if (resultado) {
    return (
      <ResumoDescarte
        resultado={resultado}
        aoRegistrarOutro={() => {
          setResultado(null);
          setIndiceEtapa(0);
          reset(VALORES_INICIAIS);
        }}
      />
    );
  }

  function aoMudarPonto(novoPontoId: string) {
    const novasOpcoes = new Set(
      opcoesDoPonto(
        pontos.data?.find((p) => p.id === novoPontoId),
        materiais.data ?? SEM_MATERIAIS,
      ).map((opcao) => opcao.id),
    );

    getValues('itens').forEach((item, indice) => {
      if (item.tipoMaterialId && !novasOpcoes.has(item.tipoMaterialId)) {
        setValue(`itens.${indice}.tipoMaterialId`, '');
      }
    });
  }

  function irPara(indice: number) {
    setIndiceEtapa(indice);
    setErroGeral(null);
    // Leva o foco ao título da etapa para quem usa teclado ou leitor de tela.
    requestAnimationFrame(() => titulo.current?.focus());
  }

  async function avancar() {
    let valido = true;

    if (etapa === 'ponto') valido = await trigger('pontoColetaId');
    if (etapa === 'materiais') valido = await trigger('itens');
    if (etapa === 'comprovante' && !getValues('fotoComprovanteUrl')) {
      setError('fotoComprovanteUrl', { message: 'Envie a foto do comprovante.' });
      valido = false;
    }
    if (valido) irPara(indiceEtapa + 1);
  }

  async function enviar(entrada: RegistrarDescarteEntrada) {
    setErroGeral(null);

    if (fotoObrigatoria && !entrada.fotoComprovanteUrl) {
      setError('fotoComprovanteUrl', { message: 'Envie a foto do comprovante.' });
      irPara(etapas.indexOf('comprovante'));

      return;
    }

    try {
      setResultado(
        await registrar.mutateAsync({
          ...entrada,
          observacoes: entrada.observacoes?.trim() || undefined,
        }),
      );
    } catch (e) {
      if (!ehApiErro(e)) {
        setErroGeral('Não foi possível concluir agora. Tente novamente.');

        return;
      }

      for (const [campo, mensagem] of Object.entries(e.campos)) {
        if (CAMPO_DE_API.test(campo)) {
          setError(campo as Path<RegistrarDescarteEntrada>, { type: 'server', message: mensagem });
        }
      }
      setErroGeral(e.message);
    }
  }

  const idsEscolhidos = itens.map((item) => item.tipoMaterialId).filter(Boolean);
  const ultima = indiceEtapa >= etapas.length - 1;

  return (
    <FormProvider {...formulario}>
      <Stepper etapas={etapas.map((e) => ROTULO_DA_ETAPA[e])} atual={indiceEtapa} />

      <form
        className="rk-form rk-form--estreito"
        noValidate
        onSubmit={(evento) => {
          // Enter numa etapa intermediária avança em vez de registrar o descarte.
          if (!ultima) {
            evento.preventDefault();
            void avancar();

            return;
          }
          void handleSubmit(enviar)(evento);
        }}
      >
        <h2 className="rk-etapa__titulo" ref={titulo} tabIndex={-1}>
          {`Etapa ${indiceEtapa + 1}: ${ROTULO_DA_ETAPA[etapa]}`}
        </h2>

        {erroGeral ? (
          <p className="rk-aviso rk-aviso--erro" role="alert">
            {erroGeral}
          </p>
        ) : null}

        <div hidden={etapa !== 'ponto'}>
          <div className="rk-campo">
            <label className="rk-label" htmlFor="ponto-coleta">
              Ponto de coleta
            </label>
            <select
              className="rk-select"
              id="ponto-coleta"
              aria-invalid={Boolean(errors.pontoColetaId)}
              aria-describedby={errors.pontoColetaId ? 'ponto-coleta-erro' : undefined}
              {...register('pontoColetaId', { onChange: (e) => aoMudarPonto(e.target.value) })}
            >
              <option value="">Selecione...</option>
              {pontos.data.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome} ({p.endereco.bairro})
                </option>
              ))}
            </select>
            {errors.pontoColetaId ? (
              <p className="rk-campo__erro" id="ponto-coleta-erro" role="alert">
                {errors.pontoColetaId.message}
              </p>
            ) : null}
            <p className="rk-campo__dica">
              O horário de funcionamento é informativo: você pode registrar o descarte a qualquer
              momento.
            </p>
          </div>
        </div>

        <div hidden={etapa !== 'materiais'}>
          {fields.map((field, indice) => (
            <LinhaItemDescarte
              key={field.id}
              indice={indice}
              opcoes={opcoes}
              idsEmOutrasLinhas={
                new Set(idsEscolhidos.filter((id) => id !== itens[indice]?.tipoMaterialId))
              }
              podeRemover={fields.length > 1}
              aoRemover={() => remove(indice)}
            />
          ))}
          {errors.itens?.message || errors.itens?.root?.message ? (
            <p className="rk-campo__erro" role="alert">
              {errors.itens.message ?? errors.itens.root?.message}
            </p>
          ) : null}
          <Button
            variante="contorno"
            disabled={!ponto || fields.length >= opcoes.length}
            onClick={() => append(ITEM_VAZIO)}
          >
            <Plus size={18} aria-hidden="true" />
            Adicionar item
          </Button>

          <PreviaPontos itens={itens} pontosPorQuilo={pontosPorQuilo} />

          {!fotoObrigatoria ? (
            <div className="rk-campo">
              <Controller
                control={control}
                name="fotoComprovanteUrl"
                render={({ field }) => (
                  <CampoFoto
                    rotulo="Foto (opcional)"
                    valor={field.value ?? null}
                    aoMudar={(url) => field.onChange(url ?? undefined)}
                    erro={errors.fotoComprovanteUrl?.message}
                  />
                )}
              />
            </div>
          ) : null}

          <div className="rk-campo">
            <label className="rk-label" htmlFor="observacoes">
              Observações (opcional)
            </label>
            <textarea
              className="rk-textarea"
              id="observacoes"
              rows={3}
              maxLength={500}
              aria-invalid={Boolean(errors.observacoes)}
              {...register('observacoes')}
            />
            {errors.observacoes ? (
              <p className="rk-campo__erro" role="alert">
                {errors.observacoes.message}
              </p>
            ) : null}
          </div>
        </div>

        {fotoObrigatoria ? (
          <div hidden={etapa !== 'comprovante'}>
            <Controller
              control={control}
              name="fotoComprovanteUrl"
              render={({ field }) => (
                <CampoFoto
                  rotulo="Foto do comprovante"
                  obrigatoria
                  valor={field.value ?? null}
                  aoMudar={(url) => field.onChange(url ?? undefined)}
                  erro={errors.fotoComprovanteUrl?.message}
                />
              )}
            />
          </div>
        ) : null}

        {etapa === 'revisao' ? (
          <section className="rk-revisao" aria-label="Revisão do descarte">
            <dl className="rk-dl">
              <dt>Ponto de coleta</dt>
              <dd>{ponto?.nome}</dd>
              <dt>Materiais</dt>
              <dd>
                <ul className="rk-lista-texto">
                  {itens.map((item) => (
                    <li key={item.tipoMaterialId}>
                      {opcoes.find((o) => o.id === item.tipoMaterialId)?.nome}:{' '}
                      {formatarKg(Number(item.pesoKg))}
                    </li>
                  ))}
                </ul>
              </dd>
              {fotoUrl ? (
                <>
                  <dt>Comprovante</dt>
                  <dd>Foto anexada</dd>
                </>
              ) : null}
              {observacoes ? (
                <>
                  <dt>Observações</dt>
                  <dd>{observacoes}</dd>
                </>
              ) : null}
            </dl>
            <PreviaPontos itens={itens} pontosPorQuilo={pontosPorQuilo} />
          </section>
        ) : null}

        <div className="rk-acoes rk-etapa__acoes">
          {indiceEtapa > 0 ? (
            <Button variante="contorno" onClick={() => irPara(indiceEtapa - 1)}>
              Voltar
            </Button>
          ) : null}
          {ultima ? (
            // Chaves distintas: o botão "Continuar" não pode virar "submit" no meio do clique.
            <Button key="registrar" type="submit" carregando={registrar.isPending}>
              Registrar descarte
            </Button>
          ) : (
            <Button key="continuar" onClick={() => void avancar()}>
              Continuar
            </Button>
          )}
        </div>
      </form>
    </FormProvider>
  );
}

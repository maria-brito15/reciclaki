// src/components/gestor/FormularioRecolhimento.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FormProvider, useFieldArray, useForm, useWatch, type FieldPath } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Campo } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useToast } from '@/components/ui/toast';
import { api, ehApiErro } from '@/lib/fetcher';
import { formatarKg } from '@/lib/formatadores';
import { GRAMAS_POR_KG, kgEmGramas } from '@/lib/pontuacao';
import { criarRecolhimentoSchema, type CriarRecolhimentoEntrada } from '@/schemas/recolhimentos';
import type { OpcoesRecolhimento, Recolhimento } from '@/types/api';
import { LinhaItemRecolhimento } from './LinhaItemRecolhimento';
import { ResumoRecolhimento } from './ResumoRecolhimento';

type Valores = CriarRecolhimentoEntrada;

const novoItem = (): Valores['itens'][number] => ({
  tipoMaterialId: '',
  pesoKg: undefined as unknown as number,
});

const CAMPOS_DO_FORMULARIO =
  /^(pontoColetaId|organizacaoId|placaVeiculo|nomeResponsavel|itens(\.\d+\.(tipoMaterialId|pesoKg))?)$/;

interface FormularioRecolhimentoProps {
  opcoes: OpcoesRecolhimento;
  pontoInicialId?: string;
}

export function FormularioRecolhimento({ opcoes, pontoInicialId }: FormularioRecolhimentoProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const pontoInicial = opcoes.pontos.some((p) => p.pontoId === pontoInicialId)
    ? pontoInicialId!
    : '';

  const formulario = useForm<Valores>({
    resolver: zodResolver(criarRecolhimentoSchema),
    mode: 'onTouched',
    defaultValues: {
      pontoColetaId: pontoInicial,
      organizacaoId: '',
      itens: [novoItem()],
      placaVeiculo: '',
      nomeResponsavel: '',
    },
  });
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = formulario;
  const { fields, append, remove, replace } = useFieldArray({ control, name: 'itens' });
  const [pontoId, organizacaoId, itensAtuais] = useWatch({
    control,
    name: ['pontoColetaId', 'organizacaoId', 'itens'],
  });
  const itens = itensAtuais ?? [];

  const ponto = opcoes.pontos.find((p) => p.pontoId === pontoId);
  const organizacao = opcoes.organizacoes.find((o) => o.id === organizacaoId);
  const totalGramas = itens.reduce((total, item) => total + kgEmGramas(item?.pesoKg), 0);
  const pontosAtivos = opcoes.pontos.filter((p) => p.situacao === 'ATIVO');
  const pontosInativos = opcoes.pontos.filter((p) => p.situacao === 'INATIVO');
  const podeAdicionar = Boolean(ponto) && fields.length < (ponto?.materiais.length ?? 0);

  const mutacao = useMutation({
    mutationFn: (corpo: Valores) =>
      api<Recolhimento>('/api/gestor/recolhimentos', { method: 'POST', corpo }),
    onSuccess: async (recolhimento) => {
      toast.sucesso(
        `Recolhimento de ${formatarKg(recolhimento.pesoTotalKg)} registrado em ${recolhimento.pontoNome}.`,
      );
      await queryClient.invalidateQueries({ queryKey: ['gestor'] });
      router.push('/gestor/recolhimentos');
      router.refresh();
    },
    onError: (e) => {
      if (!ehApiErro(e)) {
        setErroGeral('Erro inesperado. Tente novamente em instantes.');

        return;
      }
      setErroGeral(e.message);
      for (const [campo, mensagem] of Object.entries(e.campos)) {
        if (CAMPOS_DO_FORMULARIO.test(campo)) {
          setError(campo as FieldPath<Valores>, { type: 'server', message: mensagem });
        }
      }
    },
  });

  function aoEnviar(valores: Valores) {
    setErroGeral(null);
    mutacao.mutate({ ...valores, pesoTotalKg: totalGramas / GRAMAS_POR_KG });
  }

  return (
    <FormProvider {...formulario}>
      <form className="rk-form rk-recolhimento" noValidate onSubmit={handleSubmit(aoEnviar)}>
        <div className="rk-recolhimento__principal">
          {erroGeral ? (
            <div className="rk-aviso rk-aviso--erro" role="alert">
              <div>
                <p>Não foi possível registrar o recolhimento</p>
                <p>{erroGeral}</p>
              </div>
            </div>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>Origem e destino</CardTitle>
              <CardDescription>
                Escolha o ponto de onde o material sai e a organização que vai processá-lo.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Campo
                rotulo="Ponto de coleta"
                erro={errors.pontoColetaId?.message}
                ajuda={
                  ponto?.situacao === 'INATIVO'
                    ? 'Ponto inativo: o recolhimento é permitido para esvaziar o ponto.'
                    : undefined
                }
              >
                {(props) => (
                  <Select
                    {...props}
                    {...register('pontoColetaId', { onChange: () => replace([novoItem()]) })}
                  >
                    <option value="">Selecione o ponto</option>
                    <optgroup label="Ativos">
                      {pontosAtivos.map((p) => (
                        <option key={p.pontoId} value={p.pontoId}>
                          {p.nome}
                        </option>
                      ))}
                    </optgroup>
                    {pontosInativos.length > 0 ? (
                      <optgroup label="Inativos">
                        {pontosInativos.map((p) => (
                          <option key={p.pontoId} value={p.pontoId}>
                            {p.nome}
                          </option>
                        ))}
                      </optgroup>
                    ) : null}
                  </Select>
                )}
              </Campo>

              <Campo rotulo="Organização" erro={errors.organizacaoId?.message}>
                {(props) => (
                  <Select {...props} {...register('organizacaoId')}>
                    <option value="">Selecione a organização</option>
                    {opcoes.organizacoes.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.razaoSocial}
                      </option>
                    ))}
                  </Select>
                )}
              </Campo>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Materiais recolhidos</CardTitle>
              <CardDescription>
                Cada material aparece uma vez. O peso não pode passar do acumulado no ponto.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {typeof errors.itens?.message === 'string' ? (
                <p className="rk-campo__erro" role="alert">
                  {errors.itens.message}
                </p>
              ) : null}

              {fields.map((campo, indice) => (
                <LinhaItemRecolhimento
                  key={campo.id}
                  indice={indice}
                  ponto={ponto}
                  organizacao={organizacao}
                  item={itens[indice]}
                  idsEmOutrasLinhas={
                    new Set(itens.filter((_, i) => i !== indice).map((o) => o?.tipoMaterialId))
                  }
                  podeRemover={fields.length > 1}
                  aoRemover={() => remove(indice)}
                />
              ))}

              <Button
                variante="contorno"
                disabled={!podeAdicionar}
                onClick={() => append(novoItem())}
              >
                Adicionar outro material
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Transporte</CardTitle>
              <CardDescription>Dados opcionais para rastrear o recolhimento.</CardDescription>
            </CardHeader>
            <CardContent>
              <Campo rotulo="Placa do veículo (opcional)" erro={errors.placaVeiculo?.message}>
                {(props) => (
                  <Input
                    {...props}
                    autoComplete="off"
                    placeholder="ABC-1D23"
                    {...register('placaVeiculo')}
                  />
                )}
              </Campo>
              <Campo rotulo="Responsável (opcional)" erro={errors.nomeResponsavel?.message}>
                {(props) => (
                  <Input
                    {...props}
                    autoComplete="name"
                    placeholder="Quem retirou o material"
                    {...register('nomeResponsavel')}
                  />
                )}
              </Campo>
            </CardContent>
          </Card>
        </div>

        <ResumoRecolhimento
          ponto={ponto}
          pesoTotalKg={totalGramas / GRAMAS_POR_KG}
          enviando={mutacao.isPending}
        />
      </form>
    </FormProvider>
  );
}

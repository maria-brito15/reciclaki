// src/components/pontos/FormularioPonto.tsx
'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { CampoEndereco } from '@/components/comum/CampoEndereco';
import { EstadoCarregando } from '@/components/comum/EstadoCarregando';
import { EstadoErro } from '@/components/comum/EstadoErro';
import { SeletorLocal } from '@/components/mapa/SeletorLocal';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Campo } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';
import { useMateriais } from '@/hooks/useMateriais';
import { useCriarPonto, useEditarPonto } from '@/hooks/usePontos';
import { ehApiErro, mensagemDeErro } from '@/lib/fetcher';
import { criarPontoSchema } from '@/schemas/pontos';
import type { Ponto } from '@/types/api';
import { CamposHorario } from './CamposHorario';
import {
  errosDoSchema,
  montarEntrada,
  rascunhoInicial,
  type Erros,
  type LocalizacaoInicial,
  type Rascunho,
} from './rascunho';
import { SelecaoMateriais } from './SelecaoMateriais';

export type { LocalizacaoInicial } from './rascunho';

interface FormularioPontoProps {
  ponto?: Ponto;

  localizacaoInicial?: LocalizacaoInicial;
}

export function FormularioPonto({ ponto, localizacaoInicial }: FormularioPontoProps) {
  const router = useRouter();
  const toast = useToast();
  const materiais = useMateriais();
  const criar = useCriarPonto();
  const editar = useEditarPonto(ponto?.id ?? '');
  const editando = Boolean(ponto);
  const [rascunho, setRascunho] = useState<Rascunho>(() =>
    rascunhoInicial(ponto, localizacaoInicial),
  );
  const [erros, setErros] = useState<Erros>({});
  const enviando = criar.isPending || editar.isPending;

  function alterar(parcial: Partial<Rascunho>) {
    setRascunho((atual) => ({ ...atual, ...parcial }));
  }

  async function aoEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    const entrada = montarEntrada(rascunho, editando);
    const { erros: encontrados, valido } = errosDoSchema(entrada);

    setErros(encontrados);

    if (!valido) {
      toast.erro('Corrija os campos destacados e tente de novo.');

      return;
    }

    try {
      if (ponto) {
        await editar.mutateAsync(criarPontoSchema.parse(entrada));
        toast.sucesso('Ponto atualizado.');
      } else {
        await criar.mutateAsync(criarPontoSchema.parse(entrada));
        toast.sucesso('Ponto cadastrado.');
      }
      router.push('/gestor/pontos');
    } catch (e) {
      if (ehApiErro(e)) {
        setErros(e.campos);
        toast.erro(e.message);
      } else {
        toast.erro('Não foi possível salvar o ponto. Tente novamente.');
      }
    }
  }

  if (materiais.isPending) return <EstadoCarregando mensagem="Carregando materiais..." />;

  if (materiais.isError) {
    return (
      <EstadoErro
        mensagem={mensagemDeErro(materiais.error)}
        aoTentarDeNovo={() => void materiais.refetch()}
      />
    );
  }

  const erroLocalizacao =
    erros.localizacao ?? erros['localizacao.0'] ?? erros['localizacao.1'] ?? null;

  return (
    <form className="rk-form rk-form--largo" onSubmit={(e) => void aoEnviar(e)} noValidate>
      <Card>
        <CardHeader>
          <CardTitle>Identificação</CardTitle>
        </CardHeader>
        <CardContent>
          <Campo rotulo="Nome do ponto *" erro={erros.nome}>
            {(props) => (
              <Input
                {...props}
                value={rascunho.nome}
                maxLength={120}
                onChange={(e) => alterar({ nome: e.target.value })}
              />
            )}
          </Campo>
          <Campo rotulo="Telefone" erro={erros.telefone}>
            {(props) => (
              <Input
                {...props}
                type="tel"
                inputMode="tel"
                value={rascunho.telefone}
                maxLength={20}
                placeholder="(31) 3000-1000"
                onChange={(e) => alterar({ telefone: e.target.value })}
              />
            )}
          </Campo>
          <Campo rotulo="Capacidade do ponto (kg) *" erro={erros.capacidadeMaximaKg}>
            {(props) => (
              <Input
                {...props}
                inputMode="decimal"
                value={rascunho.capacidadeMaximaKg}
                onChange={(e) => alterar({ capacidadeMaximaKg: e.target.value })}
              />
            )}
          </Campo>
          {editando ? (
            <fieldset className="rk-fieldset">
              <legend className="rk-legend">Situação</legend>
              <div className="rk-opcoes">
                {(['ATIVO', 'INATIVO'] as const).map((valor) => (
                  <label className="rk-opcao" key={valor}>
                    <input
                      className="rk-radio"
                      type="radio"
                      name="ponto-situacao"
                      checked={rascunho.situacao === valor}
                      onChange={() => alterar({ situacao: valor })}
                    />
                    <span>
                      {valor === 'ATIVO' ? 'Ativo' : 'Inativo'}
                      {valor === 'INATIVO' ? (
                        <span className="rk-opcao__dica">Some do mapa e não recebe descartes.</span>
                      ) : null}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <CampoEndereco
            valor={rascunho.endereco}
            aoMudar={(endereco) => alterar({ endereco })}
            erros={erros}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Localização *</CardTitle>
          <CardDescription>
            Clique no mapa para marcar o ponto ou informe latitude e longitude manualmente.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SeletorLocal
            lat={rascunho.lat}
            lng={rascunho.lng}
            aoMudar={(lat, lng) => alterar({ lat, lng })}
            erro={erroLocalizacao}
          />
        </CardContent>
      </Card>

      <CamposHorario
        horarios={rascunho.horarios}
        erros={erros}
        aoMudar={(horarios) => alterar({ horarios })}
      />

      <SelecaoMateriais
        catalogo={materiais.data}
        materiais={rascunho.materiais}
        erros={erros}
        aoMudar={(lista) => alterar({ materiais: lista })}
      />

      <div className="rk-acoes">
        <Button variante="contorno" onClick={() => router.push('/gestor/pontos')}>
          Cancelar
        </Button>
        <Button type="submit" carregando={enviando}>
          {enviando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Cadastrar ponto'}
        </Button>
      </div>
    </form>
  );
}

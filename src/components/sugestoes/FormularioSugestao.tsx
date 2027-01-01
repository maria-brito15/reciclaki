// src/components/sugestoes/FormularioSugestao.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { CampoFoto } from '@/components/comum/CampoFoto';
import { SeletorLocal } from '@/components/mapa/SeletorLocal';
import { focarPrimeiroErro } from '@/lib/erros-formulario';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/toast';
import { useCriarSugestao } from '@/hooks/useSugestoes';
import { ehApiErro } from '@/lib/fetcher';
import { coordenadasDeTexto } from '@/lib/geo';
import { criarSugestaoSchema, type CriarSugestaoEntrada } from '@/schemas/sugestoes';

const MSG_LOCALIZACAO = 'Informe a localização do ponto sugerido.';
const CAMPOS: ReadonlyArray<keyof CriarSugestaoEntrada> = ['localizacao', 'fotoUrl', 'descricao'];

export function FormularioSugestao() {
  const router = useRouter();
  const toast = useToast();
  const criar = useCriarSugestao();

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    formState: { errors, isSubmitted },
  } = useForm<CriarSugestaoEntrada>({
    resolver: zodResolver(criarSugestaoSchema),
    defaultValues: { descricao: '' },
  });

  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const fotoUrl = watch('fotoUrl');

  function atualizarLocalizacao(novaLat: string, novaLng: string) {
    setLat(novaLat);
    setLng(novaLng);
    setValue('localizacao', coordenadasDeTexto(novaLat, novaLng) as never, {
      shouldValidate: isSubmitted,
    });
  }

  const erroLocalizacao = errors.localizacao
    ? (errors.localizacao.message ??
      errors.localizacao[0]?.message ??
      errors.localizacao[1]?.message ??
      MSG_LOCALIZACAO)
    : null;
  const mensagemLocalizacao = erroLocalizacao === 'Required' ? MSG_LOCALIZACAO : erroLocalizacao;

  async function aoEnviar(dados: CriarSugestaoEntrada) {
    try {
      const criada = await criar.mutateAsync(dados);

      toast.sucesso('Sugestão enviada. Ela ficará em análise.');
      router.push(`/sugestoes/${criada.id}`);
    } catch (e) {
      if (ehApiErro(e)) {
        for (const [campo, mensagem] of Object.entries(e.campos)) {
          if ((CAMPOS as readonly string[]).includes(campo)) {
            setError(campo as keyof CriarSugestaoEntrada, { message: mensagem });
          }
        }
        toast.erro(e.message);
      } else {
        toast.erro('Não foi possível enviar a sugestão. Tente novamente.');
      }
    }
  }

  return (
    <form
      className="rk-form rk-form--estreito"
      onSubmit={(e) => {
        const formulario = e.currentTarget;

        void handleSubmit(aoEnviar, () => focarPrimeiroErro(formulario))(e);
      }}
      noValidate
    >
      <Card>
        <CardHeader>
          <CardTitle>Localização *</CardTitle>
          <CardDescription>
            Clique no mapa onde falta um ponto de coleta ou use a sua localização.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SeletorLocal
            lat={lat}
            lng={lng}
            aoMudar={atualizarLocalizacao}
            erro={mensagemLocalizacao}
            idBase="sugestao"
          />
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <CampoFoto
            valor={fotoUrl ?? null}
            aoMudar={(url) =>
              setValue('fotoUrl', (url ?? undefined) as never, { shouldValidate: isSubmitted })
            }
            rotulo="Foto do local"
            obrigatoria
            erro={errors.fotoUrl?.message}
          />
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <div className="rk-campo">
            <Label htmlFor="sugestao-descricao">Descrição *</Label>
            <textarea
              className="rk-textarea"
              id="sugestao-descricao"
              maxLength={500}
              rows={4}
              placeholder="Conte por que este seria um bom lugar para um ponto de coleta."
              aria-invalid={Boolean(errors.descricao)}
              aria-describedby={errors.descricao ? 'sugestao-descricao-erro' : undefined}
              {...register('descricao')}
            />
            {errors.descricao ? (
              <p className="rk-campo__erro" id="sugestao-descricao-erro" role="alert">
                {errors.descricao.message}
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <div>
        <Button type="submit" tamanho="grande" carregando={criar.isPending}>
          Enviar sugestão
        </Button>
      </div>
    </form>
  );
}

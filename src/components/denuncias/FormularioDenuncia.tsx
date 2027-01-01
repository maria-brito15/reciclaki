// src/components/denuncias/FormularioDenuncia.tsx
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { useRouter } from 'next/navigation';
import { Controller, useForm, type Resolver } from 'react-hook-form';
import { CampoFoto } from '@/components/comum/CampoFoto';
import { SeletorLocal } from '@/components/mapa/SeletorLocal';
import { focarPrimeiroErro } from '@/lib/erros-formulario';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/toast';
import { useCriarDenuncia } from '@/hooks/useDenuncias';
import { ehApiErro } from '@/lib/fetcher';
import { coordenadasDeTexto } from '@/lib/geo';
import { DESCRICAO_DENUNCIA_MAX, criarDenunciaSchema } from '@/schemas/denuncias';

interface Valores {
  lat: string;
  lng: string;
  fotoUrl?: string;
  descricao: string;
}

/** Valida com o schema compartilhado, traduzindo "localizacao" para os campos da tela. */
const resolver: Resolver<Valores> = async (valores, contexto, opcoes) => {
  const entrada = {
    localizacao: coordenadasDeTexto(valores.lat, valores.lng),
    fotoUrl: valores.fotoUrl || undefined,
    descricao: valores.descricao,
  };
  const resultado = await zodResolver(criarDenunciaSchema)(
    // Campo vazio vai como undefined de propósito: é o schema que diz o que falta.
    entrada as z.input<typeof criarDenunciaSchema>,
    contexto,
    opcoes as never,
  );
  const erros = resultado.errors as Record<string, { message?: string; type?: string }> | undefined;

  if (!erros || Object.keys(erros).length === 0) return { values: valores, errors: {} };

  const { localizacao, ...demais } = erros;

  return {
    values: {},
    errors: {
      ...demais,
      ...(localizacao ? { lat: { type: 'validate', message: localizacao.message } } : {}),
    },
  };
};

export function FormularioDenuncia() {
  const router = useRouter();
  const toast = useToast();
  const criar = useCriarDenuncia();
  const {
    register,
    control,
    watch,
    setValue,
    setError,
    clearErrors,
    handleSubmit,
    formState: { errors },
  } = useForm<Valores>({
    resolver,
    defaultValues: { lat: '', lng: '', fotoUrl: undefined, descricao: '' },
  });

  async function enviar(valores: Valores) {
    const localizacao = coordenadasDeTexto(valores.lat, valores.lng);

    if (!localizacao || !valores.fotoUrl) return;

    try {
      const criada = await criar.mutateAsync({
        localizacao,
        fotoUrl: valores.fotoUrl,
        descricao: valores.descricao.trim(),
      });

      toast.sucesso(`Denúncia registrada. Protocolo ${criada.protocolo}.`);
      router.push(`/denuncias/${criada.protocolo}`);
    } catch (e) {
      if (ehApiErro(e)) {
        if (e.campos.localizacao) setError('lat', { message: e.campos.localizacao });
        if (e.campos.fotoUrl) setError('fotoUrl', { message: e.campos.fotoUrl });
        if (e.campos.descricao) setError('descricao', { message: e.campos.descricao });
        toast.erro(e.message);
      } else {
        toast.erro('Não foi possível enviar a denúncia. Tente novamente.');
      }
    }
  }

  const descricaoErro = errors.descricao?.message;

  return (
    <form
      className="rk-form rk-form--estreito"
      onSubmit={(e) => {
        const formulario = e.currentTarget;

        void handleSubmit(enviar, () => focarPrimeiroErro(formulario))(e);
      }}
      noValidate
    >
      <Card>
        <CardHeader>
          <CardTitle>Localização da ocorrência *</CardTitle>
          <CardDescription>
            Use sua localização ou clique no mapa para marcar o local exato.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SeletorLocal
            lat={watch('lat')}
            lng={watch('lng')}
            aoMudar={(novaLat, novaLng) => {
              setValue('lat', novaLat);
              setValue('lng', novaLng);
              clearErrors('lat');
            }}
            erro={errors.lat?.message}
            idBase="denuncia"
          />
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Controller
            control={control}
            name="fotoUrl"
            render={({ field }) => (
              <CampoFoto
                valor={field.value ?? null}
                aoMudar={(url) => {
                  field.onChange(url ?? undefined);
                  if (url) clearErrors('fotoUrl');
                }}
                rotulo="Foto da ocorrência"
                obrigatoria
                erro={errors.fotoUrl?.message}
              />
            )}
          />
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <div className="rk-campo">
            <Label htmlFor="denuncia-descricao">Descrição *</Label>
            <textarea
              className="rk-textarea"
              id="denuncia-descricao"
              maxLength={DESCRICAO_DENUNCIA_MAX}
              rows={4}
              placeholder="Conte o que está acontecendo e onde exatamente."
              aria-invalid={Boolean(descricaoErro)}
              aria-describedby={descricaoErro ? 'denuncia-descricao-erro' : undefined}
              {...register('descricao')}
            />
            {descricaoErro ? (
              <p className="rk-campo__erro" id="denuncia-descricao-erro" role="alert">
                {descricaoErro}
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <div>
        <Button type="submit" tamanho="grande" carregando={criar.isPending}>
          Enviar denúncia
        </Button>
      </div>
    </form>
  );
}

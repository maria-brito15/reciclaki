// src/components/resgates/ValidarCodigo.tsx
'use client';

import { useState, type FormEvent } from 'react';
import { EstadoCarregando } from '@/components/comum/EstadoCarregando';
import { EstadoErro } from '@/components/comum/EstadoErro';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/toast';
import { useResgateDoGestor, useUtilizarResgate } from '@/hooks/useResgates';
import { ehApiErro, mensagemDeErro } from '@/lib/fetcher';
import { ComprovanteResgate } from './ComprovanteResgate';
import { FORMATO_CODIGO_RESGATE } from './rotulos';

export function ValidarCodigo() {
  const toast = useToast();
  const [campo, setCampo] = useState('');
  const [erroDoCampo, setErroDoCampo] = useState<string | null>(null);
  const [codigo, setCodigo] = useState<string | null>(null);
  const consulta = useResgateDoGestor(codigo);
  const utilizar = useUtilizarResgate();

  function consultar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    const normalizado = campo.trim().toUpperCase();

    utilizar.reset();

    if (!FORMATO_CODIGO_RESGATE.test(normalizado)) {
      setErroDoCampo('Informe o código no formato RES-AAAA-NNNNN.');
      setCodigo(null);

      return;
    }

    setErroDoCampo(null);
    setCampo(normalizado);
    if (normalizado === codigo) void consulta.refetch();
    else setCodigo(normalizado);
  }

  function marcarUtilizado(alvo: string) {
    utilizar.mutate(alvo, {
      onSuccess: () => toast.sucesso(`Resgate ${alvo} marcado como utilizado.`),
    });
  }

  const resgate = consulta.data;
  const acabouDeValidar = utilizar.isSuccess;

  return (
    <div className="rk-validar">
      <form className="rk-form rk-form--estreito" onSubmit={consultar} noValidate>
        <div className="rk-campo">
          <Label htmlFor="codigo-resgate">Código do resgate</Label>
          <Input
            id="codigo-resgate"
            name="codigo"
            value={campo}
            onChange={(evento) => setCampo(evento.target.value)}
            placeholder="RES-2026-00001"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            aria-invalid={erroDoCampo ? true : undefined}
            aria-describedby={erroDoCampo ? 'codigo-resgate-erro' : undefined}
          />
          {erroDoCampo ? (
            <p className="rk-campo__erro" id="codigo-resgate-erro" role="alert">
              {erroDoCampo}
            </p>
          ) : null}
        </div>
        <Button type="submit" carregando={consulta.isFetching || utilizar.isPending}>
          {consulta.isFetching ? 'Consultando...' : 'Consultar'}
        </Button>
      </form>

      <div aria-live="polite">
        {consulta.isFetching && !resgate ? (
          <EstadoCarregando mensagem="Consultando resgate..." />
        ) : consulta.isError ? (
          ehApiErro(consulta.error) && consulta.error.status === 404 ? (
            <EstadoErro titulo="Resgate não encontrado" mensagem={consulta.error.message} />
          ) : (
            <EstadoErro
              mensagem={mensagemDeErro(consulta.error)}
              aoTentarDeNovo={() => void consulta.refetch()}
            />
          )
        ) : resgate ? (
          <>
            <ComprovanteResgate
              resgate={resgate}
              titulo={acabouDeValidar ? 'Resgate validado' : 'Resgate encontrado'}
            />
            {resgate.situacao === 'DISPONIVEL' ? (
              <Button
                carregando={utilizar.isPending}
                onClick={() => marcarUtilizado(resgate.codigo)}
              >
                {utilizar.isPending ? 'Marcando...' : 'Marcar como utilizado'}
              </Button>
            ) : acabouDeValidar ? (
              <p className="rk-aviso rk-aviso--sucesso">
                Validado: entregue o benefício ao cidadão. Este código não pode mais ser usado.
              </p>
            ) : (
              <p className="rk-aviso rk-aviso--alerta">Este resgate já foi utilizado.</p>
            )}
            {utilizar.isError ? (
              <p className="rk-aviso rk-aviso--erro" role="alert">
                {utilizar.error.message}
              </p>
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  );
}

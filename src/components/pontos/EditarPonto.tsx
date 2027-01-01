// src/components/pontos/EditarPonto.tsx
'use client';

import { EstadoCarregando } from '@/components/comum/EstadoCarregando';
import { EstadoErro } from '@/components/comum/EstadoErro';
import { EstadoVazio } from '@/components/comum/EstadoVazio';
import { usePonto } from '@/hooks/usePontos';
import { ehApiErro, mensagemDeErro } from '@/lib/fetcher';
import { FormularioPonto } from './FormularioPonto';
import { LinkBotao } from '@/components/ui/link-botao';

export function EditarPonto({ id }: { id: string }) {
  const { data: ponto, isPending, isError, error, refetch } = usePonto(id);

  if (isPending) return <EstadoCarregando mensagem="Carregando ponto de coleta..." />;

  if (isError) {
    if (ehApiErro(error) && error.status === 404) {
      return (
        <EstadoVazio
          titulo="Ponto não encontrado"
          mensagem="Este ponto de coleta não existe."
          acao={<LinkBotao variante="contorno" href="/gestor/pontos">Voltar para a lista</LinkBotao>}
        />
      );
    }

    return <EstadoErro mensagem={mensagemDeErro(error)} aoTentarDeNovo={() => void refetch()} />;
  }

  return <FormularioPonto key={ponto.id} ponto={ponto} />;
}

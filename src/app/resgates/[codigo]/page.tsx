// src/app/resgates/[codigo]/page.tsx
'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { EstadoCarregando } from '@/components/comum/EstadoCarregando';
import { EstadoErro } from '@/components/comum/EstadoErro';
import { EstadoVazio } from '@/components/comum/EstadoVazio';
import { ComprovanteResgate } from '@/components/resgates/ComprovanteResgate';
import { LinkBotao } from '@/components/ui/link-botao';
import { PageHeader } from '@/components/ui/page-header';
import { useMeusResgates } from '@/hooks/useResgates';
import { mensagemDeErro } from '@/lib/fetcher';

export default function ComprovantePage() {
  const { codigo } = useParams<{ codigo: string }>();
  const consulta = useMeusResgates();
  const resgate = consulta.data?.find(
    (item) => item.codigo === decodeURIComponent(codigo ?? '').toUpperCase(),
  );

  return (
    <section>
      <PageHeader titulo="Resgate" />
      <p>
        <Link href="/resgates">Voltar para meus resgates</Link>
      </p>
      {consulta.isPending || (!resgate && consulta.isFetching) ? (
        <EstadoCarregando mensagem="Carregando comprovante..." />
      ) : consulta.isError ? (
        <EstadoErro
          mensagem={mensagemDeErro(consulta.error)}
          aoTentarDeNovo={() => void consulta.refetch()}
        />
      ) : !resgate ? (
        <EstadoVazio
          titulo="Resgate não encontrado"
          mensagem="Este código não está entre os seus resgates."
          acao={
            <LinkBotao variante="laranja" href="/resgates">
              Ver meus resgates
            </LinkBotao>
          }
        />
      ) : (
        <>
          <ComprovanteResgate resgate={resgate} />
          <p className="rk-dica">
            {resgate.situacao === 'DISPONIVEL'
              ? 'O resgate não pode ser cancelado.'
              : 'Este resgate já foi utilizado.'}
          </p>
        </>
      )}
    </section>
  );
}

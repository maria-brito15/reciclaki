// src/app/denuncias/page.tsx
'use client';

import { EstadoCarregando } from '@/components/comum/EstadoCarregando';
import { EstadoErro } from '@/components/comum/EstadoErro';
import { EstadoVazio } from '@/components/comum/EstadoVazio';
import { CardDenuncia } from '@/components/denuncias/CardDenuncia';
import { LinkBotao } from '@/components/ui/link-botao';
import { PageHeader } from '@/components/ui/page-header';
import { useMinhasDenuncias } from '@/hooks/useDenuncias';
import { mensagemDeErro } from '@/lib/fetcher';

export default function PaginaMinhasDenuncias() {
  const { data, isLoading, isError, error, refetch } = useMinhasDenuncias();

  return (
    <section>
      <PageHeader
        titulo="Minhas denúncias"
        descricao="Acompanhe a situação de cada denúncia pelo protocolo."
        acoes={
          <LinkBotao variante="laranja" href="/denuncias/nova">
            Nova denúncia
          </LinkBotao>
        }
      />

      {isLoading ? <EstadoCarregando mensagem="Carregando denúncias..." /> : null}
      {isError ? (
        <EstadoErro mensagem={mensagemDeErro(error)} aoTentarDeNovo={() => void refetch()} />
      ) : null}
      {data && data.length === 0 ? (
        <EstadoVazio
          titulo="Você ainda não fez nenhuma denúncia"
          mensagem="Viu descarte irregular ou lixo acumulado? Registre e acompanhe pelo protocolo."
          acao={
            <LinkBotao variante="laranja" href="/denuncias/nova">
              Fazer uma denúncia
            </LinkBotao>
          }
        />
      ) : null}
      {data && data.length > 0 ? (
        <ul className="rk-cards-grid">
          {data.map((denuncia) => (
            <li key={denuncia.id}>
              <CardDenuncia denuncia={denuncia} />
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

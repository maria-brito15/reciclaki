// src/app/gestor/pontos/novo/page.tsx
import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { FormularioPonto } from '@/components/pontos/FormularioPonto';
import { coordenadasValidas } from '@/lib/geo';
import { paraNumero } from '@/lib/numeros';

export const metadata: Metadata = { title: 'Novo ponto de coleta' };

type Parametro = string | string[] | undefined;

function primeiro(valor: Parametro): string {
  return (Array.isArray(valor) ? valor[0] : valor) ?? '';
}

export default async function PaginaNovoPonto({
  searchParams,
}: {
  searchParams: Promise<{ lat?: Parametro; lng?: Parametro }>;
}) {
  const consulta = await searchParams;
  const lat = paraNumero(primeiro(consulta.lat));
  const lng = paraNumero(primeiro(consulta.lng));
  const localizacaoInicial =
    lat !== null && lng !== null && coordenadasValidas([lng, lat]) ? { lat, lng } : undefined;

  return (
    <section>
      <PageHeader
        titulo="Novo ponto de coleta"
        descricao={
          localizacaoInicial
            ? 'A localização veio da sugestão escolhida. Confira o ponto no mapa e complete os dados.'
            : 'Preencha os dados do ponto e marque a localização no mapa.'
        }
      />
      <FormularioPonto localizacaoInicial={localizacaoInicial} />
    </section>
  );
}

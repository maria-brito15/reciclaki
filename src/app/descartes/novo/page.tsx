import type { Metadata } from 'next';
import { FormularioDescarte } from '@/components/descartes/FormularioDescarte';
import { PageHeader } from '@/components/ui/page-header';

export const metadata: Metadata = { title: 'Novo descarte' };

export default async function NovoDescartePage({
  searchParams,
}: {
  searchParams: Promise<{ ponto?: string }>;
}) {
  const { ponto } = await searchParams;

  return (
    <section>
      <PageHeader
        titulo="Novo descarte"
        descricao="Escolha o ponto de coleta e informe o peso de cada material."
      />
      <FormularioDescarte pontoInicialId={ponto} />
    </section>
  );
}

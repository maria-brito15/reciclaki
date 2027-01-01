import type { Metadata } from 'next';
import { BuscaMaterial } from '@/components/busca/BuscaMaterial';
import { PageHeader } from '@/components/ui/page-header';

export const metadata: Metadata = { title: 'Onde descartar' };

export default function MateriaisPage() {
  return (
    <section>
      <PageHeader
        titulo="Onde descartar cada material"
        descricao="Busque o material para ver em qual lixeira ele vai, como separar e quais pontos de coleta ativos o recebem."
      />
      <BuscaMaterial />
    </section>
  );
}

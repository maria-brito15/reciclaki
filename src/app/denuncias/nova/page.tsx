import type { Metadata } from 'next';
import { FormularioDenuncia } from '@/components/denuncias/FormularioDenuncia';
import { PageHeader } from '@/components/ui/page-header';

export const metadata: Metadata = { title: 'Nova denúncia' };

export default function PaginaNovaDenuncia() {
  return (
    <section>
      <PageHeader
        titulo="Nova denúncia"
        descricao="Informe onde está o problema, anexe uma foto e descreva o que está acontecendo. Você recebe um protocolo para acompanhar o andamento."
      />
      <FormularioDenuncia />
    </section>
  );
}

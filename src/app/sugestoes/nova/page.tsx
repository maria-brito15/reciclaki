import type { Metadata } from 'next';
import { FormularioSugestao } from '@/components/sugestoes/FormularioSugestao';
import { PageHeader } from '@/components/ui/page-header';

export const metadata: Metadata = { title: 'Sugerir novo ponto' };

export default function PaginaNovaSugestao() {
  return (
    <section>
      <PageHeader
        titulo="Sugerir novo ponto de coleta"
        descricao="Indique onde falta um ponto de coleta. A sugestão fica em análise e outras pessoas podem apoiá-la."
      />
      <FormularioSugestao />
    </section>
  );
}

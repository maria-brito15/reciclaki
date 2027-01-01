// src/app/gestor/pontos/[id]/page.tsx
import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { EditarPonto } from '@/components/pontos/EditarPonto';

export const metadata: Metadata = { title: 'Editar ponto de coleta' };

export default async function PaginaEditarPonto({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <section>
      <PageHeader titulo="Editar ponto de coleta" />
      <EditarPonto id={id} />
    </section>
  );
}

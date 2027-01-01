// src/app/pontos/[id]/page.tsx
import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import Link from 'next/link';
import { DetalhePonto } from '@/components/pontos/DetalhePonto';

export const metadata: Metadata = { title: 'Ponto de coleta' };

export default async function PaginaPonto({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <section className="rk-gestor-detalhe">
      <p>
        <Link href="/mapa">&larr; Voltar ao mapa</Link>
      </p>
      <PageHeader titulo="Ponto de coleta" />
      <DetalhePonto id={id} />
    </section>
  );
}

// src/app/descartes/page.tsx
import type { Metadata } from 'next';
import { LinkBotao } from '@/components/ui/link-botao';
import { PageHeader } from '@/components/ui/page-header';
import { ListaDescartes } from '@/components/descartes/ListaDescartes';

export const metadata: Metadata = { title: 'Meus descartes' };

export default function DescartesPage() {
  return (
    <section>
      <PageHeader
        titulo="Meus descartes"
        descricao="Acompanhe seus descartes registrados e pontos ganhos."
        acoes={
          <LinkBotao variante="laranja" href="/descartes/novo">
            Novo descarte
          </LinkBotao>
        }
      />
      <ListaDescartes />
    </section>
  );
}
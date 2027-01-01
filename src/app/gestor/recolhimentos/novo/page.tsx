// src/app/gestor/recolhimentos/novo/page.tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import { EstadoVazio } from '@/components/comum/EstadoVazio';
import { PageHeader } from '@/components/ui/page-header';
import { FormularioRecolhimento } from '@/components/gestor/FormularioRecolhimento';
import { opcoesRecolhimento } from '@/services/recolhimentos';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Novo recolhimento' };

export default async function NovoRecolhimentoPage({
  searchParams,
}: {
  searchParams: Promise<{ ponto?: string }>;
}) {
  const [{ ponto }, opcoes] = await Promise.all([searchParams, opcoesRecolhimento()]);
  const semCadastros = opcoes.pontos.length === 0 || opcoes.organizacoes.length === 0;

  return (
    <section>
      <p>
        <Link href="/gestor/recolhimentos">Recolhimentos</Link>
      </p>
      <PageHeader
        titulo="Novo recolhimento"
        descricao="Registre o material retirado de um ponto de coleta por uma organização. O acumulado do ponto é abatido na hora."
      />
      {semCadastros ? (
        <EstadoVazio
          titulo="Cadastros incompletos"
          mensagem="É preciso ter ao menos um ponto de coleta e uma organização cadastrados para registrar um recolhimento."
        />
      ) : (
        <FormularioRecolhimento opcoes={opcoes} pontoInicialId={ponto} />
      )}
    </section>
  );
}

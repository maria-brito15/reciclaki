// src/services/organizacoes.ts
import { restheart } from '@/lib/restheart';
import type { OrganizacaoResumo } from '@/types/api';

export async function listarOrganizacoes(): Promise<OrganizacaoResumo[]> {
  const documentos = await restheart.listarFiltrado('organizacoes', {
    ordenar: { razaoSocial: 1 },
  });

  return documentos.map((documento) => ({
    id: String(documento._id),
    razaoSocial: String(documento.razaoSocial),
  }));
}

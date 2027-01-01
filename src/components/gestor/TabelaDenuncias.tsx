// src/components/gestor/TabelaDenuncias.tsx
import Link from 'next/link';
import { ROTULO_SITUACAO_DENUNCIA, VARIANTE_SITUACAO_DENUNCIA } from '@/components/denuncias/situacoes';
import { Badge } from '@/components/ui/badge';
import { formatarData } from '@/lib/formatadores';
import type { DenunciaResumoGestor } from '@/types/api';

interface TabelaDenunciasProps {
  denuncias: DenunciaResumoGestor[];

  retorno?: string;
}

export function TabelaDenuncias({ denuncias, retorno = '' }: TabelaDenunciasProps) {
  const hrefDe = (id: string) => `/gestor/denuncias/${id}${retorno}`;

  return (
    <>
      <div className="rk-tabela">
        <table className="rk-table rk-table--cartoes">
          <caption>Denúncias registradas</caption>
          <thead>
            <tr>
              <th scope="col">Protocolo</th>
              <th scope="col">Descrição</th>
              <th scope="col">Situação</th>
              <th scope="col">Atualizada em</th>
              <th scope="col">Ação</th>
            </tr>
          </thead>
          <tbody>
            {denuncias.map((d) => (
              <tr key={d.id} data-testid="linha-denuncia">
                <td data-rotulo="Protocolo">
                  <Link href={hrefDe(d.id)}>{d.protocolo}</Link>
                </td>
                <td data-rotulo="Descrição" title={d.descricao}>
                  {d.descricao}
                </td>
                <td data-rotulo="Situação">
                  <Badge variante={VARIANTE_SITUACAO_DENUNCIA[d.situacao]}>
                    {ROTULO_SITUACAO_DENUNCIA[d.situacao]}
                  </Badge>
                </td>
                <td data-rotulo="Atualizada em">{formatarData(d.atualizadoEm)}</td>
                <td data-rotulo="Ação">
                  <Link href={hrefDe(d.id)} aria-label={`Ver detalhes da denúncia ${d.protocolo}`}>
                    Ver detalhes
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

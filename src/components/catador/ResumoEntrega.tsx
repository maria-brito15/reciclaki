// src/components/catador/ResumoEntrega.tsx
'use client';

import { CircleCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatarKg, formatarPontos } from '@/lib/formatadores';
import type { DescarteCriado } from '@/types/api';

interface ResumoEntregaProps {
  resultado: DescarteCriado;
  aoNovaEntrega: () => void;
}

export function ResumoEntrega({ resultado, aoNovaEntrega }: ResumoEntregaProps) {
  return (
    <section aria-labelledby="sucesso" className="rk-sucesso">
      <CircleCheck size={48} aria-hidden="true" />
      <h1 id="sucesso">Entrega registrada!</h1>

      <p className="rk-sucesso__destaque">+{formatarPontos(resultado.pontosGerados)} pontos</p>
      <p>Novo saldo: {formatarPontos(resultado.saldoPontos)} pts</p>
      <p>
        <strong>{resultado.descarte.pontoNome}</strong>
      </p>
      <ul className="rk-lista-texto">
        {resultado.descarte.itens.map((item) => (
          <li key={item.tipoMaterialId}>
            {item.nome} — {formatarKg(item.pesoKg)}
          </li>
        ))}
      </ul>

      <Button variante="laranja" tamanho="grande" bloco onClick={aoNovaEntrega}>
        Nova entrega
      </Button>
    </section>
  );
}

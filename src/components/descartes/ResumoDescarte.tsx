// src/components/descartes/ResumoDescarte.tsx
import { CircleCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LinkBotao } from '@/components/ui/link-botao';
import { formatarKg, formatarPontos } from '@/lib/formatadores';
import type { DescarteCriado } from '@/types/api';

interface ResumoDescarteProps {
  resultado: DescarteCriado;
  aoRegistrarOutro: () => void;
}

export function ResumoDescarte({ resultado, aoRegistrarOutro }: ResumoDescarteProps) {
  const { descarte, pontosGerados, saldoPontos } = resultado;
  const pesoTotal = descarte.itens.reduce((soma, item) => soma + item.pesoKg, 0);

  return (
    <section className="rk-sucesso" role="status">
      <CircleCheck size={40} aria-hidden="true" />
      <h2>Descarte registrado!</h2>
      <p className="rk-sucesso__destaque">
        Você ganhou {formatarPontos(pontosGerados)} pontos. Novo saldo: {formatarPontos(saldoPontos)}{' '}
        pontos.
      </p>
      <p>
        {descarte.pontoNome} · {formatarKg(pesoTotal)} no total
      </p>
      <ul className="rk-lista-texto">
        {descarte.itens.map((item) => (
          <li key={item.tipoMaterialId}>
            {item.nome}: {formatarKg(item.pesoKg)}
            {item.unidades ? ` (${item.unidades} un.)` : ''}
          </li>
        ))}
      </ul>
      <div className="rk-acoes">
        <Button onClick={aoRegistrarOutro}>Registrar outro descarte</Button>
        <LinkBotao variante="contorno" href="/descartes">
          Ver histórico
        </LinkBotao>
      </div>
    </section>
  );
}

import { Badge } from '@/components/ui/badge';
import { formatarDistancia } from '@/lib/formatadores';
import { linkDeRota } from '@/lib/geo';
import type { DiaSemana, HorarioFuncionamento, Ponto } from '@/types/api';

const DIAS: Record<DiaSemana, string> = {
  SEG: 'Seg',
  TER: 'Ter',
  QUA: 'Qua',
  QUI: 'Qui',
  SEX: 'Sex',
  SAB: 'Sáb',
  DOM: 'Dom',
};

function formatarHorario({ diasSemana, horaInicio, horaFim }: HorarioFuncionamento): string {
  return `${diasSemana.map((dia) => DIAS[dia]).join(', ')}: ${horaInicio} às ${horaFim}`;
}

export function ItemPonto({ ponto }: { ponto: Ponto }) {
  const { endereco } = ponto;

  return (
    <article className="rk-item-card">
      <div>
        <div className="rk-ponto__topo">
          <h4>{ponto.nome}</h4>
          {ponto.distanciaMetros !== undefined ? (
            <Badge variante="info">{formatarDistancia(ponto.distanciaMetros)}</Badge>
          ) : null}
        </div>
        <p>
          {endereco.logradouro}, {endereco.numero} – {endereco.bairro}, {endereco.cidade}
        </p>
        {ponto.horarioFuncionamento.map((horario) => (
          <p key={formatarHorario(horario)}>{formatarHorario(horario)}</p>
        ))}
        {ponto.telefone ? <p>{ponto.telefone}</p> : null}
      </div>
      <a
        className="rk-btn rk-btn--contorno"
        href={linkDeRota(ponto.localizacao)}
        target="_blank"
        rel="noreferrer"
      >
        Como chegar
      </a>
    </article>
  );
}

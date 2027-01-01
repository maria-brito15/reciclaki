'use client';

import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DIAS_SEMANA } from '@/schemas/comum';
import type { DiaSemana } from '@/types/api';
import type { Erros, HorarioRascunho } from './rascunho';

const NOME_DO_DIA: Record<DiaSemana, string> = {
  SEG: 'Seg',
  TER: 'Ter',
  QUA: 'Qua',
  QUI: 'Qui',
  SEX: 'Sex',
  SAB: 'Sáb',
  DOM: 'Dom',
};

interface CamposHorarioProps {
  horarios: HorarioRascunho[];
  erros: Erros;
  aoMudar: (horarios: HorarioRascunho[]) => void;
}

function Erro({ id, texto }: { id: string; texto?: string }) {
  return texto ? (
    <p className="rk-campo__erro" id={id} role="alert">
      {texto}
    </p>
  ) : null;
}

/** Horário de funcionamento (informativo): dias da semana + abre/fecha, com várias faixas. */
export function CamposHorario({ horarios, erros, aoMudar }: CamposHorarioProps) {
  function alterar(indice: number, parcial: Partial<HorarioRascunho>) {
    aoMudar(horarios.map((h, i) => (i === indice ? { ...h, ...parcial } : h)));
  }

  function alternarDia(indice: number, dia: DiaSemana) {
    const atuais = horarios[indice]!.diasSemana;

    alterar(indice, {
      diasSemana: atuais.includes(dia) ? atuais.filter((d) => d !== dia) : [...atuais, dia],
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Horário de funcionamento</CardTitle>
        <CardDescription>
          Informativo: aparece no card do ponto e não bloqueia descartes.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {horarios.map((horario, indice) => {
          const prefixo = `horarioFuncionamento.${indice}`;

          return (
            <div key={indice} className="rk-horario">
              <div role="group" aria-label={`Dias do horário ${indice + 1}`} className="rk-acoes">
                {DIAS_SEMANA.map((dia) => (
                  <button
                    key={dia}
                    type="button"
                    className="rk-chip"
                    aria-pressed={horario.diasSemana.includes(dia)}
                    onClick={() => alternarDia(indice, dia)}
                  >
                    {NOME_DO_DIA[dia]}
                  </button>
                ))}
              </div>
              <Erro id={`${prefixo}-dias-erro`} texto={erros[`${prefixo}.diasSemana`]} />
              <div className="rk-grade-2">
                <div className="rk-campo">
                  <Label htmlFor={`horario-${indice}-inicio`}>Abre às</Label>
                  <Input
                    id={`horario-${indice}-inicio`}
                    type="time"
                    value={horario.horaInicio}
                    aria-invalid={Boolean(erros[`${prefixo}.horaInicio`])}
                    onChange={(e) => alterar(indice, { horaInicio: e.target.value })}
                  />
                </div>
                <div className="rk-campo">
                  <Label htmlFor={`horario-${indice}-fim`}>Fecha às</Label>
                  <Input
                    id={`horario-${indice}-fim`}
                    type="time"
                    value={horario.horaFim}
                    aria-invalid={Boolean(erros[`${prefixo}.horaFim`])}
                    onChange={(e) => alterar(indice, { horaFim: e.target.value })}
                  />
                </div>
              </div>
              <Erro
                id={`${prefixo}-hora-erro`}
                texto={erros[`${prefixo}.horaInicio`] ?? erros[`${prefixo}.horaFim`]}
              />
              <Button
                variante="fantasma"
                aria-label={`Remover horário ${indice + 1}`}
                onClick={() => aoMudar(horarios.filter((_, i) => i !== indice))}
              >
                <Trash2 size={18} aria-hidden="true" />
                Remover
              </Button>
            </div>
          );
        })}
        <div>
          <Button
            variante="contorno"
            onClick={() =>
              aoMudar([...horarios, { diasSemana: ['SAB'], horaInicio: '08:00', horaFim: '12:00' }])
            }
          >
            <Plus size={18} aria-hidden="true" />
            Adicionar horário
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

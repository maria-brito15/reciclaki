// src/components/descartes/LinhaItemDescarte.tsx
'use client';

import { Trash2 } from 'lucide-react';
import { useFormContext } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import type { OpcaoMaterial } from '@/hooks/useOpcoesDoPonto';
import type { RegistrarDescarteEntrada } from '@/schemas/descartes';

interface LinhaItemDescarteProps {
  indice: number;
  opcoes: OpcaoMaterial[];
  idsEmOutrasLinhas: ReadonlySet<string>;
  podeRemover: boolean;
  aoRemover: () => void;
}

function paraNumero(valor: unknown): number | undefined {
  if (typeof valor === 'number') return valor;

  const texto = String(valor ?? '')
    .trim()
    .replace(',', '.');

  return texto === '' ? undefined : Number(texto);
}

function Erro({ id, mensagem }: { id: string; mensagem?: string }) {
  return mensagem ? (
    <p className="rk-campo__erro" id={id} role="alert">
      {mensagem}
    </p>
  ) : null;
}

export function LinhaItemDescarte({
  indice,
  opcoes,
  idsEmOutrasLinhas,
  podeRemover,
  aoRemover,
}: LinhaItemDescarteProps) {
  const {
    register,
    formState: { errors },
  } = useFormContext<RegistrarDescarteEntrada>();
  const erros = errors.itens?.[indice];
  const prefixo = `item-${indice}`;

  return (
    <fieldset className="rk-fieldset">
      <legend className="rk-legend">Item {indice + 1}</legend>

      <div className="rk-campo">
        <label className="rk-label" htmlFor={`${prefixo}-material`}>
          Material
        </label>
        <select
          className="rk-select"
          id={`${prefixo}-material`}
          aria-invalid={Boolean(erros?.tipoMaterialId)}
          aria-describedby={erros?.tipoMaterialId ? `${prefixo}-material-erro` : undefined}
          {...register(`itens.${indice}.tipoMaterialId`)}
        >
          <option value="">Selecione...</option>
          {opcoes.map((opcao) => (
            <option key={opcao.id} value={opcao.id} disabled={idsEmOutrasLinhas.has(opcao.id)}>
              {opcao.nome}
            </option>
          ))}
        </select>
        <Erro id={`${prefixo}-material-erro`} mensagem={erros?.tipoMaterialId?.message} />
      </div>

      <div className="rk-campo">
        <label className="rk-label" htmlFor={`${prefixo}-peso`}>
          Peso (kg)
        </label>
        <input
          className="rk-input"
          id={`${prefixo}-peso`}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          aria-invalid={Boolean(erros?.pesoKg)}
          aria-describedby={`${prefixo}-peso-ajuda${erros?.pesoKg ? ` ${prefixo}-peso-erro` : ''}`}
          {...register(`itens.${indice}.pesoKg`, {
            setValueAs: (valor) => paraNumero(valor) ?? Number.NaN,
          })}
        />
        <p className="rk-campo__dica" id={`${prefixo}-peso-ajuda`}>
          Até 3 casas decimais, no máximo 200 kg por item.
        </p>
        <Erro id={`${prefixo}-peso-erro`} mensagem={erros?.pesoKg?.message} />
      </div>

      <div className="rk-campo">
        <label className="rk-label" htmlFor={`${prefixo}-unidades`}>
          Unidades (opcional)
        </label>
        <input
          className="rk-input"
          id={`${prefixo}-unidades`}
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          aria-invalid={Boolean(erros?.unidades)}
          aria-describedby={erros?.unidades ? `${prefixo}-unidades-erro` : undefined}
          {...register(`itens.${indice}.unidades`, { setValueAs: paraNumero })}
        />
        <Erro id={`${prefixo}-unidades-erro`} mensagem={erros?.unidades?.message} />
      </div>

      {podeRemover ? (
        <Button
          variante="fantasma"
          aria-label={`Remover item ${indice + 1}`}
          onClick={aoRemover}
        >
          <Trash2 size={18} aria-hidden="true" />
          Remover
        </Button>
      ) : null}
    </fieldset>
  );
}

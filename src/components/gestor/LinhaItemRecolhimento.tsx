'use client';

import { Trash2 } from 'lucide-react';
import { useFormContext } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Campo } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { formatarKg } from '@/lib/formatadores';
import { kgEmGramas } from '@/lib/pontuacao';
import type { CriarRecolhimentoEntrada } from '@/schemas/recolhimentos';
import type { OpcoesRecolhimento } from '@/types/api';

type PontoOpcao = OpcoesRecolhimento['pontos'][number];
type OrganizacaoOpcao = OpcoesRecolhimento['organizacoes'][number];

interface LinhaItemRecolhimentoProps {
  indice: number;
  ponto?: PontoOpcao;
  organizacao?: OrganizacaoOpcao;
  item?: CriarRecolhimentoEntrada['itens'][number];
  /** Materiais já escolhidos em outras linhas (não podem repetir). */
  idsEmOutrasLinhas: ReadonlySet<string | undefined>;
  podeRemover: boolean;
  aoRemover: () => void;
}

/** Uma linha de material/peso, com o acumulado do ponto e avisos antes do envio. */
export function LinhaItemRecolhimento({
  indice,
  ponto,
  organizacao,
  item,
  idsEmOutrasLinhas,
  podeRemover,
  aoRemover,
}: LinhaItemRecolhimentoProps) {
  const {
    register,
    formState: { errors },
  } = useFormContext<CriarRecolhimentoEntrada>();
  const aceito = ponto?.materiais.find((m) => m.tipoMaterialId === item?.tipoMaterialId);
  const processados = new Set(organizacao?.materiaisProcessadosIds ?? []);
  const erroMaterial = errors.itens?.[indice]?.tipoMaterialId?.message;
  const erroPeso = errors.itens?.[indice]?.pesoKg?.message;
  const avisos: string[] = [];

  if (!erroMaterial && aceito && organizacao && !processados.has(aceito.tipoMaterialId)) {
    avisos.push(`${organizacao.razaoSocial} não processa este material.`);
  }
  if (!erroPeso && aceito && kgEmGramas(item?.pesoKg) > kgEmGramas(aceito.acumuladoKg)) {
    avisos.push(`O peso passa do acumulado no ponto (${formatarKg(aceito.acumuladoKg)}).`);
  }

  return (
    <fieldset className="rk-fieldset">
      <legend className="rk-legend">Item {indice + 1}</legend>
      <Campo
        rotulo="Material"
        erro={erroMaterial}
        ajuda={
          aceito
            ? `Acumulado no ponto: ${formatarKg(aceito.acumuladoKg)} de ${formatarKg(aceito.capacidadeMaximaKg)}`
            : undefined
        }
      >
        {(props) => (
          <Select {...props} disabled={!ponto} {...register(`itens.${indice}.tipoMaterialId`)}>
            <option value="">{ponto ? 'Selecione o material' : 'Escolha o ponto primeiro'}</option>
            {ponto?.materiais.map((m) => (
              <option
                key={m.tipoMaterialId}
                value={m.tipoMaterialId}
                disabled={idsEmOutrasLinhas.has(m.tipoMaterialId)}
              >
                {m.nome}
              </option>
            ))}
          </Select>
        )}
      </Campo>

      <Campo rotulo="Peso (kg)" erro={erroPeso}>
        {(props) => (
          <Input
            {...props}
            type="number"
            inputMode="decimal"
            step="0.001"
            min="0"
            placeholder="0,000"
            {...register(`itens.${indice}.pesoKg`, { valueAsNumber: true })}
          />
        )}
      </Campo>

      {avisos.length > 0 ? (
        <ul className="rk-lista-texto rk-aviso rk-aviso--alerta">
          {avisos.map((aviso) => (
            <li key={aviso}>{aviso}</li>
          ))}
        </ul>
      ) : null}

      <Button
        variante="fantasma"
        aria-label={`Remover item ${indice + 1}`}
        disabled={!podeRemover}
        onClick={aoRemover}
      >
        <Trash2 size={18} aria-hidden="true" />
        Remover
      </Button>
    </fieldset>
  );
}

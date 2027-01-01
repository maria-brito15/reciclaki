// src/schemas/pontos.ts
import { z } from 'zod';
import { DIAS_SEMANA, REGEX_HORA, SITUACOES_PONTO } from '@/models/comum';
import { coordenadasSchema, enderecoSchema, idObrigatorio, obrigatorio } from './comum';

export const SITUACOES_LISTAGEM = ['ATIVO', 'INATIVO', 'TODOS', 'todas'] as const;

export const listarPontosQuerySchema = z
  .object({
    lat: z.coerce
      .number({ error: 'Latitude inválida.' })
      .min(-90, 'Latitude inválida.')
      .max(90, 'Latitude inválida.')
      .optional(),
    lng: z.coerce
      .number({ error: 'Longitude inválida.' })
      .min(-180, 'Longitude inválida.')
      .max(180, 'Longitude inválida.')
      .optional(),

    raio: z.coerce.number({ error: 'Raio inválido.' }).positive('Raio inválido.').optional(),

    situacao: z
      .enum(SITUACOES_LISTAGEM, { error: 'Situação inválida.' })
      .transform((situacao) => (situacao === 'todas' ? 'TODOS' : situacao))
      .optional(),
  })
  .superRefine((filtro, ctx) => {
    if (filtro.lat !== undefined && filtro.lng === undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['lng'],
        message: 'Informe a longitude junto com a latitude.',
      });
    }
    if (filtro.lng !== undefined && filtro.lat === undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['lat'],
        message: 'Informe a latitude junto com a longitude.',
      });
    }
  });

const horarioSchema = z
  .object({
    diasSemana: z
      .array(z.enum(DIAS_SEMANA, { error: 'Dia da semana inválido.' }))
      .min(1, 'Escolha ao menos um dia da semana.'),
    horaInicio: z
      .string({ error: 'Informe a hora de início.' })
      .regex(REGEX_HORA, 'Use o formato HH:mm.'),
    horaFim: z
      .string({ error: 'Informe a hora de fim.' })
      .regex(REGEX_HORA, 'Use o formato HH:mm.'),
  })
  .superRefine((horario, ctx) => {
    if (
      REGEX_HORA.test(horario.horaInicio) &&
      REGEX_HORA.test(horario.horaFim) &&
      horario.horaInicio >= horario.horaFim
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['horaFim'],
        message: 'O horário de início deve ser antes do fim.',
      });
    }
  });

const materialAceitoSchema = z.object({
  tipoMaterialId: idObrigatorio('Escolha o material.'),
  capacidadeMaximaKg: z
    .number({ error: obrigatorio('Informe a capacidade.', 'A capacidade deve ser um número.') })
    .positive('A capacidade deve ser maior que 0.'),
});

const materiaisAceitosSchema = z
  .array(materialAceitoSchema)
  .min(1, 'Escolha ao menos um material.')
  .superRefine((materiais, ctx) => {
    const vistos = new Set<string>();

    materiais.forEach((material, indice) => {
      const id = material.tipoMaterialId.toLowerCase();

      if (vistos.has(id)) {
        ctx.addIssue({
          code: 'custom',
          path: [indice, 'tipoMaterialId'],
          message: 'Este material já foi informado.',
        });
      }
      vistos.add(id);
    });
  });

const camposDoPonto = z.object({
  nome: z
    .string({ error: 'Informe o nome do ponto.' })
    .trim()
    .min(1, 'Informe o nome do ponto.')
    .max(120, 'O nome pode ter até 120 caracteres.'),
  endereco: enderecoSchema,
  telefone: z.string().trim().max(20, 'O telefone pode ter até 20 caracteres.').optional(),
  localizacao: coordenadasSchema,
  horarioFuncionamento: z.array(horarioSchema).optional(),
  capacidadeMaximaKg: z
    .number({
      error: obrigatorio('Informe a capacidade do ponto.', 'A capacidade deve ser um número.'),
    })
    .positive('A capacidade deve ser maior que 0.'),
  situacao: z.enum(SITUACOES_PONTO, { error: 'Situação inválida.' }).optional(),
  materiaisAceitos: materiaisAceitosSchema,
});

export const criarPontoSchema = camposDoPonto;

export const editarPontoSchema = camposDoPonto
  .partial()
  .refine((corpo) => Object.values(corpo).some((valor) => valor !== undefined), {
    message: 'Informe ao menos um campo para atualizar.',
  });

export type ListarPontosFiltro = z.infer<typeof listarPontosQuerySchema>;
export type CriarPontoEntrada = z.infer<typeof criarPontoSchema>;
export type EditarPontoEntrada = z.infer<typeof editarPontoSchema>;

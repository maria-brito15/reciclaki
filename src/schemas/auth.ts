// src/schemas/auth.ts
import { z } from 'zod';
import { PERFIS } from '@/lib/perfis';
import { enderecoSchema, objectIdSchema } from './comum';

const emailSchema = z.string().trim().toLowerCase().email('E-mail inválido.');

export const cadastroSchema = z.object({
  nome: z.string().trim().min(3, 'Informe o nome completo.'),
  cpf: z.string().trim().min(11, 'Informe o CPF.'),
  email: emailSchema,
  senha: z.string().min(8, 'A senha deve ter no mínimo 8 caracteres.'),
  telefone: z.string().trim().min(8, 'Informe o telefone.'),
  dataNascimento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a data no formato AAAA-MM-DD.'),
  endereco: enderecoSchema,
  perfil: z.enum(PERFIS, { message: 'Perfil inválido.' }),
  organizacaoId: objectIdSchema.optional(),
});

export const loginSchema = z.object({
  email: emailSchema,
  senha: z.string().min(1, 'Informe a senha.'),
});

export const atualizarMeSchema = z
  .object({
    nome: z.string().trim().min(3, 'Informe o nome completo.'),
    telefone: z.string().trim().min(8, 'Informe o telefone.'),
    endereco: enderecoSchema,
    senha: z.string().min(8, 'A senha deve ter no mínimo 8 caracteres.'),
    senhaAtual: z.string().min(1, 'Informe a senha atual.'),
  })
  .partial()
  .strict()
  .refine((corpo) => Object.keys(corpo).length > 0, { message: 'Envie ao menos um campo.' })
  .refine((corpo) => corpo.senha === undefined || corpo.senhaAtual !== undefined, {
    message: 'Informe a senha atual para trocar a senha.',
    path: ['senhaAtual'],
  });

export type CadastroEntrada = z.infer<typeof cadastroSchema>;
export type LoginEntrada = z.infer<typeof loginSchema>;
export type AtualizarMeEntrada = z.infer<typeof atualizarMeSchema>;

// src/hooks/useAuth.ts
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/fetcher';
import type { AtualizarMeEntrada, CadastroEntrada, LoginEntrada } from '@/schemas/auth';
import type { Usuario } from '@/types/api';
import { CHAVE_ME } from './useMe';

export function useEntrar() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (entrada: LoginEntrada) =>
      api<Usuario>('/api/auth/login', {
        method: 'POST',
        corpo: entrada,
        redirecionarSeNaoAutenticado: false,
      }),
    onSuccess: (usuario) => queryClient.setQueryData(CHAVE_ME, usuario),
  });
}

export function useCadastrar() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (entrada: CadastroEntrada) =>
      api<Usuario>('/api/auth/cadastro', {
        method: 'POST',
        corpo: entrada,
        redirecionarSeNaoAutenticado: false,
      }),
    onSuccess: (usuario) => queryClient.setQueryData(CHAVE_ME, usuario),
  });
}

export function useAtualizarPerfil() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (entrada: AtualizarMeEntrada) =>
      api<Usuario>('/api/me', { method: 'PATCH', corpo: entrada }),
    onSuccess: (usuario) => queryClient.setQueryData(CHAVE_ME, usuario),
  });
}

// src/components/auth/FormularioEntrar.tsx
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { CampoSenha } from '@/components/comum/CampoSenha';
import { CampoTexto } from '@/components/comum/CampoTexto';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { useEntrar } from '@/hooks/useAuth';
import { aplicarErroDaApi } from '@/lib/erros-formulario';
import { loginSchema, type LoginEntrada } from '@/schemas/auth';
import type { Usuario } from '@/types/api';

interface FormularioEntrarProps {
  aoEntrar: (usuario: Usuario) => void;
}

export function FormularioEntrar({ aoEntrar }: FormularioEntrarProps) {
  const toast = useToast();
  const entrar = useEntrar();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginEntrada>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', senha: '' },
  });

  async function enviar(valores: LoginEntrada) {
    try {
      aoEntrar(await entrar.mutateAsync(valores));
    } catch (e) {
      aplicarErroDaApi(e, setError, toast.erro);
    }
  }

  return (
    <form className="rk-form" onSubmit={handleSubmit(enviar)} noValidate>
      <CampoTexto
        id="email"
        rotulo="E-mail"
        type="email"
        autoComplete="email"
        inputMode="email"
        erro={errors.email?.message}
        {...register('email')}
      />
      <CampoSenha
        id="senha"
        rotulo="Senha"
        autoComplete="current-password"
        erro={errors.senha?.message}
        {...register('senha')}
      />
      <Button type="submit" bloco carregando={entrar.isPending}>
        {entrar.isPending ? 'Entrando...' : 'Entrar'}
      </Button>
    </form>
  );
}

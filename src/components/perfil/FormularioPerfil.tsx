// src/components/perfil/FormularioPerfil.tsx
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { Controller, useForm, type Resolver } from 'react-hook-form';
import { CampoEndereco } from '@/components/comum/CampoEndereco';
import { CampoSenha } from '@/components/comum/CampoSenha';
import { CampoTexto } from '@/components/comum/CampoTexto';
import { Button } from '@/components/ui/button';
import { mascararTelefone } from '@/lib/mascaras';
import { useToast } from '@/components/ui/toast';
import { useAtualizarPerfil } from '@/hooks/useAuth';
import { aplicarErroDaApi, errosDoEndereco } from '@/lib/erros-formulario';
import { atualizarMeSchema, type AtualizarMeEntrada } from '@/schemas/auth';
import type { Endereco, Usuario } from '@/types/api';

interface Valores {
  nome: string;
  telefone: string;
  endereco: Endereco;
  senha: string;
  senhaAtual: string;
}

interface FormularioPerfilProps {
  usuario: Usuario;
}

function montarEntrada(valores: Valores, usuario: Usuario): AtualizarMeEntrada {
  const { complemento, ...base } = valores.endereco;
  const endereco = complemento ? { ...base, complemento } : base;
  const original = usuario.endereco;
  const enderecoMudou =
    JSON.stringify(endereco) !==
    JSON.stringify({
      logradouro: original.logradouro,
      numero: original.numero,
      ...(original.complemento ? { complemento: original.complemento } : {}),
      bairro: original.bairro,
      cidade: original.cidade,
      estado: original.estado,
      cep: original.cep,
    });

  return {
    ...(valores.nome !== usuario.nome ? { nome: valores.nome } : {}),
    ...(valores.telefone !== usuario.telefone ? { telefone: valores.telefone } : {}),
    ...(enderecoMudou ? { endereco } : {}),
    ...(valores.senha ? { senha: valores.senha, senhaAtual: valores.senhaAtual } : {}),
  };
}

export function FormularioPerfil({ usuario }: FormularioPerfilProps) {
  const toast = useToast();
  const atualizar = useAtualizarPerfil();
  const resolver: Resolver<Valores> = async (valores, contexto, opcoes) => {
    const entrada = montarEntrada(valores, usuario);
    const resultado = await zodResolver(atualizarMeSchema)(entrada, contexto, opcoes as never);
    const errosDoSchema = Object.fromEntries(
      Object.entries(resultado.errors ?? {}).filter(([campo]) => campo !== 'root'),
    );

    return Object.keys(errosDoSchema).length > 0
      ? { values: {}, errors: errosDoSchema }
      : { values: valores, errors: {} };
  };
  const {
    register,
    control,
    reset,
    handleSubmit,
    setError,
    watch,
    formState: { errors, isDirty },
  } = useForm<Valores>({
    resolver,
    defaultValues: {
      nome: usuario.nome,
      telefone: usuario.telefone,
      endereco: { ...usuario.endereco, complemento: usuario.endereco.complemento ?? '' },
      senha: '',
      senhaAtual: '',
    },
  });

  const trocandoSenha = Boolean(watch('senha'));

  // Se os dados da conta mudarem (ex.: saldo) e a pessoa não estiver editando, sincroniza o formulário.
  useEffect(() => {
    if (isDirty) return;
    reset({
      nome: usuario.nome,
      telefone: usuario.telefone,
      endereco: { ...usuario.endereco, complemento: usuario.endereco.complemento ?? '' },
      senha: '',
      senhaAtual: '',
    });
    // Só reagimos aos dados do servidor; `isDirty` é lido no momento da mudança.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usuario]);

  async function enviar(valores: Valores) {
    const entrada = montarEntrada(valores, usuario);

    if (Object.keys(entrada).length === 0) {
      toast.erro('Altere ao menos um campo para salvar.');

      return;
    }

    try {
      const atualizado = await atualizar.mutateAsync(entrada);

      toast.sucesso('Perfil atualizado.');
      reset({
        nome: atualizado.nome,
        telefone: atualizado.telefone,
        endereco: { ...atualizado.endereco, complemento: atualizado.endereco.complemento ?? '' },
        senha: '',
        senhaAtual: '',
      });
    } catch (e) {
      aplicarErroDaApi(e, setError, toast.erro);
    }
  }

  return (
    <form className="rk-form" onSubmit={handleSubmit(enviar)} noValidate>
      <h2>Editar perfil</h2>
      <CampoTexto
        id="perfil-nome"
        rotulo="Nome completo"
        autoComplete="name"
        erro={errors.nome?.message}
        {...register('nome')}
      />
      <CampoTexto
        id="perfil-telefone"
        rotulo="Telefone"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        erro={errors.telefone?.message}
        {...register('telefone', {
          onChange: (e) => {
            e.target.value = mascararTelefone(e.target.value);
          },
        })}
      />
      <Controller
        control={control}
        name="endereco"
        render={({ field }) => (
          <CampoEndereco
            valor={field.value}
            aoMudar={field.onChange}
            erros={errosDoEndereco(errors.endereco)}
          />
        )}
      />
      <CampoSenha
        id="perfil-senha"
        rotulo="Nova senha (opcional)"
        autoComplete="new-password"
        dica="Mínimo de 8 caracteres. Deixe em branco para manter a atual."
        erro={errors.senha?.message}
        {...register('senha')}
      />
      {trocandoSenha && (
        <CampoSenha
          id="perfil-senha-atual"
          rotulo="Senha atual"
          autoComplete="current-password"
          dica="Necessária para confirmar a troca de senha."
          erro={errors.senhaAtual?.message}
          {...register('senhaAtual')}
        />
      )}
      <Button type="submit" carregando={atualizar.isPending}>
        Salvar alterações
      </Button>
    </form>
  );
}

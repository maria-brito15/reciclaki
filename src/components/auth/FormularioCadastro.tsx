// src/components/auth/FormularioCadastro.tsx
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ShieldCheck } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { CampoSenha } from '@/components/comum/CampoSenha';
import { CampoEndereco } from '@/components/comum/CampoEndereco';
import { CampoTexto } from '@/components/comum/CampoTexto';
import { EstadoErro } from '@/components/comum/EstadoErro';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/toast';
import { useCadastrar } from '@/hooks/useAuth';
import { useOrganizacoes } from '@/hooks/useOrganizacoes';
import { validarCpf } from '@/lib/documentos';
import { aplicarErroDaApi, errosDoEndereco } from '@/lib/erros-formulario';
import { mensagemDeErro } from '@/lib/fetcher';
import { mascararCpf, mascararTelefone } from '@/lib/mascaras';
import { cadastroSchema } from '@/schemas/auth';
import { z } from 'zod';
import type { Usuario } from '@/types/api';

const formularioSchema = cadastroSchema
  .extend({ confirmarSenha: z.string().min(1, 'Repita a senha.') })
  .superRefine((v, ctx) => {
    if (!validarCpf(v.cpf)) {
      ctx.addIssue({
        code: 'custom',
        path: ['cpf'],
        message: 'CPF inválido. Confira os 11 dígitos, no formato 000.000.000-00.',
      });
    }
    if (v.senha !== v.confirmarSenha) {
      ctx.addIssue({
        code: 'custom',
        path: ['confirmarSenha'],
        message: 'As senhas não coincidem.',
      });
    }
  });

type CadastroEntrada = z.infer<typeof formularioSchema>;

interface FormularioCadastroProps {
  aoCadastrar: (usuario: Usuario) => void;
}

/** O schema compartilhado fala em "AAAA-MM-DD"; para quem usa o seletor de data isso é ruído. */
function mensagemDaData(mensagem?: string): string | undefined {
  return mensagem?.includes('AAAA-MM-DD') ? 'Informe sua data de nascimento.' : mensagem;
}

export function FormularioCadastro({ aoCadastrar }: FormularioCadastroProps) {
  const toast = useToast();
  const cadastrar = useCadastrar();
  const organizacoes = useOrganizacoes();
  const {
    register,
    control,
    watch,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<CadastroEntrada>({
    resolver: zodResolver(formularioSchema),
    defaultValues: {
      nome: '',
      cpf: '',
      email: '',
      senha: '',
      confirmarSenha: '',
      telefone: '',
      dataNascimento: '',
      perfil: 'CIDADAO',
      organizacaoId: undefined,
      endereco: {
        cep: '',
        logradouro: '',
        numero: '',
        complemento: '',
        bairro: '',
        cidade: '',
        estado: '',
      },
    },
  });
  const perfil = watch('perfil');

  async function enviar(valores: CadastroEntrada) {
    const { organizacaoId, endereco, confirmarSenha, ...resto } = valores;
    const { complemento, ...enderecoBase } = endereco;

    void confirmarSenha;

    try {
      const usuario = await cadastrar.mutateAsync({
        ...resto,
        endereco: complemento ? { ...enderecoBase, complemento } : enderecoBase,
        ...(valores.perfil === 'CATADOR' && organizacaoId ? { organizacaoId } : {}),
      });

      toast.sucesso('Cadastro realizado com sucesso! Bem-vindo(a) ao Reciclaki.');
      aoCadastrar(usuario);
    } catch (e) {
      aplicarErroDaApi(e, setError, toast.erro);
    }
  }

  return (
    <form className="rk-form" onSubmit={handleSubmit(enviar)} noValidate>
      <fieldset className="rk-fieldset">
        <legend className="rk-legend">Tipo de conta</legend>
        <div className="rk-opcoes">
          <label className="rk-opcao">
            <input className="rk-radio" type="radio" value="CIDADAO" {...register('perfil')} />
            <span>
              <strong>Cidadão</strong>
              <span className="rk-opcao__dica">Descarta, ganha pontos e resgata recompensas.</span>
            </span>
          </label>
          <label className="rk-opcao">
            <input className="rk-radio" type="radio" value="CATADOR" {...register('perfil')} />
            <span>
              <strong>Catador</strong>
              <span className="rk-opcao__dica">Registra entregas de material com foto.</span>
            </span>
          </label>
        </div>
        {errors.perfil ? (
          <p className="rk-campo__erro" role="alert">
            {errors.perfil.message}
          </p>
        ) : null}
        {perfil === 'CATADOR' ? (
          organizacoes.isError ? (
            <EstadoErro
              titulo="Não foi possível carregar as cooperativas"
              mensagem={mensagemDeErro(organizacoes.error)}
              aoTentarDeNovo={() => void organizacoes.refetch()}
            />
          ) : (
            <div className="rk-campo">
              <Label htmlFor="organizacaoId">Cooperativa ou associação</Label>
              <select
                className="rk-select"
                id="organizacaoId"
                aria-invalid={Boolean(errors.organizacaoId)}
                {...register('organizacaoId', { setValueAs: (v: string) => v || undefined })}
              >
                <option value="">Sou autônomo</option>
                {(organizacoes.data ?? []).map((organizacao) => (
                  <option key={organizacao.id} value={organizacao.id}>
                    {organizacao.razaoSocial}
                  </option>
                ))}
              </select>
              {errors.organizacaoId ? (
                <p className="rk-campo__erro" role="alert">
                  {errors.organizacaoId.message}
                </p>
              ) : null}
            </div>
          )
        ) : null}
      </fieldset>

      <fieldset className="rk-fieldset">
        <legend className="rk-legend">Dados pessoais</legend>
        <CampoTexto
          id="nome"
          rotulo="Nome completo"
          autoComplete="name"
          erro={errors.nome?.message}
          {...register('nome')}
        />
        <CampoTexto
          id="cpf"
          rotulo="CPF"
          inputMode="numeric"
          autoComplete="off"
          maxLength={14}
          placeholder="000.000.000-00"
          dica="Digite apenas os números; a pontuação é colocada automaticamente. Usamos o CPF para validar sua identidade."
          erro={errors.cpf?.message}
          {...register('cpf', {
            onChange: (e) => {
              e.target.value = mascararCpf(e.target.value);
            },
          })}
        />
        <CampoTexto
          id="dataNascimento"
          rotulo="Data de nascimento"
          type="date"
          autoComplete="bday"
          dica="É preciso ter 18 anos ou mais."
          erro={mensagemDaData(errors.dataNascimento?.message)}
          {...register('dataNascimento')}
        />
        <CampoTexto
          id="telefone"
          rotulo="Telefone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="(31) 91234-5678"
          erro={errors.telefone?.message}
          {...register('telefone', {
            onChange: (e) => {
              e.target.value = mascararTelefone(e.target.value);
            },
          })}
        />
      </fieldset>

      <fieldset className="rk-fieldset">
        <legend className="rk-legend">Acesso</legend>
        <CampoTexto
          id="email"
          rotulo="E-mail"
          type="email"
          inputMode="email"
          autoComplete="email"
          erro={errors.email?.message}
          {...register('email')}
        />
        <CampoSenha
          id="senha"
          rotulo="Senha"
          autoComplete="new-password"
          dica="Mínimo de 8 caracteres."
          erro={errors.senha?.message}
          {...register('senha')}
        />
        <CampoSenha
          id="confirmarSenha"
          rotulo="Confirmar senha"
          autoComplete="new-password"
          erro={errors.confirmarSenha?.message}
          {...register('confirmarSenha')}
        />
      </fieldset>

      <Controller
        control={control}
        name="endereco"
        render={({ field }) => (
          <CampoEndereco
            valor={{ ...field.value, complemento: field.value.complemento ?? '' }}
            aoMudar={field.onChange}
            erros={errosDoEndereco(errors.endereco)}
          />
        )}
      />

      <div className="rk-aviso rk-aviso--info">
        <ShieldCheck size={22} aria-hidden="true" />
        <p>
          <strong>Privacidade (LGPD):</strong> usamos seu CPF, telefone e endereço apenas para
          identificar você e registrar seus descartes e resgates. Sua senha é guardada somente como
          hash, nunca em texto.
        </p>
      </div>

      <Button type="submit" bloco tamanho="grande" carregando={cadastrar.isPending}>
        {cadastrar.isPending ? 'Cadastrando...' : 'Cadastrar'}
      </Button>
    </form>
  );
}

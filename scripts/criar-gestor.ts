// scripts/criar-gestor.ts
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { parseArgs } from 'node:util';
import { conectar, desconectar } from '@/lib/db';
import { ehMaiorDeIdade, normalizarCpf, normalizarEmail, validarCpf } from '@/lib/documentos';
import { restheart } from '@/lib/restheart';

dotenv.config({ path: ['.env.local', '.env'] });

async function principal(): Promise<void> {
  const { values } = parseArgs({
    options: {
      nome: { type: 'string' },
      cpf: { type: 'string' },
      email: { type: 'string' },
      telefone: { type: 'string' },
      senha: { type: 'string' },
      'data-nascimento': { type: 'string', default: '1980-01-01' },
      logradouro: { type: 'string', default: 'Avenida do Contorno' },
      numero: { type: 'string', default: '5000' },
      bairro: { type: 'string', default: 'Savassi' },
      cidade: { type: 'string', default: 'Belo Horizonte' },
      estado: { type: 'string', default: 'MG' },
      cep: { type: 'string', default: '30110-009' },
    },
    allowPositionals: true,
  });

  const { nome, cpf, email, telefone, senha } = values;

  if (!nome || !cpf || !email || !telefone || !senha) {
    throw new Error('Informe --nome, --cpf, --email, --telefone e --senha.');
  }
  if (!validarCpf(cpf)) throw new Error('CPF inválido.');
  if (senha.length < 8) throw new Error('A senha deve ter no mínimo 8 caracteres.');

  const dataNascimento = new Date(`${values['data-nascimento']}T00:00:00Z`);

  if (Number.isNaN(dataNascimento.getTime()))
    throw new Error('--data-nascimento deve ser AAAA-MM-DD.');
  if (!ehMaiorDeIdade(dataNascimento)) throw new Error('É preciso ter 18 anos ou mais.');

  await conectar();
  await restheart.prepararColecoes(['usuarios']);
  try {
    const gestor = await restheart.criar('usuarios', {
      perfil: 'GESTOR',
      nome,
      cpf: normalizarCpf(cpf),
      email: normalizarEmail(email),
      senhaHash: await bcrypt.hash(senha, 10),
      telefone,
      dataNascimento,
      saldoPontos: 0,
      criadoEm: new Date(),
      endereco: {
        logradouro: values.logradouro,
        numero: values.numero,
        bairro: values.bairro,
        cidade: values.cidade,
        estado: values.estado,
        cep: values.cep,
      },
    });

    console.log(
      `Gestor criado: ${nome} <${normalizarEmail(email)}> (id ${String(gestor._id ?? 'retornado pelo RESTHeart')})`,
    );
  } catch (e) {
    if (
      typeof e === 'object' &&
      e !== null &&
      'status' in e &&
      [409, 406].includes((e as { status: number }).status)
    ) {
      throw new Error(
        'Já existe um usuário com este CPF ou e-mail, ou o RESTHeart recusou a operação por conflito.',
      );
    }
    throw e;
  }
}

principal()
  .catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => desconectar());

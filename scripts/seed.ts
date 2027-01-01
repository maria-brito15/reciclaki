// scripts/seed.ts
import dotenv from 'dotenv';
import { parseArgs } from 'node:util';
import { config } from '@/lib/config';
import { conectar, desconectar } from '@/lib/db';
import { restheart } from '@/lib/restheart';
import { COLECOES } from '@/models';
import { TOTAL_DE_DOCUMENTOS, contarDocumentos, montarSeed } from './seed-dados';
import { gerarVolume } from './seed-volume';

dotenv.config({ path: ['.env.local', '.env'] });

async function principal(): Promise<void> {
  const { values } = parseArgs({
    options: {
      reset: { type: 'boolean', default: false },
      'dry-run': { type: 'boolean', default: false },
      forcar: { type: 'boolean', default: false },
      volume: { type: 'boolean', default: false },
      colecoes: { type: 'string' },
    },
    allowPositionals: true,
  });

  const simulacao = values['dry-run'] === true;
  const dados = await montarSeed(
    simulacao ? (process.env.SEED_SENHA ?? 'senha-de-simulacao') : config.seedSenha,
  );

  if (values.volume) {
    const senhaHash = dados.usuarios[0]!.senhaHash;
    const volume = gerarVolume();

    for (const { nome } of COLECOES) {
      const novos = (volume[nome] ?? []).map((doc) =>
        nome === 'usuarios' ? { ...doc, senhaHash } : doc,
      );

      dados[nome] = [...dados[nome], ...novos];
    }
  } else if (contarDocumentos(dados) !== TOTAL_DE_DOCUMENTOS) {
    throw new Error(
      `O seed deveria ter ${TOTAL_DE_DOCUMENTOS} documentos, mas tem ${contarDocumentos(dados)}.`,
    );
  }

  const total = contarDocumentos(dados);

  if (simulacao) {
    console.log('Seed (simulação, nada foi gravado):');
    for (const { nome } of COLECOES) console.log(`  ${nome.padEnd(16)} ${dados[nome].length}`);
    console.log(`  ${'total'.padEnd(16)} ${total}`);

    return;
  }

  await conectar();
  await restheart.prepararColecoes(COLECOES.map(({ nome }) => nome));
  console.log(`RESTHeart: ${config.restheartUrl}`);
  console.log(`Banco: ${config.restheartDatabase}`);

  if (values.reset) {
    if (/prod/i.test(config.restheartDatabase) && !values.forcar) {
      throw new Error(
        `Reset recusado: banco "${config.restheartDatabase}" parece ser produção. Use --forcar se for de propósito.`,
      );
    }
    for (const { nome } of [...COLECOES].reverse()) await restheart.limparColecao(nome);
    console.log('Coleções esvaziadas pelo RESTHeart.');
  }

  const apenas = values.colecoes ? new Set(values.colecoes.split(',').map((c) => c.trim())) : null;

  for (const { nome } of COLECOES) {
    if (apenas && !apenas.has(nome)) continue;
    for (const documento of dados[nome]) {
      await restheart.substituirPorId(nome, documento);
    }
    console.log(`  ${nome.padEnd(16)} ${dados[nome].length}`);
  }
  console.log(`Seed concluído: ${total} documentos.`);
}

principal()
  .catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => desconectar());

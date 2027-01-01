// Gera os dados de exemplo da demonstração a partir do seed do app, mais o volume do seed:volume.
import { writeFileSync } from 'node:fs';
import { ObjectId } from '@/models/comum';
import { COLECOES, type NomeColecao } from '@/models';
import { CONTAS, SENHA } from './src/demo/contas';
import { montarSeed, type DadosSeed, type DocumentoSeed } from '../scripts/seed-dados';
import { gerarVolume } from '../scripts/seed-volume';

const [, , destinoDados, destinoExemplos] = process.argv;
const agora = new Date();
const texto = (v: unknown) => String(v);

function estendido(valor: unknown): unknown {
  if (valor instanceof Date) return { $date: valor.getTime() };
  if (valor instanceof ObjectId) return { $oid: valor.toString() };
  if (Array.isArray(valor)) return valor.map(estendido);
  if (valor && typeof valor === 'object') {
    return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, estendido(v)]));
  }

  return valor;
}

/** Junta a pessoa do volume com mais movimento à conta de teste, para ela já entrar com histórico. */
function juntar(volume: Partial<DadosSeed>, conta: DocumentoSeed, perfil: string): void {
  const participacoes = (id: string) =>
    (['descartes', 'resgates', 'denuncias', 'sugestoesPontos'] as const).map(
      (c) => volume[c]!.filter((d) => texto(d.usuarioId) === id).length,
    );
  const nota = (u: DocumentoSeed) =>
    participacoes(texto(u._id)).reduce((s, n) => s + (n > 0 ? 100 : 0) + n, 0);
  const pessoa = volume.usuarios!.filter((u) => u.perfil === perfil).sort((a, b) => nota(b) - nota(a))[0];

  volume.usuarios = volume.usuarios!.filter((u) => u !== pessoa);
  conta.saldoPontos = Number(conta.saldoPontos) + Number(pessoa.saldoPontos);
  for (const docs of Object.values(volume)) {
    for (const d of docs) if (texto(d.usuarioId) === texto(pessoa._id)) d.usuarioId = conta._id;
  }
}

async function principal(): Promise<void> {
  const dados = await montarSeed(SENHA, agora);
  const volume = gerarVolume();
  const contaDe = (perfil: keyof typeof CONTAS) =>
    dados.usuarios.find((u) => u.email === CONTAS[perfil].email)!;

  juntar(volume, contaDe('CIDADAO'), 'CIDADAO');
  juntar(volume, contaDe('CATADOR'), 'CATADOR');

  const { senhaHash } = contaDe('GESTOR');

  for (const { nome } of COLECOES) dados[nome] = [...dados[nome], ...(volume[nome] ?? [])];

  for (const u of dados.usuarios) u.senhaHash = senhaHash;

  const catadores = new Set(
    dados.usuarios.filter((u) => u.perfil === 'CATADOR').map((u) => texto(u._id)),
  );

  for (const d of dados.descartes) {
    if (catadores.has(texto(d.usuarioId))) {
      d.fotoComprovanteUrl ??= 'https://exemplo.public.blob.vercel-storage.com/seed/entrega.jpg';
    }
  }

  // Dois pontos quase cheios, para o alerta de ocupação ter o que mostrar.
  for (const [i, parte] of [
    [2, 0.93],
    [5, 0.84],
  ]) {
    const material = (dados.pontosColeta[i].materiaisAceitos as Record<string, number>[])[0];

    material.acumuladoKg = Math.round(material.capacidadeMaximaKg * parte);
  }

  const datas = (['descartes', 'resgates', 'recolhimentos'] as NomeColecao[])
    .flatMap((c) => dados[c].map((d) => (d.dataHora as Date).getTime()))
    .concat(
      dados.denuncias.flatMap((d) =>
        (d.historico as { dataHora: Date }[]).map((h) => h.dataHora.getTime()),
      ),
      dados.apoiosSugestoes.map((a) => (a.criadoEm as Date).getTime()),
    );

  writeFileSync(
    destinoDados,
    JSON.stringify({
      geradoEm: agora.getTime(),
      ultimaData: Math.max(...datas),
      colecoes: estendido(dados),
    }),
  );

  const cidada = texto(contaDe('CIDADAO')._id);
  const dela = (d: DocumentoSeed) => texto(d.usuarioId) === cidada;
  const aberta = dados.denuncias.find((d) => d.situacao === 'EQUIPE_DESIGNADA')!;
  const outra = dados.sugestoesPontos.find((s) => !dela(s) && s.situacao === 'EM_ANALISE')!;

  writeFileSync(
    destinoExemplos,
    JSON.stringify({
      pontoId: texto(dados.pontosColeta[2]._id),
      protocolo: [...dados.denuncias].reverse().find(dela)!.protocolo,
      denunciaId: texto(aberta._id),
      sugestaoId: texto(outra._id),
      codigoDaCidada: dados.resgates.find(dela)!.codigo,
      codigoParaValidar: dados.resgates.find((r) => r.situacao === 'DISPONIVEL')!.codigo,
    }),
  );
}

void principal();

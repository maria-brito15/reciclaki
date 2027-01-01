// scripts/seed-volume.ts
// Carga maior de dados para popular o site. Opt-in: `pnpm seed:volume`.
// Determinística (PRNG com semente fixa): rodar de novo regrava os mesmos documentos.
// Só ADICIONA dados; as contas e documentos do seed padrão não são alteradas.
import { ObjectId } from '@/models/comum';
import { calcularPontos, paraGramas } from '@/lib/pesos';
import type { DadosSeed, DocumentoSeed } from './seed-dados';

type Dados = Partial<DadosSeed>;

function prng(semente: number): () => number {
  let a = semente;

  return () => {
    a = (a + 0x6d2b79f5) | 0;

    let t = Math.imul(a ^ (a >>> 15), 1 | a);

    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rnd = prng(20261123);
const inteiro = (min: number, max: number): number => min + Math.floor(rnd() * (max - min + 1));
const escolher = <T>(lista: readonly T[]): T => lista[inteiro(0, lista.length - 1)]!;
const sortear = <T>(lista: readonly T[], n: number): T[] => {
  const copia = [...lista];
  const saida: T[] = [];

  while (saida.length < n && copia.length > 0) saida.push(copia.splice(inteiro(0, copia.length - 1), 1)[0]!);

  return saida;
};
const arredondar = (valor: number, casas = 2): number => Number(valor.toFixed(casas));

// Categorias de id (nibble após o prefixo) — faixa própria, sem colidir com o seed padrão (0xxx).
const CAT = { usuario: 1, ponto: 3, org: 4, descarte: 5, recompensa: 6, resgate: 7, recolhimento: 8, denuncia: 9, sugestao: 10, apoio: 11 } as const;
const id = (cat: number, i: number): ObjectId =>
  new ObjectId(`665f1${cat.toString(16)}${i.toString(16).padStart(18, '0')}`);
const idExistente = (sufixo: string): ObjectId => new ObjectId(`665f0000000000000000${sufixo}`);

const dataEntre = (inicio: string, fim: string): Date => {
  const a = new Date(inicio).getTime();
  const b = new Date(fim).getTime();

  return new Date(a + Math.floor(rnd() * (b - a)));
};

const INICIO = '2026-09-20T08:00:00Z';
const FIM = '2026-11-22T20:00:00Z';

// ---------- Materiais (ids do seed padrão) ----------
interface Material {
  id: ObjectId;
  pontosPorQuilo: number;
  perigoso: boolean;
  pesoMin: number;
  pesoMax: number;
}

const MATERIAIS: Material[] = [
  { id: idExistente('0201'), pontosPorQuilo: 2, perigoso: false, pesoMin: 1, pesoMax: 30 }, // papel
  { id: idExistente('0202'), pontosPorQuilo: 10, perigoso: true, pesoMin: 0.1, pesoMax: 2 }, // pilhas
  { id: idExistente('0203'), pontosPorQuilo: 3, perigoso: false, pesoMin: 0.5, pesoMax: 15 }, // plástico
  { id: idExistente('0204'), pontosPorQuilo: 1, perigoso: false, pesoMin: 1, pesoMax: 25 }, // vidro
  { id: idExistente('0205'), pontosPorQuilo: 4, perigoso: false, pesoMin: 0.5, pesoMax: 12 }, // metal
  { id: idExistente('0206'), pontosPorQuilo: 5, perigoso: false, pesoMin: 1, pesoMax: 10 }, // óleo
  { id: idExistente('0207'), pontosPorQuilo: 8, perigoso: true, pesoMin: 0.3, pesoMax: 8 }, // eletrônicos
];
const porId = new Map(MATERIAIS.map((m) => [m.id.toString(), m]));

// ---------- Documentos válidos (CPF/CNPJ) ----------
function cpfValido(): string {
  const base = Array.from({ length: 9 }, () => inteiro(0, 9));

  if (base.every((d) => d === base[0])) base[8] = (base[8]! + 1) % 10;

  const dv = (digitos: number[], pesoInicial: number): number => {
    const soma = digitos.reduce((acc, d, i) => acc + d * (pesoInicial - i), 0);
    const resto = (soma * 10) % 11;

    return resto === 10 ? 0 : resto;
  };
  const d1 = dv(base, 10);
  const d2 = dv([...base, d1], 11);
  const n = [...base, d1, d2].join('');

  return `${n.slice(0, 3)}.${n.slice(3, 6)}.${n.slice(6, 9)}-${n.slice(9)}`;
}

function cnpjValido(): string {
  const base = [...Array.from({ length: 8 }, () => inteiro(0, 9)), 0, 0, 0, 1];
  const dv = (digitos: number[], pesos: number[]): number => {
    const resto = digitos.reduce((acc, d, i) => acc + d * pesos[i]!, 0) % 11;

    return resto < 2 ? 0 : 11 - resto;
  };
  const d1 = dv(base, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = dv([...base, d1], [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const n = [...base, d1, d2].join('');

  return `${n.slice(0, 2)}.${n.slice(2, 5)}.${n.slice(5, 8)}/${n.slice(8, 12)}-${n.slice(12)}`;
}

const telefone = (): string => `(31) 9${inteiro(8000, 9999)}-${String(inteiro(0, 9999)).padStart(4, '0')}`;
const semAcento = (s: string): string =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '');

// ---------- Bairros de BH ----------
interface Bairro {
  nome: string;
  logradouros: string[];
  cep: string;
  lng: number;
  lat: number;
}

const BAIRROS: Bairro[] = [
  { nome: 'Savassi', logradouros: ['Rua Pernambuco', 'Rua Paraíba', 'Av. Getúlio Vargas'], cep: '30112-', lng: -43.9333, lat: -19.9388 },
  { nome: 'Funcionários', logradouros: ['Rua Sergipe', 'Rua Pium-í'], cep: '30130-', lng: -43.9368, lat: -19.9318 },
  { nome: 'Pampulha', logradouros: ['Av. Otacílio Negrão de Lima', 'Rua Dr. Álvaro Camargos'], cep: '31365-', lng: -43.9686, lat: -19.8511 },
  { nome: 'Barreiro', logradouros: ['Av. Afonso Vaz de Melo', 'Rua Ismênia'], cep: '30640-', lng: -44.0227, lat: -19.9754 },
  { nome: 'Venda Nova', logradouros: ['Av. Vilarinho', 'Rua Padre Pedro Pinto'], cep: '31520-', lng: -43.9500, lat: -19.8130 },
  { nome: 'Buritis', logradouros: ['Av. Professor Mário Werneck', 'Rua Rio Grande'], cep: '30575-', lng: -43.9626, lat: -19.9730 },
  { nome: 'Santa Tereza', logradouros: ['Rua Mármore', 'Rua Salinas'], cep: '31010-', lng: -43.9140, lat: -19.9170 },
  { nome: 'Lourdes', logradouros: ['Rua Rio de Janeiro', 'Rua Curitiba'], cep: '30160-', lng: -43.9450, lat: -19.9330 },
  { nome: 'Cidade Nova', logradouros: ['Rua Itambé', 'Av. Cristiano Machado'], cep: '31170-', lng: -43.9300, lat: -19.8970 },
  { nome: 'Gutierrez', logradouros: ['Av. Barão Homem de Melo', 'Rua Nascimento Gurgel'], cep: '30441-', lng: -43.9730, lat: -19.9380 },
  { nome: 'Serra', logradouros: ['Rua Divinópolis', 'Rua Marimbondo'], cep: '30220-', lng: -43.9496, lat: -19.9556 },
  { nome: 'Padre Eustáquio', logradouros: ['Av. Padre Eustáquio', 'Rua Dr. Luiz Gonzaga'], cep: '30720-', lng: -43.9830, lat: -19.9030 },
  { nome: 'Castelo', logradouros: ['Av. Castelo', 'Rua Vitória'], cep: '31330-', lng: -43.9990, lat: -19.8670 },
  { nome: 'Centro', logradouros: ['Av. Afonso Pena', 'Rua dos Caetés', 'Rua da Bahia'], cep: '30130-', lng: -43.9386, lat: -19.9208 },
];

const endereco = (b: Bairro) => ({
  logradouro: escolher(b.logradouros),
  numero: String(inteiro(10, 1500)),
  bairro: b.nome,
  cidade: 'Belo Horizonte',
  estado: 'MG',
  cep: `${b.cep}${String(inteiro(0, 999)).padStart(3, '0')}`,
});
const pertoDe = (b: Bairro, desvio = 0.004): [number, number] => [
  arredondar(b.lng + (rnd() - 0.5) * desvio * 2, 5),
  arredondar(b.lat + (rnd() - 0.5) * desvio * 2, 5),
];

const NOMES = ['Ana', 'Bruno', 'Carla', 'Daniel', 'Eduarda', 'Felipe', 'Gabriela', 'Henrique', 'Isabela', 'João', 'Karina', 'Lucas', 'Mariana', 'Nicolas', 'Olívia', 'Pedro', 'Rafaela', 'Sérgio', 'Tatiane', 'Vinícius', 'Wagner', 'Yasmin', 'Aline', 'Caio', 'Débora', 'Eduardo', 'Fernanda', 'Gustavo', 'Helena', 'Igor', 'Juliana', 'Leandro', 'Mônica', 'Natália', 'Otávio', 'Patrícia', 'Renato', 'Simone', 'Thiago', 'Vanessa'];
const SOBRENOMES = ['Almeida', 'Barbosa', 'Cardoso', 'Dias', 'Esteves', 'Ferreira', 'Gomes', 'Honório', 'Ivo', 'Junqueira', 'Lacerda', 'Machado', 'Nogueira', 'Oliveira', 'Pereira', 'Queiroz', 'Ribeiro', 'Santos', 'Teixeira', 'Valadares', 'Xavier', 'Zanetti', 'Carvalho', 'Moreira', 'Rocha'];

const FOTO = (nome: string): string => `https://exemplo.public.blob.vercel-storage.com/seed/${nome}.jpg`;

export function gerarVolume(): Dados {
  // ---------- Organizações ----------
  const orgDefs: [string, 'COOPERATIVA' | 'ASSOCIACAO', number[]][] = [
    ['Cooperativa Recicla BH', 'COOPERATIVA', [0, 2, 3, 4]],
    ['Associação Catadores do Barreiro', 'ASSOCIACAO', [0, 2, 5]],
    ['Cooperativa Mãos Verdes', 'COOPERATIVA', [0, 2, 3, 4, 5]],
    ['Associação Eco Pampulha', 'ASSOCIACAO', [0, 3, 4, 1, 6]],
  ];
  const organizacoes = orgDefs.map(([razao, tipo, mats], i) => {
    const contato = `${escolher(NOMES)} ${escolher(SOBRENOMES)}`;

    return {
      _id: id(CAT.org, i + 1),
      tipoOrganizacao: tipo,
      razaoSocial: razao,
      cnpj: cnpjValido(),
      nomeContato: contato,
      telefone: `(31) 3${inteiro(200, 399)}-${String(inteiro(0, 9999)).padStart(4, '0')}`,
      email: `contato@${semAcento(razao)}.exemplo.org`,
      endereco: endereco(escolher(BAIRROS)),
      materiaisProcessadosIds: mats.map((m) => MATERIAIS[m]!.id),
    };
  });
  const orgPorId = new Map(organizacoes.map((o) => [o._id.toString(), o]));

  // ---------- Usuários ----------
  const usados = new Set<string>();
  const usuarios: DocumentoSeed[] = [];
  const participantes: { _id: ObjectId; nome: string; ganhos: number; resgatado: number; indice: number }[] = [];
  const TOTAL_CIDADAOS = 30;
  const TOTAL_CATADORES = 10;

  for (let i = 1; i <= TOTAL_CIDADAOS + TOTAL_CATADORES; i++) {
    let nome = '';

    do nome = `${escolher(NOMES)} ${escolher(SOBRENOMES)}`;
    while (usados.has(nome));
    usados.add(nome);

    const catador = i > TOTAL_CIDADAOS;
    const uid = id(CAT.usuario, i);

    usuarios.push({
      _id: uid,
      perfil: catador ? 'CATADOR' : 'CIDADAO',
      nome,
      cpf: cpfValido(),
      email: `${semAcento(nome.split(' ')[0]!)}.${semAcento(nome.split(' ')[1]!)}${i}@exemplo.com`,
      telefone: telefone(),
      dataNascimento: dataEntre('1960-01-01T00:00:00Z', '2005-12-31T00:00:00Z'),
      saldoPontos: 0, // preenchido ao final
      ...(catador ? { organizacaoId: organizacoes[(i - TOTAL_CIDADAOS - 1) % organizacoes.length]!._id } : {}),
      endereco: endereco(escolher(BAIRROS)),
      criadoEm: dataEntre('2026-08-22T00:00:00Z', INICIO),
    });
    participantes.push({ _id: uid, nome, ganhos: 0, resgatado: 0, indice: i - 1 });
  }

  // ---------- Pontos de coleta ----------
  const bairrosDosPontos = sortear(BAIRROS.filter((b) => b.nome !== 'Serra'), 12);
  const pontos = bairrosDosPontos.map((b, i) => {
    const aceitaPerigosos = i % 3 !== 0;
    const aceitos = MATERIAIS.filter((m) => aceitaPerigosos || !m.perigoso);

    return {
      _id: id(CAT.ponto, i + 1),
      nome: `Ecoponto ${b.nome}`,
      endereco: endereco(b),
      telefone: `(31) 3000-${String(1100 + i).padStart(4, '0')}`,
      localizacao: { type: 'Point', coordinates: pertoDe(b) },
      horarioFuncionamento: [
        { diasSemana: ['SEG', 'TER', 'QUA', 'QUI', 'SEX'], horaInicio: '08:00', horaFim: '17:00' },
        ...(i % 2 === 0 ? [{ diasSemana: ['SAB'], horaInicio: '08:00', horaFim: '12:00' }] : []),
      ],
      capacidadeMaximaKg: 8000,
      situacao: 'ATIVO',
      aceitaPerigosos,
      dataInstalacao: dataEntre('2026-01-10T00:00:00Z', '2026-08-01T00:00:00Z'),
      materiaisAceitos: aceitos.map((m) => ({
        tipoMaterialId: m.id,
        capacidadeMaximaKg: m.perigoso ? 200 : 1500,
        acumuladoKg: 0, // preenchido ao final
      })),
    };
  });
  const acumulado = new Map<string, Map<string, number>>();

  for (const p of pontos) acumulado.set(p._id.toString(), new Map());

  // ---------- Descartes ----------
  const descartes: DocumentoSeed[] = [];
  const TOTAL_DESCARTES = 220;

  for (let i = 1; i <= TOTAL_DESCARTES; i++) {
    const pessoa = escolher(participantes);
    const ponto = escolher(pontos);
    const aceitos = ponto.materiaisAceitos.map((m) => porId.get(m.tipoMaterialId.toString())!);
    const materiais = sortear(aceitos, inteiro(1, 3));
    const itens = materiais.map((m) => {
      const pesoKg = arredondar(m.pesoMin + rnd() * (m.pesoMax - m.pesoMin));

      return {
        tipoMaterialId: m.id,
        pesoKg,
        ...(m.perigoso ? { unidades: Math.max(1, Math.round(pesoKg * inteiro(8, 20))) } : {}),
        pontosPorQuiloAplicado: m.pontosPorQuilo,
      };
    });
    const pontosGerados = calcularPontos(
      itens.map((it) => ({ gramas: paraGramas(it.pesoKg), pontosPorQuilo: it.pontosPorQuiloAplicado })),
    );

    pessoa.ganhos += pontosGerados;
    for (const it of itens) {
      const mapa = acumulado.get(ponto._id.toString())!;

      mapa.set(it.tipoMaterialId.toString(), arredondar((mapa.get(it.tipoMaterialId.toString()) ?? 0) + it.pesoKg));
    }
    descartes.push({
      _id: id(CAT.descarte, i),
      usuarioId: pessoa._id,
      pontoColetaId: ponto._id,
      dataHora: dataEntre(INICIO, FIM),
      pontosGerados,
      situacao: 'REALIZADO',
      itens,
    });
  }

  // ---------- Recompensas ----------
  // Validade em dias a partir da carga, para as recompensas nunca nascerem vencidas.
  const recompensaDefs: [string, number, number][] = [
    ['Vale-transporte (duas passagens)', 30, 120],
    ['Ingresso de cinema', 60, 60],
    ['Desconto de 10% em mercado parceiro', 40, 90],
    ['Kit de sacolas retornáveis', 25, 210],
    ['Ingresso para o Parque Municipal', 20, 150],
    ['Cesta de hortifruti', 120, 45],
    ['Muda de árvore nativa', 10, 180],
    ['Oficina de compostagem', 50, 105],
  ];
  const recompensas = recompensaDefs.map(([descricao, custoPontos, diasDeValidade], i) => ({
    _id: id(CAT.recompensa, i + 1),
    descricao,
    custoPontos,
    dataValidade: new Date(Date.now() + diasDeValidade * 24 * 60 * 60 * 1000),
  }));

  // ---------- Resgates (saldo nunca fica negativo) ----------
  const resgates: DocumentoSeed[] = [];
  let numeroResgate = 100;

  for (const pessoa of participantes) {
    const tentativas = inteiro(0, 3);

    for (let k = 0; k < tentativas; k++) {
      const viaveis = recompensas.filter((r) => r.custoPontos <= pessoa.ganhos - pessoa.resgatado);

      if (viaveis.length === 0) break;

      const r = escolher(viaveis);

      pessoa.resgatado += r.custoPontos;
      numeroResgate += 1;
      resgates.push({
        _id: id(CAT.resgate, resgates.length + 1),
        usuarioId: pessoa._id,
        recompensaId: r._id,
        dataHora: dataEntre(INICIO, FIM),
        pontosUtilizados: r.custoPontos,
        codigo: `RES-2026-${String(numeroResgate).padStart(5, '0')}`,
        situacao: rnd() < 0.6 ? 'UTILIZADO' : 'DISPONIVEL',
      });
    }
  }

  for (const u of usuarios) {
    const p = participantes.find((x) => x._id === u._id)!;

    u.saldoPontos = p.ganhos - p.resgatado;
  }

  // ---------- Recolhimentos (descontam do acumulado) ----------
  const recolhimentos: DocumentoSeed[] = [];
  const PLACA = (): string =>
    `${String.fromCharCode(65 + inteiro(0, 25), 65 + inteiro(0, 25), 65 + inteiro(0, 25))}-${inteiro(1, 9)}${String.fromCharCode(65 + inteiro(0, 25))}${inteiro(10, 99)}`;

  for (const ponto of pontos) {
    const mapa = acumulado.get(ponto._id.toString())!;
    const rodadas = inteiro(1, 2);

    for (let r = 0; r < rodadas; r++) {
      const org = escolher(organizacoes);
      const processa = new Set(org.materiaisProcessadosIds.map((m) => m.toString()));
      const itens = [...mapa.entries()]
        .filter(([materialId, kg]) => processa.has(materialId) && kg >= 5)
        .slice(0, 3)
        .map(([materialId, kg]) => ({ tipoMaterialId: new ObjectId(materialId), pesoKg: arredondar(kg * (0.4 + rnd() * 0.4)) }))
        .filter((it) => it.pesoKg > 0);

      if (itens.length === 0) continue;

      for (const it of itens) {
        const chave = it.tipoMaterialId.toString();

        mapa.set(chave, arredondar((mapa.get(chave) ?? 0) - it.pesoKg));
      }
      recolhimentos.push({
        _id: id(CAT.recolhimento, recolhimentos.length + 1),
        pontoColetaId: ponto._id,
        organizacaoId: orgPorId.get(org._id.toString())!._id,
        dataHora: dataEntre('2026-10-15T08:00:00Z', FIM),
        pesoTotalKg: arredondar(itens.reduce((s, it) => s + it.pesoKg, 0)),
        situacao: 'REALIZADO',
        placaVeiculo: PLACA(),
        nomeResponsavel: org.nomeContato,
        itens,
      });
    }
  }

  for (const ponto of pontos) {
    const mapa = acumulado.get(ponto._id.toString())!;

    for (const m of ponto.materiaisAceitos) m.acumuladoKg = Math.max(0, mapa.get(m.tipoMaterialId.toString()) ?? 0);
  }

  // ---------- Denúncias ----------
  const fluxo = ['RECEBIDA', 'ENCAMINHADA_REGIONAL', 'EQUIPE_DESIGNADA', 'RESOLVIDA'] as const;
  const problemas = [
    'Terreno baldio com entulho acumulado.',
    'Descarte irregular de sofá e colchões na calçada.',
    'Lixo acumulado ao lado do ponto de ônibus.',
    'Caçamba transbordando há dias.',
    'Resíduos de obra jogados na esquina.',
    'Pneus descartados em área verde.',
    'Sacos de lixo rasgados na praça.',
  ];
  const denuncias: DocumentoSeed[] = [];

  for (let i = 1; i <= 30; i++) {
    const b = escolher(BAIRROS);
    const etapas = inteiro(1, fluxo.length);
    let quando = dataEntre(INICIO, '2026-11-15T00:00:00Z').getTime();
    const historico = fluxo.slice(0, etapas).map((situacao) => {
      quando += inteiro(6, 48) * 3_600_000;

      return {
        situacao,
        dataHora: new Date(quando),
        ...(situacao === 'RESOLVIDA' ? { fotoUrl: FOTO(`denuncia-${i}-resolvida`) } : {}),
      };
    });

    denuncias.push({
      _id: id(CAT.denuncia, i),
      protocolo: `REC-2026-${String(200 + i).padStart(5, '0')}`,
      usuarioId: escolher(participantes)._id,
      localizacao: { type: 'Point', coordinates: pertoDe(b, 0.006) },
      fotoUrl: FOTO(`denuncia-${i}`),
      descricao: `${escolher(problemas)} (${b.nome})`,
      situacao: fluxo[etapas - 1],
      historico,
    });
  }

  // ---------- Sugestões de pontos e apoios ----------
  const ideias = [
    'Espaço livre ao lado da praça para um ecoponto.',
    'Terreno da associação de moradores poderia receber caçambas.',
    'Estacionamento da escola municipal tem área ociosa.',
    'Fim da rua sem saída, ideal para ponto de entrega voluntária.',
    'Quadra pouco usada comporta contêineres de recicláveis.',
  ];
  const LIMITE = 15;
  const sugestoes: DocumentoSeed[] = [];
  const apoios: DocumentoSeed[] = [];
  const TOTAL_SUGESTOES = 14;

  for (let i = 1; i <= TOTAL_SUGESTOES; i++) {
    const autor = escolher(participantes);
    const b = escolher(BAIRROS);
    const popular = i <= 2; // as duas primeiras ultrapassam o limite
    const outros = participantes.filter((p) => p._id !== autor._id);
    const apoiadores = sortear(outros, popular ? LIMITE + inteiro(1, 3) : inteiro(0, LIMITE - 4));
    const situacao = popular ? 'EM_ANALISE' : escolher(['EM_ANALISE', 'EM_ANALISE', 'APROVADA', 'REJEITADA'] as const);
    const criadoEm = dataEntre(INICIO, '2026-11-10T00:00:00Z');

    sugestoes.push({
      _id: id(CAT.sugestao, i),
      usuarioId: autor._id,
      localizacao: { type: 'Point', coordinates: pertoDe(b, 0.006) },
      fotoUrl: FOTO(`sugestao-${i}`),
      descricao: `${escolher(ideias)} (${b.nome})`,
      situacao,
      demandaPopular: apoiadores.length >= LIMITE,
      criadoEm,
    });
    for (const a of apoiadores) {
      apoios.push({
        _id: id(CAT.apoio, apoios.length + 1),
        sugestaoPontoId: id(CAT.sugestao, i),
        usuarioId: a._id,
        criadoEm: new Date(criadoEm.getTime() + inteiro(1, 20 * 24) * 3_600_000),
      });
    }
  }

  return {
    organizacoes,
    usuarios,
    pontosColeta: pontos,
    descartes,
    recompensas,
    resgates,
    recolhimentos,
    denuncias,
    sugestoesPontos: sugestoes,
    apoiosSugestoes: apoios,
  } as unknown as Dados;
}

// src/services/pontos.test.ts
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { CENTRO_BH, RAIO_MAXIMO_METROS } from '@/lib/geo';
import { restheart } from '@/lib/restheart';
import { PontoColeta } from '@/models';
import { criarPontoSchema, editarPontoSchema, listarPontosQuerySchema } from '@/schemas/pontos';
import {
  criarPonto,
  editarPonto,
  listarMateriais,
  listarPontos,
  obterPonto,
} from '@/services/pontos';
import { encerrarBanco, iniciarBanco, limparBanco } from '@/test/banco';
import { criarPontoColeta, criarTipoMaterial } from '@/test/fabricas';

beforeAll(async () => {
  process.env.JWT_SECRET = 'segredo-de-teste-com-mais-de-32-caracteres';
  await iniciarBanco();
});
afterAll(encerrarBanco);
beforeEach(limparBanco);

const ENDERECO = {
  logradouro: 'Rua da Reciclagem',
  numero: '100',
  bairro: 'Centro',
  cidade: 'Belo Horizonte',
  estado: 'MG',
  cep: '30110-000',
};

function emLongitude(graus: number): [number, number] {
  return [CENTRO_BH.lng + graus, CENTRO_BH.lat];
}

const AQUI = { lat: CENTRO_BH.lat, lng: CENTRO_BH.lng };
const filtro = (consulta: Record<string, unknown> = {}) => listarPontosQuerySchema.parse(consulta);

function entrada(materiaisIds: string[], sobrescrever: Record<string, unknown> = {}) {
  return criarPontoSchema.parse({
    nome: 'Ecoponto Savassi',
    endereco: ENDERECO,
    telefone: '(31) 3000-1000',
    localizacao: [CENTRO_BH.lng, CENTRO_BH.lat],
    horarioFuncionamento: [{ diasSemana: ['SEG', 'QUA'], horaInicio: '08:00', horaFim: '17:00' }],
    capacidadeMaximaKg: 800,
    materiaisAceitos: materiaisIds.map((tipoMaterialId) => ({
      tipoMaterialId,
      capacidadeMaximaKg: 200,
    })),
    ...sobrescrever,
  });
}

async function doBanco(id: string) {
  return (await restheart.obter('pontosColeta', id))!;
}

describe('listarPontos', () => {
  it('sem localização lista só os ATIVO, por nome (com acentos)', async () => {
    const papel = await criarTipoMaterial();

    await criarPontoColeta([papel._id], { nome: 'Zeta' });
    await criarPontoColeta([papel._id], { nome: 'Árvore' });
    await criarPontoColeta([papel._id], { nome: 'Barreiro' });
    await criarPontoColeta([papel._id], { nome: 'Inativo', situacao: 'INATIVO' });

    const pontos = await listarPontos(filtro());

    expect(pontos.map((p) => p.nome)).toEqual(['Árvore', 'Barreiro', 'Zeta']);
    expect(pontos.every((p) => p.situacao === 'ATIVO')).toBe(true);
    expect(pontos.every((p) => p.distanciaMetros === undefined)).toBe(true);
  });

  it('com localização ordena por distância e usa o raio padrão de 2 km', async () => {
    const papel = await criarTipoMaterial();

    await criarPontoColeta([papel._id], {
      nome: 'Médio (1,5 km)',
      localizacao: { type: 'Point', coordinates: emLongitude(0.0145) },
    });
    await criarPontoColeta([papel._id], {
      nome: 'Perto (0,5 km)',
      localizacao: { type: 'Point', coordinates: emLongitude(0.0048) },
    });
    await criarPontoColeta([papel._id], {
      nome: 'Longe (5 km)',
      localizacao: { type: 'Point', coordinates: emLongitude(0.048) },
    });

    const pontos = await listarPontos(filtro(AQUI));

    expect(pontos.map((p) => p.nome)).toEqual(['Perto (0,5 km)', 'Médio (1,5 km)']);
    expect(pontos[0]!.distanciaMetros).toBeGreaterThan(400);
    expect(pontos[0]!.distanciaMetros).toBeLessThan(600);
    expect(pontos[1]!.distanciaMetros).toBeGreaterThan(1_400);
  });

  it('o raio pode ser ampliado, mas nunca passa de 20 km', async () => {
    const papel = await criarTipoMaterial();

    await criarPontoColeta([papel._id], {
      nome: 'A 5 km',
      localizacao: { type: 'Point', coordinates: emLongitude(0.048) },
    });
    await criarPontoColeta([papel._id], {
      nome: 'A 15 km',
      localizacao: { type: 'Point', coordinates: emLongitude(0.145) },
    });
    await criarPontoColeta([papel._id], {
      nome: 'A 30 km',
      localizacao: { type: 'Point', coordinates: emLongitude(0.29) },
    });

    const cincoKm = await listarPontos(filtro({ ...AQUI, raio: 6_000 }));
    const todos = await listarPontos(filtro({ ...AQUI, raio: 1_000_000 }));

    expect(cincoKm.map((p) => p.nome)).toEqual(['A 5 km']);
    expect(todos.map((p) => p.nome)).toEqual(['A 5 km', 'A 15 km']);
    expect(Math.max(...todos.map((p) => p.distanciaMetros!))).toBeLessThanOrEqual(
      RAIO_MAXIMO_METROS,
    );
  });

  it('com localização, ponto INATIVO também fica de fora', async () => {
    const papel = await criarTipoMaterial();

    await criarPontoColeta([papel._id], { nome: 'Ativo' });
    await criarPontoColeta([papel._id], { nome: 'Inativo', situacao: 'INATIVO' });

    expect((await listarPontos(filtro(AQUI))).map((p) => p.nome)).toEqual(['Ativo']);
  });

  it('o DTO público não expõe capacidade nem acumulado', async () => {
    const papel = await criarTipoMaterial({ nome: 'Papel' });

    await criarPontoColeta([papel._id], {
      capacidadeMaximaKg: 500,
      materiaisAceitos: [{ tipoMaterialId: papel._id, capacidadeMaximaKg: 100, acumuladoKg: 37 }],
    });

    const [publico] = await listarPontos(filtro());
    const texto = JSON.stringify(publico);

    expect(texto).not.toContain('capacidadeMaximaKg');
    expect(texto).not.toContain('acumuladoKg');
    expect(publico!.materiaisAceitos[0]).toMatchObject({ nome: 'Papel', perigoso: false });
  });

  it('o gestor vê capacidade e acumulado', async () => {
    const papel = await criarTipoMaterial();

    await criarPontoColeta([papel._id], {
      capacidadeMaximaKg: 500,
      materiaisAceitos: [{ tipoMaterialId: papel._id, capacidadeMaximaKg: 100, acumuladoKg: 37 }],
    });

    const [ponto] = await listarPontos(filtro(), { gestor: true });

    expect(ponto!.capacidadeMaximaKg).toBe(500);
    expect(ponto!.materiaisAceitos[0]).toMatchObject({ capacidadeMaximaKg: 100, acumuladoKg: 37 });
  });

  it('só o gestor lista INATIVO; para os demais o filtro de situação é ignorado', async () => {
    const papel = await criarTipoMaterial();

    await criarPontoColeta([papel._id], { nome: 'Ativo' });
    await criarPontoColeta([papel._id], { nome: 'Inativo', situacao: 'INATIVO' });

    const nomes = async (consulta: Record<string, unknown>, gestor: boolean) =>
      (await listarPontos(filtro(consulta), { gestor })).map((p) => p.nome);

    expect(await nomes({ situacao: 'TODOS' }, true)).toEqual(['Ativo', 'Inativo']);
    expect(await nomes({ situacao: 'INATIVO' }, true)).toEqual(['Inativo']);
    expect(await nomes({}, true)).toEqual(['Ativo']);
    expect(await nomes({ situacao: 'TODOS' }, false)).toEqual(['Ativo']);
    expect(await nomes({ situacao: 'INATIVO' }, false)).toEqual(['Ativo']);
  });

  it('sem resultados devolve lista vazia', async () => {
    expect(await listarPontos(filtro(AQUI))).toEqual([]);
  });

  it('lat sem lng (ou o contrário) é rejeitado pelo schema', () => {
    expect(listarPontosQuerySchema.safeParse({ lat: '-19.9' }).success).toBe(false);
    expect(listarPontosQuerySchema.safeParse({ lng: '-43.9' }).success).toBe(false);
    expect(listarPontosQuerySchema.safeParse({ lat: '95', lng: '0' }).success).toBe(false);
  });
});

describe('obterPonto', () => {
  it('devolve o ponto ATIVO, com a localização em [lng, lat]', async () => {
    const papel = await criarTipoMaterial();
    const ponto = await criarPontoColeta([papel._id], { nome: 'Savassi' });
    const encontrado = await obterPonto(String(ponto._id));

    expect(encontrado).toMatchObject({ id: String(ponto._id), nome: 'Savassi' });
    expect(encontrado.localizacao).toEqual([CENTRO_BH.lng, CENTRO_BH.lat]);
    expect(encontrado.capacidadeMaximaKg).toBeUndefined();
  });

  it('INATIVO: 404 para o público e visível para o gestor', async () => {
    const papel = await criarTipoMaterial();
    const ponto = await criarPontoColeta([papel._id], { situacao: 'INATIVO' });

    await expect(obterPonto(String(ponto._id))).rejects.toMatchObject({
      codigo: 'NAO_ENCONTRADO',
      status: 404,
    });
    expect((await obterPonto(String(ponto._id), { gestor: true })).situacao).toBe('INATIVO');
  });

  it('id inexistente ou malformado → NAO_ENCONTRADO', async () => {
    await expect(obterPonto('665f0000000000000000ffff')).rejects.toMatchObject({
      codigo: 'NAO_ENCONTRADO',
    });
    await expect(obterPonto('nao-e-id')).rejects.toMatchObject({ codigo: 'NAO_ENCONTRADO' });
  });
});

describe('listarMateriais', () => {
  it('devolve o catálogo por nome', async () => {
    await criarTipoMaterial({ nome: 'Vidro' });
    await criarTipoMaterial({ nome: 'Metal', perigoso: false });

    const materiais = await listarMateriais();

    expect(materiais.map((m) => m.nome)).toEqual(['Metal', 'Vidro']);
    expect(materiais[0]).toMatchObject({ pontosPorQuilo: 10, perigoso: false });
  });
});

describe('criarPonto', () => {
  it('grava o ponto ATIVO, com acumulado zerado e coordenadas [lng, lat]', async () => {
    const papel = await criarTipoMaterial();
    const criado = await criarPonto(entrada([String(papel._id)]));
    const salvo = await doBanco(criado.id);

    expect(criado).toMatchObject({
      nome: 'Ecoponto Savassi',
      situacao: 'ATIVO',
      aceitaPerigosos: false,
      capacidadeMaximaKg: 800,
    });
    expect(criado.materiaisAceitos[0]).toMatchObject({ capacidadeMaximaKg: 200, acumuladoKg: 0 });
    expect(salvo.localizacao).toEqual({
      type: 'Point',
      coordinates: [CENTRO_BH.lng, CENTRO_BH.lat],
    });
    expect(() => PontoColeta.validar(salvo as never)).not.toThrow();
  });

  it('aceitaPerigosos fica verdadeiro quando algum material é perigoso', async () => {
    const papel = await criarTipoMaterial();
    const pilha = await criarTipoMaterial({ perigoso: true });

    expect((await criarPonto(entrada([String(papel._id)]))).aceitaPerigosos).toBe(false);
    expect(
      (await criarPonto(entrada([String(papel._id), String(pilha._id)]))).aceitaPerigosos,
    ).toBe(true);
  });

  it('ignora aceitaPerigosos, acumuladoKg e dataInstalacao enviados pelo cliente', async () => {
    const papel = await criarTipoMaterial();
    const corpo = criarPontoSchema.parse({
      ...entrada([String(papel._id)]),
      aceitaPerigosos: true,
      dataInstalacao: '2000-01-01T00:00:00Z',
      materiaisAceitos: [
        { tipoMaterialId: String(papel._id), capacidadeMaximaKg: 50, acumuladoKg: 999 },
      ],
    });
    const criado = await criarPonto(corpo);
    const salvo = await doBanco(criado.id);

    expect(criado.aceitaPerigosos).toBe(false);
    expect(criado.materiaisAceitos[0]!.acumuladoKg).toBe(0);
    expect(new Date(salvo.dataInstalacao as Date).getFullYear()).toBeGreaterThan(2000);
  });

  it('material inexistente → VALIDACAO no campo do material', async () => {
    await expect(criarPonto(entrada(['665f0000000000000000ffff']))).rejects.toMatchObject({
      codigo: 'VALIDACAO',
      campos: { 'materiaisAceitos.0.tipoMaterialId': 'Material não encontrado.' },
    });
    expect(await restheart.listarFiltrado('pontosColeta')).toHaveLength(0);
  });

  it('o ponto criado aparece na listagem pública', async () => {
    const papel = await criarTipoMaterial();

    await criarPonto(entrada([String(papel._id)]));

    expect((await listarPontos(filtro(AQUI))).map((p) => p.nome)).toEqual(['Ecoponto Savassi']);
  });
});

describe('validação do schema de ponto', () => {
  const ID = '665f00000000000000000201';
  const base = {
    nome: 'Ponto',
    endereco: ENDERECO,
    localizacao: [-43.9, -19.9],
    capacidadeMaximaKg: 100,
    materiaisAceitos: [{ tipoMaterialId: ID, capacidadeMaximaKg: 10 }],
  };

  function mensagens(corpo: unknown): Record<string, string> {
    const resultado = criarPontoSchema.safeParse(corpo);

    if (resultado.success) return {};

    return Object.fromEntries(resultado.error.issues.map((i) => [i.path.join('.'), i.message]));
  }

  it('aceita o corpo mínimo válido', () => {
    expect(criarPontoSchema.safeParse(base).success).toBe(true);
  });

  it('coordenadas fora do intervalo', () => {
    expect(mensagens({ ...base, localizacao: [0, -91] })['localizacao.1']).toBe(
      'Latitude inválida.',
    );
    expect(mensagens({ ...base, localizacao: [200, 0] })['localizacao.0']).toBe(
      'Longitude inválida.',
    );
  });

  it('horário em HH:mm com início antes do fim', () => {
    const horario = (horaInicio: string, horaFim: string) => ({
      ...base,
      horarioFuncionamento: [{ diasSemana: ['SEG'], horaInicio, horaFim }],
    });

    expect(criarPontoSchema.safeParse(horario('08:00', '17:30')).success).toBe(true);
    expect(mensagens(horario('17:00', '08:00'))['horarioFuncionamento.0.horaFim']).toBe(
      'O horário de início deve ser antes do fim.',
    );
    expect(mensagens(horario('08:00', '08:00'))['horarioFuncionamento.0.horaFim']).toBe(
      'O horário de início deve ser antes do fim.',
    );
    expect(mensagens(horario('8:00', '17:00'))['horarioFuncionamento.0.horaInicio']).toBe(
      'Use o formato HH:mm.',
    );
    expect(mensagens(horario('08:00', '24:00'))['horarioFuncionamento.0.horaFim']).toBe(
      'Use o formato HH:mm.',
    );
    expect(
      mensagens({
        ...base,
        horarioFuncionamento: [{ diasSemana: [], horaInicio: '08:00', horaFim: '09:00' }],
      })['horarioFuncionamento.0.diasSemana'],
    ).toBe('Escolha ao menos um dia da semana.');
  });

  it('materiais sem repetição, ao menos um, com capacidade maior que 0', () => {
    const material = { tipoMaterialId: ID, capacidadeMaximaKg: 10 };

    expect(
      mensagens({ ...base, materiaisAceitos: [material, material] })[
        'materiaisAceitos.1.tipoMaterialId'
      ],
    ).toBe('Este material já foi informado.');
    expect(mensagens({ ...base, materiaisAceitos: [] }).materiaisAceitos).toBe(
      'Escolha ao menos um material.',
    );
    expect(
      mensagens({ ...base, materiaisAceitos: [{ ...material, capacidadeMaximaKg: 0 }] })[
        'materiaisAceitos.0.capacidadeMaximaKg'
      ],
    ).toBe('A capacidade deve ser maior que 0.');
  });

  it('capacidade do ponto maior que 0', () => {
    expect(mensagens({ ...base, capacidadeMaximaKg: 0 }).capacidadeMaximaKg).toBe(
      'A capacidade deve ser maior que 0.',
    );
    expect(mensagens({ ...base, capacidadeMaximaKg: -5 }).capacidadeMaximaKg).toBe(
      'A capacidade deve ser maior que 0.',
    );
  });

  it('nome e endereço obrigatórios', () => {
    const erros = mensagens({ ...base, nome: '  ', endereco: { ...ENDERECO, cep: '123' } });

    expect(erros.nome).toBe('Informe o nome do ponto.');
    expect(erros['endereco.cep']).toBe('CEP inválido.');
  });

  it('edição exige ao menos um campo', () => {
    expect(editarPontoSchema.safeParse({}).success).toBe(false);
    expect(editarPontoSchema.safeParse({ nome: 'Novo nome' }).success).toBe(true);
  });
});

describe('editarPonto', () => {
  it('muda só o que foi enviado', async () => {
    const papel = await criarTipoMaterial();
    const ponto = await criarPontoColeta([papel._id], { nome: 'Antigo' });
    const editado = await editarPonto(String(ponto._id), editarPontoSchema.parse({ nome: 'Novo' }));
    const salvo = await doBanco(String(ponto._id));

    expect(editado.nome).toBe('Novo');
    expect(salvo).toMatchObject({ nome: 'Novo', capacidadeMaximaKg: 500, situacao: 'ATIVO' });
    expect(salvo.materiaisAceitos).toHaveLength(1);
  });

  it('inativa e reativa; o ponto inativo some da listagem pública', async () => {
    const papel = await criarTipoMaterial();
    const ponto = await criarPontoColeta([papel._id]);
    const id = String(ponto._id);

    await editarPonto(id, editarPontoSchema.parse({ situacao: 'INATIVO' }));
    expect(await listarPontos(filtro())).toHaveLength(0);

    await editarPonto(id, editarPontoSchema.parse({ situacao: 'ATIVO' }));
    expect(await listarPontos(filtro())).toHaveLength(1);
  });

  it('acumuladoKg nunca é alterado: trocar capacidades preserva o acumulado', async () => {
    const papel = await criarTipoMaterial();
    const vidro = await criarTipoMaterial();
    const ponto = await criarPontoColeta([papel._id, vidro._id], {
      materiaisAceitos: [
        { tipoMaterialId: papel._id, capacidadeMaximaKg: 100, acumuladoKg: 42.5 },
        { tipoMaterialId: vidro._id, capacidadeMaximaKg: 100, acumuladoKg: 7 },
      ],
    });
    const editado = await editarPonto(
      String(ponto._id),
      editarPontoSchema.parse({
        materiaisAceitos: [
          { tipoMaterialId: String(vidro._id), capacidadeMaximaKg: 300, acumuladoKg: 0 },
          { tipoMaterialId: String(papel._id), capacidadeMaximaKg: 250, acumuladoKg: 0 },
        ],
      }),
    );
    const porNome = new Map(editado.materiaisAceitos.map((m) => [m.tipoMaterialId, m]));

    expect(porNome.get(String(papel._id))).toMatchObject({
      capacidadeMaximaKg: 250,
      acumuladoKg: 42.5,
    });
    expect(porNome.get(String(vidro._id))).toMatchObject({
      capacidadeMaximaKg: 300,
      acumuladoKg: 7,
    });
  });

  it('material novo entra com acumulado 0 e aceitaPerigosos é recalculado', async () => {
    const papel = await criarTipoMaterial();
    const pilha = await criarTipoMaterial({ perigoso: true });
    const ponto = await criarPontoColeta([papel._id]);
    const id = String(ponto._id);
    const com = await editarPonto(
      id,
      editarPontoSchema.parse({
        materiaisAceitos: [
          { tipoMaterialId: String(papel._id), capacidadeMaximaKg: 100 },
          { tipoMaterialId: String(pilha._id), capacidadeMaximaKg: 20 },
        ],
      }),
    );

    expect(com.aceitaPerigosos).toBe(true);
    expect(com.materiaisAceitos.find((m) => m.tipoMaterialId === String(pilha._id))).toMatchObject({
      acumuladoKg: 0,
    });

    const sem = await editarPonto(
      id,
      editarPontoSchema.parse({
        materiaisAceitos: [{ tipoMaterialId: String(papel._id), capacidadeMaximaKg: 100 }],
      }),
    );

    expect(sem.aceitaPerigosos).toBe(false);
    expect(sem.materiaisAceitos).toHaveLength(1);
  });

  it('não remove material que ainda tem peso acumulado', async () => {
    const papel = await criarTipoMaterial({ nome: 'Papel' });
    const vidro = await criarTipoMaterial({ nome: 'Vidro' });
    const ponto = await criarPontoColeta([papel._id, vidro._id], {
      materiaisAceitos: [
        { tipoMaterialId: papel._id, capacidadeMaximaKg: 100, acumuladoKg: 0 },
        { tipoMaterialId: vidro._id, capacidadeMaximaKg: 100, acumuladoKg: 12 },
      ],
    });

    await expect(
      editarPonto(
        String(ponto._id),
        editarPontoSchema.parse({
          materiaisAceitos: [{ tipoMaterialId: String(papel._id), capacidadeMaximaKg: 100 }],
        }),
      ),
    ).rejects.toMatchObject({
      codigo: 'VALIDACAO',
      campos: { materiaisAceitos: expect.any(String) },
    });

    const salvo = await doBanco(String(ponto._id));

    expect(salvo.materiaisAceitos).toHaveLength(2);
  });

  it('atualiza localização, horário, telefone e endereço; telefone vazio remove o campo', async () => {
    const papel = await criarTipoMaterial();
    const ponto = await criarPontoColeta([papel._id], { telefone: '(31) 1111-1111' });
    const id = String(ponto._id);
    const editado = await editarPonto(
      id,
      editarPontoSchema.parse({
        localizacao: [-43.95, -19.95],
        horarioFuncionamento: [{ diasSemana: ['SAB'], horaInicio: '09:00', horaFim: '12:00' }],
        endereco: { ...ENDERECO, numero: '999' },
        telefone: '',
      }),
    );
    const salvo = await doBanco(id);

    expect(editado.localizacao).toEqual([-43.95, -19.95]);
    expect(editado.horarioFuncionamento[0]).toMatchObject({ diasSemana: ['SAB'] });
    expect(editado.endereco.numero).toBe('999');
    expect(editado.telefone).toBeNull();
    expect(salvo).not.toHaveProperty('telefone');
  });

  it('ponto inexistente → NAO_ENCONTRADO', async () => {
    await expect(
      editarPonto('665f0000000000000000ffff', editarPontoSchema.parse({ nome: 'x' })),
    ).rejects.toMatchObject({ codigo: 'NAO_ENCONTRADO', status: 404 });
    await expect(editarPonto('lixo', editarPontoSchema.parse({ nome: 'x' }))).rejects.toMatchObject(
      {
        codigo: 'NAO_ENCONTRADO',
      },
    );
  });
});

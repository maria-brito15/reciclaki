// src/seed.test.ts
import { describe, expect, it } from 'vitest';
import { ObjectId } from '@/models/comum';
import { validarCnpj, validarCpf } from '@/lib/documentos';
import { calcularPontos, paraGramas } from '@/lib/pesos';
import {
  COLECOES,
  type IDescarte,
  type IOrganizacao,
  type IPontoColeta,
  type IUsuario,
} from '@/models';
import { TOTAL_DE_DOCUMENTOS, contarDocumentos, lerJsonc, montarSeed } from '../scripts/seed-dados';

const SENHA = 'senha-de-teste-123';

describe('seed', () => {
  it('tem 22 documentos: 15 do JSONC + 7 extras', async () => {
    expect(Object.values(lerJsonc()).flat()).toHaveLength(15);

    const dados = await montarSeed(SENHA);

    expect(contarDocumentos(dados)).toBe(TOTAL_DE_DOCUMENTOS);
    expect(dados.tiposMateriais).toHaveLength(7);
    expect(dados.pontosColeta).toHaveLength(2);
    expect(dados.recompensas).toHaveLength(2);
  });

  it('a recompensa principal está válida em qualquer data de carga; a promocional, vencida', async () => {
    for (const agora of [new Date('2026-12-31T23:59:59Z'), new Date('2031-07-01T12:00:00Z')]) {
      const { recompensas } = await montarSeed(SENHA, agora);
      const validas = recompensas.filter((r) => (r.dataValidade as Date) > agora);

      expect(validas.map((r) => String(r.descricao))).toHaveLength(1);
      expect(validas[0]!.descricao).not.toMatch(/encerrada/);
    }
  });

  it('converte ids em ObjectId e datas em Date', async () => {
    const dados = await montarSeed(SENHA);
    const descarte = dados.descartes[0] as unknown as IDescarte;

    expect(descarte._id).toBeInstanceOf(ObjectId);
    expect(descarte.usuarioId).toBeInstanceOf(ObjectId);
    expect(descarte.dataHora).toBeInstanceOf(Date);
    expect(descarte.itens[0]!.tipoMaterialId).toBeInstanceOf(ObjectId);
  });

  it('todos os documentos passam na validação dos modelos RESTHeart', async () => {
    const dados = await montarSeed(SENHA);

    for (const { nome, modelo } of COLECOES) {
      for (const documento of dados[nome]) {
        expect(
          () => modelo.validar(documento as never),
          `${nome} ${String(documento._id)}`,
        ).not.toThrow();
      }
    }
  });

  it('usuários: senha com hash, CPFs e CNPJ válidos, só CATADOR com organização', async () => {
    const dados = await montarSeed(SENHA);
    const usuarios = dados.usuarios as unknown as IUsuario[];

    for (const usuario of usuarios) {
      expect(validarCpf(usuario.cpf), usuario.nome).toBe(true);
      expect(usuario.senhaHash).toMatch(/^\$2[aby]\$10\$/);
      expect(Boolean(usuario.organizacaoId)).toBe(usuario.perfil === 'CATADOR');
    }

    for (const organizacao of dados.organizacoes as unknown as IOrganizacao[]) {
      expect(validarCnpj(organizacao.cnpj)).toBe(true);
    }
  });

  it('números do roteiro de demonstração', async () => {
    const dados = await montarSeed(SENHA);
    const descartes = dados.descartes as unknown as IDescarte[];

    for (const descarte of descartes) {
      const pontos = calcularPontos(
        descarte.itens.map((i) => ({
          gramas: paraGramas(i.pesoKg),
          pontosPorQuilo: i.pontosPorQuiloAplicado,
        })),
      );

      expect(descarte.pontosGerados).toBe(pontos);
    }
    expect(descartes.map((d) => d.pontosGerados)).toEqual([19, 100]);

    const totalKg = descartes.flatMap((d) => d.itens).reduce((soma, i) => soma + i.pesoKg, 0);

    expect(totalKg).toBe(55.5);

    const usuarios = dados.usuarios as unknown as IUsuario[];

    expect(usuarios.find((u) => u.email === 'rosana.lima@exemplo.com')!.saldoPontos).toBe(4);
    expect(dados.recolhimentos[0]!.pesoTotalKg).toBe(54.5);
    expect(dados.resgates[0]!.codigo).toBe('RES-2026-00031');
    expect(dados.denuncias[0]!.protocolo).toBe('REC-2026-00123');
    expect((dados.denuncias[0]!.historico as unknown[]).length).toBe(4);
    expect(dados.apoiosSugestoes).toHaveLength(1);
  });

  it('ponto ATIVO é único; materiais extras só existem no ponto INATIVO', async () => {
    const dados = await montarSeed(SENHA);
    const pontos = dados.pontosColeta as unknown as IPontoColeta[];
    const ativos = pontos.filter((p) => p.situacao === 'ATIVO');

    expect(ativos).toHaveLength(1);

    const idsNoAtivo = new Set(ativos[0]!.materiaisAceitos.map((m) => m.tipoMaterialId.toString()));
    const extras = (dados.tiposMateriais as unknown as { _id: ObjectId }[]).filter(
      (m) => !idsNoAtivo.has(m._id.toString()),
    );

    expect(extras).toHaveLength(5);
  });
});

// src/lib/navegacao.ts
// Mapa de navegação do app (puro, sem React): destinos por papel, seções e sub-abas.
import type { Perfil } from '@/lib/perfis';

export type IconeNav =
  | 'inicio'
  | 'reciclar'
  | 'impacto'
  | 'perfil'
  | 'materiais'
  | 'recompensas'
  | 'entrar'
  | 'denuncias'
  | 'sugestoes'
  | 'pontos'
  | 'ocupacao'
  | 'recolhimentos'
  | 'resgates';

export interface DestinoNav {
  href: string;
  rotulo: string;
  icone: IconeNav;
  /** Prefixos de rota que mantêm este destino ativo. `/` só casa exato. */
  prefixos: string[];
}

export interface AbaNav {
  href: string;
  rotulo: string;
}

export const DESTINOS_VISITANTE: DestinoNav[] = [
  { href: '/mapa', rotulo: 'Início', icone: 'inicio', prefixos: ['/mapa', '/pontos'] },
  { href: '/materiais', rotulo: 'Materiais', icone: 'materiais', prefixos: ['/materiais'] },
  { href: '/recompensas', rotulo: 'Recompensas', icone: 'recompensas', prefixos: ['/recompensas'] },
  { href: '/painel', rotulo: 'Impacto', icone: 'impacto', prefixos: ['/painel'] },
];

/** Na barra inferior o visitante vê 4 destinos: o último leva ao login. */
export const DESTINOS_VISITANTE_BARRA: DestinoNav[] = [
  DESTINOS_VISITANTE[0],
  DESTINOS_VISITANTE[1],
  DESTINOS_VISITANTE[3],
  { href: '/entrar', rotulo: 'Entrar', icone: 'entrar', prefixos: ['/entrar', '/cadastrar'] },
];

export const DESTINOS_PARTICIPANTE: DestinoNav[] = [
  { href: '/mapa', rotulo: 'Início', icone: 'inicio', prefixos: ['/mapa', '/pontos'] },
  {
    href: '/descartes',
    rotulo: 'Reciclar',
    icone: 'reciclar',
    prefixos: ['/descartes', '/materiais', '/catador'],
  },
  {
    href: '/painel',
    rotulo: 'Impacto',
    icone: 'impacto',
    prefixos: ['/painel', '/denuncias', '/sugestoes'],
  },
  {
    href: '/perfil',
    rotulo: 'Perfil',
    icone: 'perfil',
    prefixos: ['/perfil', '/resgates', '/recompensas'],
  },
];

export const DESTINOS_GESTOR: DestinoNav[] = [
  { href: '/gestor/denuncias', rotulo: 'Denúncias', icone: 'denuncias', prefixos: ['/gestor/denuncias'] },
  { href: '/gestor/sugestoes', rotulo: 'Sugestões', icone: 'sugestoes', prefixos: ['/gestor/sugestoes'] },
  { href: '/gestor/pontos', rotulo: 'Pontos', icone: 'pontos', prefixos: ['/gestor/pontos'] },
  { href: '/gestor/ocupacao', rotulo: 'Ocupação', icone: 'ocupacao', prefixos: ['/gestor/ocupacao'] },
  {
    href: '/gestor/recolhimentos',
    rotulo: 'Recolhimentos',
    icone: 'recolhimentos',
    prefixos: ['/gestor/recolhimentos'],
  },
  { href: '/gestor/resgates', rotulo: 'Resgates', icone: 'resgates', prefixos: ['/gestor/resgates'] },
  { href: '/painel', rotulo: 'Transparência', icone: 'impacto', prefixos: ['/painel'] },
];

/** Barra inferior do gestor: 3 destinos + "Mais" com o restante. */
export const GESTOR_BARRA = DESTINOS_GESTOR.slice(0, 3);
export const GESTOR_MAIS = DESTINOS_GESTOR.slice(3);

export function casaPrefixo(caminho: string, prefixo: string): boolean {
  if (prefixo === '/') return caminho === '/';

  return caminho === prefixo || caminho.startsWith(`${prefixo}/`);
}

export function destinoAtivo(destinos: DestinoNav[], caminho: string): DestinoNav | undefined {
  return destinos.find((d) => d.prefixos.some((p) => casaPrefixo(caminho, p)));
}

export function destinosDoPerfil(perfil: Perfil | null): DestinoNav[] {
  if (perfil === 'GESTOR') return DESTINOS_GESTOR;
  if (perfil === 'CIDADAO' || perfil === 'CATADOR') return DESTINOS_PARTICIPANTE;

  return DESTINOS_VISITANTE;
}

/** Sub-abas da seção do destino ativo (somente cidadão/catador). */
export function abasDaSecao(destino: DestinoNav | undefined, perfil: Perfil | null): AbaNav[] {
  if (!destino || (perfil !== 'CIDADAO' && perfil !== 'CATADOR')) return [];

  switch (destino.rotulo) {
    case 'Reciclar': {
      const abas: AbaNav[] = [
        { href: '/descartes/novo', rotulo: 'Novo descarte' },
        { href: '/descartes', rotulo: 'Meus descartes' },
        { href: '/materiais', rotulo: 'Materiais' },
      ];

      if (perfil === 'CATADOR') abas.push({ href: '/catador/entrega', rotulo: 'Entrega' });

      return abas;
    }
    case 'Impacto':
      return [
        { href: '/painel', rotulo: 'Transparência' },
        { href: '/denuncias', rotulo: 'Minhas denúncias' },
        { href: '/denuncias/nova', rotulo: 'Nova denúncia' },
        { href: '/sugestoes', rotulo: 'Sugestões' },
        { href: '/sugestoes/nova', rotulo: 'Sugerir ponto' },
      ];
    case 'Perfil':
      return [
        { href: '/perfil', rotulo: 'Meu perfil' },
        { href: '/recompensas', rotulo: 'Recompensas' },
        { href: '/resgates', rotulo: 'Meus resgates' },
      ];
    default:
      return [];
  }
}

/** A aba mais específica (maior prefixo) que casa com o caminho. */
export function abaAtiva(abas: AbaNav[], caminho: string): AbaNav | undefined {
  return abas
    .filter((aba) => casaPrefixo(caminho, aba.href))
    .sort((a, b) => b.href.length - a.href.length)[0];
}

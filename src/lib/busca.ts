// src/lib/busca.ts
const PALAVRAS_VAZIAS = new Set([
  'a',
  'o',
  'as',
  'os',
  'e',
  'de',
  'da',
  'do',
  'das',
  'dos',
  'em',
  'no',
  'na',
  'nos',
  'nas',
  'um',
  'uma',
  'com',
  'para',
  'por',
]);

const MINIMO_PARA_PREFIXO = 3;

export function removerAcentos(texto: string): string {
  return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '');
}

export function singularizar(palavra: string): string {
  if (palavra.length <= 3) return palavra;
  if (/[oa]es$/.test(palavra)) return `${palavra.slice(0, -3)}ao`;
  if (/[aeou]is$/.test(palavra)) return `${palavra.slice(0, -2)}l`;
  if (palavra.endsWith('ns')) return `${palavra.slice(0, -2)}m`;
  if (/[rz]es$/.test(palavra)) return palavra.slice(0, -2);
  if (palavra.endsWith('s') && !palavra.endsWith('ss')) return palavra.slice(0, -1);

  return palavra;
}

export function termosDeBusca(texto: string): string[] {
  return removerAcentos(texto.toLowerCase())
    .split(/[^a-z0-9]+/)
    .filter((palavra) => palavra.length > 0 && !PALAVRAS_VAZIAS.has(palavra))
    .map(singularizar);
}

export interface CamposBuscaveis {
  nome: string;
  palavrasChave: readonly string[];
}

export interface Relevancia {
  termosEncontrados: number;
  pontuacao: number;
}

function pontuarTermo(termo: string, nome: readonly string[], chaves: readonly string[]): number {
  if (nome.includes(termo)) return 3;
  if (chaves.includes(termo)) return 2;
  if (termo.length < MINIMO_PARA_PREFIXO) return 0;

  return [...nome, ...chaves].some((palavra) => palavra.startsWith(termo)) ? 1 : 0;
}

export function relevancia(termos: readonly string[], campos: CamposBuscaveis): Relevancia | null {
  const nome = termosDeBusca(campos.nome);
  const chaves = campos.palavrasChave.flatMap(termosDeBusca);
  let termosEncontrados = 0;
  let pontuacao = 0;

  for (const termo of termos) {
    const pontos = pontuarTermo(termo, nome, chaves);

    if (pontos > 0) termosEncontrados += 1;
    pontuacao += pontos;
  }

  return termosEncontrados > 0 ? { termosEncontrados, pontuacao } : null;
}

export function compararRelevancia(a: Relevancia, b: Relevancia): number {
  return b.termosEncontrados - a.termosEncontrados || b.pontuacao - a.pontuacao;
}

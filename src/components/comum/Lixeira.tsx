/** O banco guarda a cor no masculino ou no feminino ("VERMELHO", "VERMELHA"). */
const CORES: Record<string, { cor: string; nome: string }> = {
  AZUL: { cor: 'azul', nome: 'azul' },
  VERMELHO: { cor: 'vermelho', nome: 'vermelha' },
  VERMELHA: { cor: 'vermelho', nome: 'vermelha' },
  VERDE: { cor: 'verde', nome: 'verde' },
  AMARELO: { cor: 'amarelo', nome: 'amarela' },
  AMARELA: { cor: 'amarelo', nome: 'amarela' },
  MARROM: { cor: 'marrom', nome: 'marrom' },
  LARANJA: { cor: 'laranja', nome: 'laranja' },
  PRETO: { cor: 'preto', nome: 'preta' },
  PRETA: { cor: 'preto', nome: 'preta' },
  BRANCO: { cor: 'branco', nome: 'branca' },
  BRANCA: { cor: 'branco', nome: 'branca' },
  ROXO: { cor: 'roxo', nome: 'roxa' },
  ROXA: { cor: 'roxo', nome: 'roxa' },
  CINZA: { cor: 'cinza', nome: 'cinza' },
};

/** Cor da lixeira como se fala: "lixeira vermelha". */
export function nomeDaCor(corLixeira: string): string {
  return CORES[corLixeira]?.nome ?? corLixeira.toLowerCase();
}

/** Desenho de uma lixeira na cor do material. É só apoio: o nome da cor ou do material vem em texto. */
export function Lixeira({ cor, tamanho = 20 }: { cor: string; tamanho?: number }) {
  const token = CORES[cor]?.cor ?? 'cinza';

  return (
    <svg
      className="rk-lixeira"
      width={tamanho}
      height={tamanho * 1.15}
      viewBox="0 0 20 23"
      aria-hidden="true"
    >
      <path d="M2 7h16l-1.7 15.5H3.7z" fill={`var(--lixeira-${token})`} />
      <rect x="0.5" y="2" width="19" height="4" rx="1.5" fill={`var(--lixeira-${token}-tampa)`} />
    </svg>
  );
}

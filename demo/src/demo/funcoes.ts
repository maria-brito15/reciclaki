import exemplos from './exemplos.json';
import type { PerfilDeTeste } from './contas';

export type Quem = PerfilDeTeste | 'VISITANTE';

export interface Funcao {
  id: string;
  titulo: string;
  texto: string;
  href: string;
}

export interface Grupo {
  quem: Quem;
  titulo: string;
  texto: string;
  funcoes: Funcao[];
}

export const GRUPOS: Grupo[] = [
  {
    quem: 'VISITANTE',
    titulo: 'Qualquer pessoa',
    texto: 'Não precisa de conta.',
    funcoes: [
      { id: 'mapa', titulo: 'Mapa dos pontos', texto: 'Busque um material e veja onde ele é aceito.', href: '/mapa' },
      { id: 'materiais', titulo: 'Onde descartar', texto: 'Cor da lixeira, como separar e quantos pontos vale.', href: '/materiais' },
      { id: 'ponto', titulo: 'Detalhe do ponto', texto: 'Endereço, horário, materiais e rota.', href: `/pontos/ver?id=${exemplos.pontoId}` },
      { id: 'catalogo', titulo: 'Catálogo de recompensas', texto: 'O que dá para trocar e por quantos pontos.', href: '/recompensas' },
      { id: 'painel', titulo: 'Painel de transparência', texto: 'Os números da cidade, sem dados pessoais.', href: '/painel' },
      { id: 'cadastro', titulo: 'Criar conta', texto: 'Cidadão ou catador. CPF para testar: 390.533.447-05.', href: '/cadastrar' },
    ],
  },
  {
    quem: 'CIDADAO',
    titulo: 'Cidadã',
    texto: 'Você entra como Rosana, que já tem pontos e histórico.',
    funcoes: [
      { id: 'descarte', titulo: 'Registrar descarte', texto: 'Escolha o ponto, pese os materiais e ganhe pontos.', href: '/descartes/novo' },
      { id: 'descartes', titulo: 'Meus descartes', texto: 'Tudo o que ela já entregou.', href: '/descartes' },
      { id: 'resgatar', titulo: 'Trocar pontos', texto: 'Resgate uma recompensa com o saldo.', href: '/recompensas' },
      { id: 'resgates', titulo: 'Meus resgates', texto: 'Códigos disponíveis e já usados.', href: '/resgates' },
      { id: 'comprovante', titulo: 'Comprovante', texto: 'O código para mostrar na retirada.', href: `/resgates/ver?codigo=${exemplos.codigoDaCidada}` },
      { id: 'denunciar', titulo: 'Denunciar lixo', texto: 'Local no mapa, foto e descrição.', href: '/denuncias/nova' },
      { id: 'acompanhar', titulo: 'Acompanhar denúncia', texto: 'Cada etapa, do protocolo à limpeza.', href: `/denuncias/ver?protocolo=${exemplos.protocolo}` },
      { id: 'sugerir', titulo: 'Sugerir um ponto', texto: 'Indique um lugar para coleta.', href: '/sugestoes/nova' },
      { id: 'apoiar', titulo: 'Apoiar sugestão', texto: 'Com 15 apoios, vira demanda popular.', href: `/sugestoes/ver?id=${exemplos.sugestaoId}` },
      { id: 'perfil', titulo: 'Perfil', texto: 'Dados, endereço, senha e saldo.', href: '/perfil' },
    ],
  },
  {
    quem: 'CATADOR',
    titulo: 'Catadora',
    texto: 'Você entra como Fátima, que entrega grandes volumes.',
    funcoes: [
      { id: 'entrega', titulo: 'Registrar entrega', texto: 'Alto contraste, botões grandes e foto obrigatória.', href: '/catador/entrega' },
      { id: 'historico', titulo: 'Histórico de entregas', texto: 'Quanto ela já entregou e ganhou.', href: '/descartes' },
    ],
  },
  {
    quem: 'GESTOR',
    titulo: 'Gestora',
    texto: 'Você entra como Ana, da prefeitura.',
    funcoes: [
      { id: 'g-denuncias', titulo: 'Fila de denúncias', texto: 'Filtre por situação e abra cada uma.', href: '/gestor/denuncias' },
      { id: 'g-avancar', titulo: 'Avançar denúncia', texto: 'Mude a etapa. Resolver exige foto.', href: `/gestor/denuncias/ver?id=${exemplos.denunciaId}` },
      { id: 'g-sugestoes', titulo: 'Moderar sugestões', texto: 'Aprove, rejeite e veja as mais apoiadas.', href: '/gestor/sugestoes' },
      { id: 'g-pontos', titulo: 'Pontos de coleta', texto: 'Ativos e inativos, com edição.', href: '/gestor/pontos' },
      { id: 'g-novo-ponto', titulo: 'Cadastrar ponto', texto: 'Endereço, horários, materiais e capacidade.', href: '/gestor/pontos/novo' },
      { id: 'g-ocupacao', titulo: 'Ocupação', texto: 'Quais pontos estão enchendo.', href: '/gestor/ocupacao' },
      { id: 'g-recolher', titulo: 'Registrar recolhimento', texto: 'A cooperativa retira e o ponto esvazia.', href: '/gestor/recolhimentos/novo' },
      { id: 'g-recolhimentos', titulo: 'Recolhimentos', texto: 'Histórico com filtros.', href: '/gestor/recolhimentos' },
      { id: 'g-validar', titulo: 'Validar resgate', texto: `Teste com o código ${exemplos.codigoParaValidar}.`, href: '/gestor/resgates' },
    ],
  },
];

export interface Roteiro {
  titulo: string;
  passos: { quem: PerfilDeTeste; texto: string; href: string }[];
}

export const ROTEIROS: Roteiro[] = [
  {
    titulo: 'Do descarte à recompensa',
    passos: [
      { quem: 'CIDADAO', texto: 'Registre um descarte e veja o saldo subir', href: '/descartes/novo' },
      { quem: 'CIDADAO', texto: 'Troque pontos por uma recompensa e copie o código', href: '/recompensas' },
      { quem: 'GESTOR', texto: 'Cole o código e marque como utilizado', href: '/gestor/resgates' },
    ],
  },
  {
    titulo: 'Da denúncia à limpeza',
    passos: [
      { quem: 'CIDADAO', texto: 'Denuncie um local com lixo acumulado', href: '/denuncias/nova' },
      { quem: 'GESTOR', texto: 'Abra a denúncia e avance as etapas', href: '/gestor/denuncias' },
      { quem: 'CIDADAO', texto: 'Acompanhe a linha do tempo', href: '/denuncias' },
    ],
  },
  {
    titulo: 'Da entrega ao caminhão',
    passos: [
      { quem: 'CATADOR', texto: 'Registre uma entrega com foto', href: '/catador/entrega' },
      { quem: 'GESTOR', texto: 'Veja a ocupação do ponto aumentar', href: '/gestor/ocupacao' },
      { quem: 'GESTOR', texto: 'Registre o recolhimento e esvazie o ponto', href: '/gestor/recolhimentos/novo' },
    ],
  },
];

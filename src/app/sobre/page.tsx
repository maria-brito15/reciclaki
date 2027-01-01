// src/app/sobre/page.tsx
import type { Metadata } from 'next';
import { ArrowRight, Database, Layers, Map, Users } from 'lucide-react';
import { LinkBotao } from '@/components/ui/link-botao';

export const metadata: Metadata = {
  title: 'Sobre o projeto',
  description:
    'Conheça a história, os princípios e a tecnologia por trás do Reciclaki, o sistema de coleta seletiva de Belo Horizonte.',
};

const NUMEROS = [
  { valor: '5', rotulo: 'entrevistas que fundamentaram o projeto' },
  { valor: '3', rotulo: 'perfis de usuário: cidadão, catador e gestor' },
  { valor: '12', rotulo: 'requisitos funcionais, construídos em 2 sprints' },
  { valor: '11', rotulo: 'coleções no banco, enxuto e sem repetição' },
];

const PRINCIPIOS = [
  ['Simplicidade primeiro', 'Priorizamos o que funciona bem e foi validado com pessoas reais, em vez de acumular funcionalidades.'],
  ['Regras no servidor', 'Pontos, saldo, datas e permissões são sempre calculados no servidor. Nada confia no cliente.'],
  ['Tudo ou nada', 'Operações que mexem em saldo e acumulado do ponto são transacionais: se algo falha, nada é gravado.'],
  ['Números honestos', 'O painel separa descartes de recolhimentos para nunca contar o mesmo material duas vezes.'],
  ['Sem apagar histórico', 'Não existe exclusão nem cancelamento: pontos são inativados e cada denúncia guarda sua linha do tempo.'],
  ['Acessível por padrão', 'Foco visível, contraste AA, alvos de toque de 44 px e uma tela de alto contraste para o catador.'],
];

const TECNOLOGIA = [
  { Icone: Layers, titulo: 'Aplicação', texto: 'Next.js (App Router) e TypeScript em modo estrito, com front e API no mesmo repositório.' },
  { Icone: Database, titulo: 'Dados', texto: 'MongoDB Atlas com transações, Mongoose e validação com Zod em toda entrada.' },
  { Icone: Map, titulo: 'Mapa', texto: 'Leaflet com OpenStreetMap, sem chave de API, e rota pelo Google Maps.' },
  { Icone: Users, titulo: 'Qualidade', texto: 'Testes com Vitest e Playwright, ESLint e integração contínua em todo pull request.' },
];

const FUTURO = [
  'Recuperação de senha e verificação de e-mail',
  'Notificações push sobre o andamento das denúncias',
  'Integração externa para entrega de recompensas',
  'Recolhimento automático a partir da capacidade dos pontos',
  'Módulo para comércios e logística reversa',
];

const FAQ = [
  ['Preciso pagar para usar?', 'Não. O cadastro de cidadão e de catador é gratuito.'],
  ['Como os pontos são calculados?', 'Peso do material vezes os pontos por quilo daquele material, somados e arredondados para um número inteiro.'],
  ['Posso trocar os pontos por dinheiro?', 'Não. Os pontos são trocados por recompensas do catálogo, como o vale-transporte. A entrega do benefício é manual, validada pelo gestor por um código.'],
  ['Meus dados ficam públicos?', 'Não. O painel é anônimo, e a API nunca devolve CPF, telefone ou saldo de outras pessoas. É preciso ter 18 anos ou mais para se cadastrar.'],
  ['Como vira gestor?', 'Contas de gestor são criadas pela equipe responsável, não pelo cadastro público.'],
  ['E se eu errar o peso?', 'O peso é autodeclarado, um risco assumido no MVP. Por isso há teto por item, foto obrigatória para catadores e limite de requisições.'],
];

export default function PaginaSobre() {
  return (
    <>
      <section className="rk-lp-hero rk-lp-hero--curto" aria-labelledby="t-sobre">
        <div className="rk-container rk-lp-hero__texto rk-lp-hero__texto--centro">
          <span className="rk-selo">Sobre o projeto</span>
          <h1 id="t-sobre">
            Reciclar deve ser fácil, <span>e a cidade deve poder conferir.</span>
          </h1>
          <p>
            O Reciclaki conecta quem descarta, quem coleta e quem gerencia, com regras claras e dados
            abertos ao público.
          </p>
        </div>
      </section>

      <section className="rk-container rk-numeros" aria-label="O projeto em números">
        <dl className="rk-numeros__grade">
          {NUMEROS.map((n) => (
            <div key={n.rotulo} className="rk-numeros__item">
              <dd>{n.valor}</dd>
              <dt>{n.rotulo}</dt>
            </div>
          ))}
        </dl>
      </section>

      <section className="rk-secao" aria-labelledby="t-problema">
        <div className="rk-container rk-duas-colunas">
          <div>
            <span className="rk-secao__sobretitulo">O problema</span>
            <h2 id="t-problema">Faltava um caminho simples entre o material e o ponto certo</h2>
          </div>
          <div className="rk-prosa">
            <p>
              Em Belo Horizonte, muita gente não sabe onde descartar cada material, quais pontos
              estão funcionando ou o que acontece depois da entrega. Catadores, por sua vez, precisam
              registrar o que levam, e a gestão pública precisa acompanhar denúncias e a ocupação dos
              pontos.
            </p>
            <p>
              O Reciclaki reúne tudo isso: mapa e busca por material, pontos que viram recompensas,
              denúncias com protocolo e um painel de transparência aberto a qualquer pessoa.
            </p>
          </div>
        </div>
      </section>

      <section className="rk-secao rk-secao--suave" aria-labelledby="t-nasceu">
        <div className="rk-container rk-duas-colunas">
          <div>
            <span className="rk-secao__sobretitulo">Como nasceu</span>
            <h2 id="t-nasceu">Ouvir antes de construir</h2>
          </div>
          <div className="rk-prosa">
            <p>
              O projeto partiu de entrevistas qualitativas com cinco pessoas: uma moradora do
              Aglomerado da Serra, uma estudante, um comerciante, um coletor e uma catadora. As
              histórias delas definiram o que entrou no sistema.
            </p>
            <p>
              A primeira versão tentava resolver demais: comércio, agendamento, certificados,
              créditos de logística reversa, enquetes e notificações. Foi revisada e reduzida de 17
              para 11 coleções, mantendo o núcleo que as entrevistas validaram. O restante virou
              trabalho futuro.
            </p>
          </div>
        </div>
      </section>

      <section id="principios" className="rk-secao" aria-labelledby="t-princ">
        <div className="rk-container">
          <header className="rk-secao__cab">
            <span className="rk-secao__sobretitulo">Princípios</span>
            <h2 id="t-princ">Decisões que guiam o sistema</h2>
          </header>
          <div className="rk-principios rk-principios--tres">
            {PRINCIPIOS.map(([titulo, texto]) => (
              <div key={titulo} className="rk-principio">
                <h3>{titulo}</h3>
                <p>{texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="rk-secao rk-secao--suave" aria-labelledby="t-tec">
        <div className="rk-container">
          <header className="rk-secao__cab">
            <span className="rk-secao__sobretitulo">Tecnologia</span>
            <h2 id="t-tec">Uma stack só, do banco à tela</h2>
          </header>
          <div className="rk-principios">
            {TECNOLOGIA.map(({ Icone, titulo, texto }) => (
              <div key={titulo} className="rk-principio">
                <Icone size={26} aria-hidden="true" />
                <h3>{titulo}</h3>
                <p>{texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="rk-secao" aria-labelledby="t-equipe">
        <div className="rk-container rk-duas-colunas">
          <div>
            <span className="rk-secao__sobretitulo">Equipe e método</span>
            <h2 id="t-equipe">Sete desenvolvedores, dois sprints</h2>
            <p>
              Cada pessoa cuida de requisitos inteiros, do banco à tela, com Kanban, revisão em todo
              pull request e review com o PO ao fim de cada sprint.
            </p>
          </div>
          <div className="rk-exemplo">
            <h3>O que ainda fica para depois</h3>
            <ul className="rk-lista-simples">
              {FUTURO.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="perguntas" className="rk-secao rk-secao--suave" aria-labelledby="t-faq">
        <div className="rk-container rk-container--estreito">
          <header className="rk-secao__cab">
            <span className="rk-secao__sobretitulo">Perguntas frequentes</span>
            <h2 id="t-faq">Tire suas dúvidas</h2>
          </header>
          <div className="rk-faq">
            {FAQ.map(([pergunta, resposta]) => (
              <details key={pergunta}>
                <summary>{pergunta}</summary>
                <p>{resposta}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="rk-container" aria-labelledby="t-cta-sobre">
        <div className="rk-cta">
          <h2 id="t-cta-sobre">Faça parte da coleta seletiva da sua cidade</h2>
          <p>Encontre um ponto perto de você ou crie sua conta em menos de um minuto.</p>
          <div className="rk-cta__acoes">
            <LinkBotao variante="laranja" tamanho="grande" href="/cadastrar">
              Criar conta gratuita
            </LinkBotao>
            <LinkBotao variante="contorno" tamanho="grande" href="/mapa" className="rk-btn--sobre-escuro">
              Ver o mapa <ArrowRight size={18} aria-hidden="true" />
            </LinkBotao>
          </div>
        </div>
      </section>
    </>
  );
}

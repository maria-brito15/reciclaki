// src/app/page.tsx — homepage institucional
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  ChartColumn,
  Gift,
  Lightbulb,
  Megaphone,
  Search,
  ShieldCheck,
  Recycle,
  Truck,
  UserRound,
  Landmark,
  Eye,
  Lock,
  Scale,
} from 'lucide-react';
import { NumerosAoVivo } from '@/components/institucional/NumerosAoVivo';
import { LinkBotao } from '@/components/ui/link-botao';

export const metadata: Metadata = {
  title: { absolute: 'Reciclaki — Descarte certo, ganhe pontos em Belo Horizonte' },
  description:
    'Encontre pontos de coleta, descarte cada material do jeito certo, acumule pontos e troque por recompensas. Tudo com transparência para a cidade.',
};

const PASSOS = [
  {
    Icone: Search,
    titulo: 'Encontre o ponto certo',
    texto:
      'Digite o material, como “pilha” ou “papelão”, e veja no mapa só os pontos ativos que realmente o aceitam.',
  },
  {
    Icone: Recycle,
    titulo: 'Descarte e registre',
    texto:
      'Leve o material separado, informe o peso no app e saiba a cor da lixeira e como separar cada item.',
  },
  {
    Icone: ChartColumn,
    titulo: 'Acumule pontos',
    texto: 'Cada quilo vale pontos, e materiais mais difíceis de descartar valem mais. O saldo é só seu.',
  },
  {
    Icone: Gift,
    titulo: 'Troque por recompensas',
    texto: 'Com saldo suficiente, gere um código de resgate e retire o benefício. O gestor valida o código.',
  },
];

const PERFIS = [
  {
    Icone: UserRound,
    titulo: 'Cidadão',
    texto: 'Quem quer descartar certo e ser recompensado por isso.',
    itens: ['Mapa e busca por material', 'Pontos a cada descarte', 'Denúncias e sugestões de pontos'],
    href: '/cadastrar',
    cta: 'Criar conta',
  },
  {
    Icone: Truck,
    titulo: 'Catador',
    texto: 'Quem entrega grandes volumes, de forma autônoma ou ligado a uma cooperativa.',
    itens: [
      'Tela de alto contraste e botões grandes',
      'Foto como comprovante da entrega',
      'Histórico de “quanto entreguei”',
    ],
    href: '/cadastrar',
    cta: 'Criar conta de catador',
  },
  {
    Icone: Landmark,
    titulo: 'Gestor público',
    texto: 'Prefeitura ou SLU, cuidando da operação dos pontos e da cidade.',
    itens: [
      'Denúncias com linha do tempo',
      'Ocupação dos pontos e recolhimentos',
      'Moderação de sugestões e validação de resgates',
    ],
    href: '/entrar',
    cta: 'Entrar como gestor',
  },
];

const ETAPAS_DENUNCIA = [
  { titulo: 'Recebida', texto: 'Protocolo gerado na hora' },
  { titulo: 'Encaminhada', texto: 'Segue para a regional' },
  { titulo: 'Equipe designada', texto: 'Limpeza programada' },
  { titulo: 'Resolvida', texto: 'Com foto de comprovação' },
];

const PRINCIPIOS = [
  {
    Icone: Eye,
    titulo: 'Transparência real',
    texto: 'O painel público calcula os números na hora, a partir dos registros do sistema.',
  },
  {
    Icone: Scale,
    titulo: 'Sem dupla contagem',
    texto: 'Descartes e recolhimentos são mostrados separados, para o mesmo material não contar duas vezes.',
  },
  {
    Icone: ShieldCheck,
    titulo: 'Contra fraude',
    texto: 'Foto obrigatória para catadores, teto de peso por item e saldo que nunca fica negativo.',
  },
  {
    Icone: Lock,
    titulo: 'Privacidade (LGPD)',
    texto: 'Senha criptografada, CPF mascarado e nenhum dado pessoal exposto para outras pessoas.',
  },
];

export default function PaginaInicial() {
  return (
    <>
      <section className="rk-lp-hero" aria-labelledby="titulo-home">
        <div className="rk-container rk-lp-hero__grade">
          <div className="rk-lp-hero__texto">
            <span className="rk-selo">Coleta seletiva em Belo Horizonte</span>
            <h1 id="titulo-home">
              Descarte certo.
              <br />
              <span>Ganhe pontos.</span>
            </h1>
            <p>
              O Reciclaki mostra onde levar cada material, recompensa quem recicla e deixa a cidade
              acompanhar tudo o que é coletado.
            </p>
            <div className="rk-lp-hero__acoes">
              <LinkBotao variante="laranja" tamanho="grande" href="/mapa">
                Encontrar um ponto de coleta
                <ArrowRight size={20} aria-hidden="true" />
              </LinkBotao>
              <LinkBotao variante="contorno" tamanho="grande" href="/cadastrar" className="rk-btn--sobre-escuro">
                Criar minha conta
              </LinkBotao>
            </div>
          </div>

          <div className="rk-celular">
            <Image
              src="/instalar/mapa.webp"
              alt="Tela do Reciclaki no celular, com a busca por material e o mapa dos pontos de coleta"
              width={780}
              height={1688}
              sizes="300px"
              priority
            />
          </div>
        </div>
      </section>

      <NumerosAoVivo />

      <section id="como-funciona" className="rk-secao" aria-labelledby="t-como">
        <div className="rk-container">
          <header className="rk-secao__cab">
            <span className="rk-secao__sobretitulo">Como funciona</span>
            <h2 id="t-como">Do descarte à recompensa em quatro passos</h2>
            <p>Simples para quem recicla, confiável para quem gerencia.</p>
          </header>
          <ol className="rk-passos">
            {PASSOS.map(({ Icone, titulo, texto }, i) => (
              <li key={titulo} className="rk-passo">
                <span className="rk-passo__num">{i + 1}</span>
                <Icone size={28} strokeWidth={1.9} aria-hidden="true" />
                <h3>{titulo}</h3>
                <p>{texto}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="para-quem" className="rk-secao rk-secao--suave" aria-labelledby="t-quem">
        <div className="rk-container">
          <header className="rk-secao__cab">
            <span className="rk-secao__sobretitulo">Para quem</span>
            <h2 id="t-quem">Um sistema, três perfis</h2>
            <p>Cada pessoa entra com o seu perfil e vê só o que precisa para fazer a sua parte.</p>
          </header>
          <div className="rk-perfis">
            {PERFIS.map(({ Icone, titulo, texto, itens, href, cta }) => (
              <article key={titulo} className="rk-perfil">
                <span className="rk-perfil__icone">
                  <Icone size={26} aria-hidden="true" />
                </span>
                <h3>{titulo}</h3>
                <p>{texto}</p>
                <ul>
                  {itens.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
                <Link href={href} className="rk-link-seta">
                  {cta} <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="rk-secao" aria-labelledby="t-pontos">
        <div className="rk-container rk-duas-colunas">
          <div>
            <span className="rk-secao__sobretitulo">Pontos e recompensas</span>
            <h2 id="t-pontos">Quanto mais difícil de descartar, mais pontos</h2>
            <p>
              Os pontos vêm do peso multiplicado pelo valor de cada material. Pilhas e baterias, por
              exemplo, rendem cinco vezes mais que papel, porque descartá-las errado faz mais mal.
            </p>
            <LinkBotao variante="primario" href="/materiais">
              Ver materiais e pontuação
            </LinkBotao>
          </div>
          <div className="rk-exemplo" role="group" aria-label="Exemplo de cálculo de pontos">
            <h3>Exemplo: a Rosana descarta</h3>
            <table>
              <thead>
                <tr>
                  <th>Material</th>
                  <th>Peso</th>
                  <th>Pontos/kg</th>
                  <th>Pontos</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Papel e papelão</td>
                  <td>4,5 kg</td>
                  <td>2</td>
                  <td>9</td>
                </tr>
                <tr>
                  <td>Pilhas e baterias</td>
                  <td>1 kg</td>
                  <td>10</td>
                  <td>10</td>
                </tr>
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={3}>Total no saldo</td>
                  <td>19</td>
                </tr>
              </tfoot>
            </table>
            <p>
              Ela troca 15 pontos por um vale-transporte e fica com 4. Sem saldo suficiente, o
              resgate é recusado.
            </p>
          </div>
        </div>
      </section>

      <section className="rk-secao rk-secao--suave" aria-labelledby="t-acao">
        <div className="rk-container">
          <header className="rk-secao__cab">
            <span className="rk-secao__sobretitulo">Cidadão em ação</span>
            <h2 id="t-acao">A cidade também se cuida com a sua voz</h2>
            <p>Além de reciclar, você ajuda a apontar problemas e a decidir onde novos pontos devem existir.</p>
          </header>

          <div className="rk-acao-grade">
            <article className="rk-acao">
              <span className="rk-perfil__icone">
                <Megaphone size={26} aria-hidden="true" />
              </span>
              <h3>Denuncie lixo acumulado</h3>
              <p>
                Marque o local, envie uma foto e receba um protocolo para acompanhar cada etapa até
                a limpeza, sem precisar ligar para ninguém.
              </p>
              <ol className="rk-linha">
                {ETAPAS_DENUNCIA.map((e) => (
                  <li key={e.titulo}>
                    <strong>{e.titulo}</strong>
                    <span>{e.texto}</span>
                  </li>
                ))}
              </ol>
            </article>

            <article className="rk-acao">
              <span className="rk-perfil__icone">
                <Lightbulb size={26} aria-hidden="true" />
              </span>
              <h3>Sugira um novo ponto</h3>
              <p>
                Viu um espaço bom para uma caçamba comunitária? Sugira com foto e descrição. Outras
                pessoas podem apoiar a ideia.
              </p>
              <div className="rk-apoios">
                <div className="rk-apoios__barra" aria-hidden="true">
                  <span style={{ width: '100%' }} />
                </div>
                <p>
                  Com <strong>15 apoios</strong> de pessoas diferentes, a sugestão ganha o selo de{' '}
                  <strong>demanda popular</strong>. A decisão final é sempre do gestor.
                </p>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="rk-secao" aria-labelledby="t-conf">
        <div className="rk-container">
          <header className="rk-secao__cab">
            <span className="rk-secao__sobretitulo">Confiança</span>
            <h2 id="t-conf">Feito para ser verificável</h2>
            <p>Regras claras que protegem os dados e a credibilidade dos números.</p>
          </header>
          <div className="rk-principios">
            {PRINCIPIOS.map(({ Icone, titulo, texto }) => (
              <div key={titulo} className="rk-principio">
                <Icone size={26} aria-hidden="true" />
                <h3>{titulo}</h3>
                <p>{texto}</p>
              </div>
            ))}
          </div>
          <p className="rk-centro">
            <Link href="/painel" className="rk-link-seta">
              Ver o painel de transparência <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </p>
        </div>
      </section>

      <section className="rk-container" aria-labelledby="t-cta">
        <div className="rk-cta">
          <h2 id="t-cta">Pronto para descartar do jeito certo?</h2>
          <p>Crie sua conta gratuita ou comece explorando o mapa de pontos de coleta.</p>
          <div className="rk-cta__acoes">
            <LinkBotao variante="laranja" tamanho="grande" href="/cadastrar">
              Criar conta gratuita
            </LinkBotao>
            <LinkBotao variante="contorno" tamanho="grande" href="/mapa" className="rk-btn--sobre-escuro">
              Explorar o mapa
            </LinkBotao>
          </div>
        </div>
      </section>
    </>
  );
}

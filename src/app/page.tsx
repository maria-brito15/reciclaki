// src/app/page.tsx — homepage institucional
import type { Metadata } from 'next';
import Link from 'next/link';
import { Lixeiras } from '@/components/institucional/Lixeiras';
import { NumerosAoVivo } from '@/components/institucional/NumerosAoVivo';
import { LinkBotao } from '@/components/ui/link-botao';

export const metadata: Metadata = {
  title: { absolute: 'Reciclaki: em qual lixeira vai isso?' },
  description:
    'Descubra a lixeira certa de cada material, encontre o ponto de coleta em Belo Horizonte e troque o que você separou por recompensas.',
};

const PASSOS = [
  { titulo: 'Ache o ponto', texto: 'O mapa mostra quem aceita o seu material.' },
  { titulo: 'Leve e registre', texto: 'O peso de cada material vira pontos.' },
  { titulo: 'Troque os pontos', texto: 'Muda de árvore, vale-transporte, cinema.' },
];

const PERFIS = [
  {
    titulo: 'Quem separa em casa',
    texto: 'Busca o material, leva ao ponto certo, junta pontos e troca por recompensas.',
    href: '/cadastrar',
    cta: 'Criar conta de cidadão',
  },
  {
    titulo: 'Quem vive da coleta',
    texto: 'Registra cada entrega com foto, em uma tela de letras e botões grandes, e vê quanto já entregou.',
    href: '/cadastrar',
    cta: 'Criar conta de catador',
  },
  {
    titulo: 'Quem cuida dos pontos',
    texto: 'Acompanha denúncias, ocupação e recolhimentos, e valida as recompensas na entrega.',
    href: '/entrar',
    cta: 'Entrar como gestor',
  },
];

export default function PaginaInicial() {
  return (
    <>
      <Lixeiras />

      <section id="como-funciona" className="rk-secao" aria-labelledby="t-como">
        <div className="rk-container">
          <h2 id="t-como">Separou? Vale ponto.</h2>
          <ol className="rk-blocos">
            {PASSOS.map(({ titulo, texto }) => (
              <li key={titulo}>
                <h3>{titulo}</h3>
                <p>{texto}</p>
              </li>
            ))}
          </ol>
          <div className="rk-secao__acoes">
            <LinkBotao tamanho="grande" href="/cadastrar">
              Criar minha conta
            </LinkBotao>
            <LinkBotao variante="contorno" tamanho="grande" href="/materiais">
              Quanto vale cada material
            </LinkBotao>
          </div>
        </div>
      </section>

      <NumerosAoVivo />

      <section id="para-quem" className="rk-secao" aria-labelledby="t-quem">
        <div className="rk-container">
          <h2 id="t-quem">Cada um faz a sua parte</h2>
          <div className="rk-perfis">
            {PERFIS.map(({ titulo, texto, href, cta }) => (
              <article key={titulo}>
                <h3>{titulo}</h3>
                <p>{texto}</p>
                <Link href={href} className="rk-link-forte">
                  {cta}
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="rk-faixa-rua" aria-labelledby="t-rua">
        <div className="rk-container">
          <div>
            <h2 id="t-rua">Viu lixo na rua?</h2>
            <p>Mande a foto e o local. Você acompanha pelo protocolo até a limpeza.</p>
          </div>
          <LinkBotao variante="tinta" tamanho="grande" href="/denuncias/nova">
            Fazer uma denúncia
          </LinkBotao>
        </div>
      </section>
    </>
  );
}

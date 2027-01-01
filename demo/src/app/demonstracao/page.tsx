import type { Metadata } from 'next';
import { Guia } from '@/demo/Guia';
import { Recomecar } from '@/demo/Recomecar';

export const metadata: Metadata = {
  title: 'Todas as funções',
  description: 'Todas as telas do Reciclaki, por perfil. Toque em uma para abrir e usar.',
};

const DIFERENCAS = [
  ['O que é igual', 'Telas, regras, permissões e validações são o código do sistema. Os testes dele também rodam sobre o banco usado aqui.'],
  ['Onde ficam os dados', 'Só neste navegador. Ninguém mais vê o que você criar, e as fotos não são enviadas.'],
  ['O que muda', 'O MongoDB dá lugar a um banco pequeno que roda na página, e as fotos de exemplo são desenhos. Instalar o aplicativo e usar sem internet, só no site com servidor.'],
];

export default function PaginaDemonstracao() {
  return (
    <div className="rk-container demo-guia">
      <header className="demo-guia__topo">
        <h1>Tudo o que o Reciclaki faz</h1>
        <p>
          Toque em uma tela para abrir e usar. Você entra no perfil certo sozinho e pode mexer à
          vontade: os dados são fictícios.
        </p>
      </header>
      <Guia />
      <section className="demo-grupo" aria-labelledby="t-como">
        <h2 id="t-como">Como esta versão funciona</h2>
        <dl className="demo-diferencas">
          {DIFERENCAS.map(([titulo, texto]) => (
            <div key={titulo}>
              <dt>{titulo}</dt>
              <dd>{texto}</dd>
            </div>
          ))}
        </dl>
        <div className="demo-fim">
          <Recomecar />
          <a href="https://plf-es-2026-2-ti2-7587100-reciclaki.vercel.app">Abrir o site com servidor</a>
          <a href="https://github.com/maria-brito15/reciclaki">Ver o código no GitHub</a>
        </div>
      </section>
    </div>
  );
}

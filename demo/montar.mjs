// Monta a demonstração (site estático) em .demo/ e a exporta para .demo/out.
// O código do app é copiado como está; só o que exige servidor (banco, cookies, middleware, fotos)
// é trocado por equivalentes do navegador, que ficam em demo/src/demo.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const alvo = join(raiz, '.demo');
const base = process.env.DEMO_BASE ?? '/reciclaki';
const env = { ...process.env, NEXT_PUBLIC_DEMO_BASE: base, NEXT_TELEMETRY_DISABLED: '1' };
const no = (...partes) => join(alvo, ...partes);
const ler = (arquivo) => readFileSync(no(arquivo), 'utf8');
const executar = (cwd, ...args) => execFileSync('pnpm', ['exec', ...args], { cwd, stdio: 'inherit', env });

/** Troca um trecho e falha se ele não existir: se o app mudar, a montagem avisa em vez de sair errada. */
function trocar(arquivo, ...trocas) {
  let texto = ler(arquivo);

  for (const [de, para] of trocas) {
    const novo = typeof de === 'string' ? texto.replaceAll(de, () => para) : texto.replace(de, para);

    if (novo === texto) throw new Error(`[demo] trecho não encontrado em ${arquivo}: ${de}`);
    texto = novo;
  }
  writeFileSync(no(arquivo), texto);
}

const arquivos = (pasta) =>
  readdirSync(pasta, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? arquivos(join(pasta, e.name)) : [join(pasta, e.name)],
  );

rmSync(alvo, { recursive: true, force: true });
mkdirSync(alvo);
for (const item of ['src', 'public', 'package.json', 'tsconfig.json']) {
  cpSync(join(raiz, item), no(item), { recursive: true });
}

for (const arquivo of arquivos(no('src')).filter((a) => /\.test\.tsx?$/.test(a))) rmSync(arquivo);

for (const sobra of ['src/test', 'src/app/manifest.ts', 'public/sw.js', 'public/offline.html', 'public/ajuda']) {
  rmSync(no(sobra), { recursive: true });
}
cpSync(join(raiz, 'demo/src'), no('src'), { recursive: true });
cpSync(join(raiz, 'demo/public'), no('public'), { recursive: true });
cpSync(join(raiz, 'demo/next.config.ts'), no('next.config.ts'));
writeFileSync(no('src/styles/app.css'), ler('src/styles/app.css') + ler('src/styles.css'));
rmSync(no('src/styles.css'));

executar(raiz, 'tsx', 'demo/gerar-dados.ts', no('src/demo/dados.json'), no('src/demo/exemplos.json'));

// As rotas de API deixam de ser rotas do Next e viram módulos chamados pelo servidor do navegador.
renameSync(no('src/app/api'), no('src/rotas'));

const rotas = arquivos(no('src/rotas')).map((a) =>
  relative(no('src/rotas'), dirname(a)).split(sep).join('/'),
);

writeFileSync(
  no('src/demo/rotas.ts'),
  `export const ROTAS: Record<string, () => Promise<Record<string, unknown>>> = {\n${rotas
    .map((r) => `  '/api/${r}': () => import('@/rotas/${r}/route'),`)
    .join('\n')}\n};\n`,
);
renameSync(no('src/middleware.ts'), no('src/demo/porteiro-regras.ts'));

// Registros criados no navegador não existem na exportação: o id vai na consulta (/denuncias/ver?protocolo=).
const COM_ID = [
  ['denuncias', 'protocolo'],
  ['sugestoes', 'id'],
  ['gestor/denuncias', 'id'],
  ['resgates', 'codigo'],
  ['pontos', 'id'],
  ['gestor/pontos', 'id'],
];

for (const [pasta, param] of COM_ID) renameSync(no('src/app', pasta, `[${param}]`), no('src/app', pasta, 'ver'));

for (const [pasta, param] of COM_ID.slice(0, 4)) {
  const pagina = `src/app/${pasta}/ver/page.tsx`;
  const nome = /export default function (\w+)/.exec(ler(pagina))[1];

  trocar(
    pagina,
    ["'use client';\n", "'use client';\nimport { Suspense as Espera } from 'react';\nimport { useSearchParams as useConsulta } from 'next/navigation';\n"],
    [new RegExp(`export default function ${nome}\\([^)]*\\)`), `function ${nome}()`],
    [new RegExp(`const \\{ ${param} \\} = use[^;]+;`), `const ${param} = useConsulta().get('${param}') ?? '';`],
  );
  writeFileSync(
    no(pagina),
    `${ler(pagina)}\nexport default function PaginaComId() {\n  return (\n    <Espera>\n      <${nome} />\n    </Espera>\n  );\n}\n`,
  );
}

for (const [pasta, nome] of [['pontos', 'DetalhePonto'], ['gestor/pontos', 'EditarPonto']]) {
  trocar(
    `src/app/${pasta}/ver/page.tsx`,
    [/async function (\w+)\([^)]*\)/, 'function $1()'],
    [/ {2}const \{ id \} = await params;\n\n/, ''],
    [`<${nome} id={id} />`, `<Espera><${nome}PorId /></Espera>`],
    [new RegExp(`import \\{ ${nome} \\}[^\\n]+`), `import { Suspense as Espera } from 'react';\nimport { ${nome}PorId } from '@/demo/PorId';`],
  );
}

// Páginas que liam a consulta (?ponto=) ou o banco no servidor passam a ler no navegador.
for (const pasta of ['descartes/novo', 'gestor/pontos/novo', 'gestor/recolhimentos/novo']) {
  const pagina = `src/app/${pasta}/page.tsx`;
  const nome = /export default async function (\w+)/.exec(ler(pagina))[1];
  const metadados = /export const metadata: Metadata = .+;\n/.exec(ler(pagina))[0];

  writeFileSync(
    no('src/app', pasta, 'layout.tsx'),
    `import type { Metadata } from 'next';\nimport type { ReactNode } from 'react';\n\n${metadados}\nexport default ({ children }: { children: ReactNode }) => children;\n`,
  );
  trocar(
    pagina,
    [metadados, ''],
    ["import type { Metadata } from 'next';\n", "'use client';\nimport { Suspense as Espera } from 'react';\nimport { useSearchParams as useConsulta } from 'next/navigation';\n"],
    [/export default async function \w+\([\s\S]*?\n\}\) \{/, `function ${nome}() {\n  const url = Object.fromEntries(useConsulta()) as Record<string, string | undefined>;`],
  );
  if (pasta === 'gestor/recolhimentos/novo') {
    trocar(
      pagina,
      ["export const dynamic = 'force-dynamic';\n", ''],
      ["import { opcoesRecolhimento } from '@/services/recolhimentos';", "import { opcoesRecolhimento } from '@/services/recolhimentos';\nimport { useQuery } from '@tanstack/react-query';\nimport { EstadoCarregando } from '@/components/comum/EstadoCarregando';"],
      ['const [{ ponto }, opcoes] = await Promise.all([searchParams, opcoesRecolhimento()]);', "const { ponto } = url;\n  const { data: opcoes } = useQuery({ queryKey: ['opcoes-recolhimento'], queryFn: opcoesRecolhimento, staleTime: 0, gcTime: 0 });\n\n  if (!opcoes) return <EstadoCarregando />;\n"],
    );
  } else trocar(pagina, ['await searchParams', 'url']);
  writeFileSync(
    no(pagina),
    `${ler(pagina)}\nexport default function PaginaComConsulta() {\n  return (\n    <Espera>\n      <${nome} />\n    </Espera>\n  );\n}\n`,
  );
}

const MODULOS = [
  ["'next/server'", "'@/demo/next-server'"],
  ["'next/navigation'", "'@/demo/navegacao'"],
  ["'node:fs/promises'", "'@/demo/arquivos'"],
  ["'node:path'", "'@/demo/arquivos'"],
  ["'@vercel/blob'", "'@/demo/blob'"],
];
const links = new RegExp(`\`/(${COM_ID.map(([p]) => p).join('|')})/\\$\\{`, 'g');
let linksTrocados = 0;

for (const arquivo of arquivos(no('src')).filter((a) => /\.tsx?$/.test(a))) {
  const doApp = !relative(no('src'), arquivo).startsWith('demo') || arquivo.endsWith('porteiro-regras.ts');

  if (!doApp) continue;

  const original = readFileSync(arquivo, 'utf8');
  let texto = MODULOS.reduce((t, [de, para]) => t.replaceAll(de, para), original)
    .replace(/(['"`])\/(logo-reciclaki|instalar\/|marcadores\/|icones\/)/g, `$1${base}/$2`)
    .replace(links, (_, pasta) => {
      linksTrocados++;

      return `\`/${pasta}/ver?${COM_ID.find(([p]) => p === pasta)[1]}=\${`;
    });

  if (texto !== original) writeFileSync(arquivo, texto);
}
if (linksTrocados < 10) throw new Error(`[demo] só ${linksTrocados} links de detalhe encontrados`);
trocar('src/components/gestor/TabelaDenuncias.tsx', ['${id}${retorno}', "${id}${retorno.replace('?', '&')}"]);

// Banco, configuração e sessão.
trocar(
  'src/lib/restheart.ts',
  ['await fetch(url', 'await fetchDoBanco(url'],
  ["import { config } from './config';", "import { fetchDoBanco } from '@/demo/banco-local';\nimport { config } from './config';"],
);
trocar(
  'src/lib/config.ts',
  ['function ler(', "const AMBIENTE: Record<string, string> = {\n  RESTHEART_URL: 'http://banco',\n  RESTHEART_USERNAME: 'demo',\n  RESTHEART_PASSWORD: 'demo',\n  // Não protege nada: a sessão da demonstração só existe no navegador de quem a abriu.\n  JWT_SECRET: 'demonstracao-sem-servidor-e-sem-segredo',\n};\n\nfunction ler("],
  ['process.env[nome]', 'AMBIENTE[nome]'],
  ["return process.env.NODE_ENV === 'production';", 'return false;'],
);
trocar(
  'src/lib/fetcher.ts',
  ["if (pathname === '/entrar') return;", `if (pathname.startsWith('${base}/entrar')) return;`],
  ['${pathname}${search}', `\${pathname.slice(${base.length})}\${search}`],
  ['assign(`/entrar', `assign(\`${base}/entrar`],
);

// Telas que se identificam como demonstração.
trocar(
  'src/app/layout.tsx',
  ["default: 'Reciclaki', template: '%s | Reciclaki'", "default: 'Reciclaki (demonstração)', template: '%s | Reciclaki (demonstração)'"],
);
trocar(
  'src/components/layout/AppShell.tsx',
  ["['/', '/sobre']", "['/', '/sobre', '/demonstracao']"],
  // Depois do link "Ir para o conteúdo", que precisa ser o primeiro da página.
  [/(Ir para o conteúdo\s*<\/a>\n)/g, '$1<Faixa />\n'],
  ['{children}\n', '<Porteiro>{children}</Porteiro>\n'],
  ["import { AppHeader } from './AppHeader';", "import { Faixa } from '@/demo/Faixa';\nimport { Porteiro } from '@/demo/Porteiro';\nimport { AppHeader } from './AppHeader';"],
);
trocar(
  'src/app/page.tsx',
  ['href="/mapa">\n                Encontrar um ponto de coleta', 'href="/demonstracao">\n                Ver todas as funções'],
  ['href="/cadastrar" className="rk-btn--sobre-escuro">\n                Criar minha conta', 'href="/mapa" className="rk-btn--sobre-escuro">\n                Abrir o mapa'],
  ['Coleta seletiva em Belo Horizonte</span>', 'Demonstração com dados fictícios</span>'],
  ['Crie sua conta gratuita ou comece explorando o mapa de pontos de coleta.', 'Esta é uma demonstração: entre em qualquer perfil e use à vontade.'],
  ['href="/cadastrar">\n              Criar conta gratuita', 'href="/demonstracao">\n              Ver todas as funções'],
);
trocar('src/components/institucional/NumerosAoVivo.tsx', ['Dados reais e anônimos do painel.', 'Dados de exemplo desta demonstração.']);
trocar(
  'src/app/entrar/page.tsx',
  ['<h1>Entrar</h1>', '<h1>Entrar</h1>\n      <EntrarRapido />'],
  ["import { FormularioEntrar }", "import { EntrarRapido } from '@/demo/EntrarRapido';\nimport { FormularioEntrar }"],
);
trocar('src/app/cadastrar/page.tsx', ['<FormularioCadastro', '<p>\n        Esta é uma demonstração: invente os dados. CPF para testar: <strong>390.533.447-05</strong>.\n      </p>\n      <FormularioCadastro']);

// Quem testa não precisa procurar uma foto no aparelho.
trocar(
  'src/components/comum/CampoFoto.tsx',
  [
    '{valor && !ocupado ? (',
    `{!valor && !ocupado ? (
          <Button
            variante="acento"
            onClick={() =>
              void fetch('${base}/fotos/entulho.webp')
                .then((r) => r.blob())
                .then((b) => aoEscolher(new File([b], 'exemplo.webp', { type: 'image/webp' })))
            }
          >
            Usar foto de exemplo
          </Button>
        ) : null}

        {valor && !ocupado ? (`,
  ],
);

executar(alvo, 'next', 'build');
writeFileSync(no('out/.nojekyll'), '');
console.log('[demo] pronto em .demo/out');

// Monta a demonstração (site estático) em .demo/ e a exporta para .demo/out.
// O código do app é copiado como está; só o que exige servidor (banco, cookies, middleware, fotos)
// é trocado por equivalentes do navegador, que ficam em demo/src/demo.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lerDicionario, traduzir } from './idiomas/traduzir.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const alvo = join(raiz, '.demo');
const base = process.env.DEMO_BASE ?? '/reciclaki';
const env = {
  ...process.env,
  NEXT_PUBLIC_DEMO_RAIZ: base,
  NEXT_PUBLIC_DEMO_BASE: base,
  NEXT_PUBLIC_DEMO_IDIOMA: 'pt',
  NEXT_TELEMETRY_DISABLED: '1',
};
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
    .replace(/(['"`])\/(marca|instalar\/|marcadores\/|icones\/)/g, `$1${base}/$2`)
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
  ['href="/cadastrar">\n              Criar minha conta', 'href="/demonstracao">\n              Ver todas as funções'],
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
renameSync(no('out'), no('out-pt'));

// Versão em inglês, em /en: os mesmos arquivos com os textos trocados e dados só dela.
const emIngles = `${base}/en`;
const fonte = arquivos(no('src')).filter((a) => /\.tsx?$/.test(a));

traduzir(
  // Ficam de fora os arquivos cujos textos nunca chegam à tela: modelos, banco, configuração e cookies.
  fonte.filter((a) => !/[\\/](models[\\/].*|lib[\\/](restheart|config|auth)\.ts|demo[\\/](banco|blob|next-server|rotas)\.ts)$/.test(a)),
  lerDicionario(join(raiz, 'demo/idiomas/en.txt')),
  [
    /^$/,
    /^(rk-|var\(--|Set-Cookie|Content-Type|ErroApp|ApiErro|&copy;|\{0\}-peso-erro)/,
    /ilegível após|, mas a atualização não/, // falhas internas, só para o registro
  ],
);

// Palavras soltas, sem acento nem maiúscula, que o tradutor não distingue de valores internos.
const CONTAGENS = {
  "'ponto' : 'pontos'": "'point' : 'points'",
  "'entrega' : 'entregas'": "'delivery' : 'deliveries'",
  "'recolhimento' : 'recolhimentos'": "'pickup' : 'pickups'",
  "'descarte' : 'descartes'": "'drop-off' : 'drop-offs'",
  "['descarte', 'descartes']": "['drop-off', 'drop-offs']",
  "['item', 'itens']": "['item', 'items']",
};

for (const arquivo of fonte) {
  const original = readFileSync(arquivo, 'utf8');
  const texto = Object.entries({ ...CONTAGENS, "'pt-BR'": "'en-GB'", '"pt-BR"': '"en-GB"' })
    .reduce((t, [de, para]) => t.replaceAll(de, para), original)
    .replace(new RegExp(`(['"\`])${base}/(?!fotos/)`, 'g'), `$1${emIngles}/`);
  const esquecida = /=== 1 \? '([a-zà-ú]+)' : '\1s'/.exec(texto.replace(/'(point|pickup|drop-off|report|suggestion)' : '\1s'/g, ''));

  if (esquecida) throw new Error(`[demo] contagem sem tradução em ${arquivo}: ${esquecida[0]}`);
  if (texto !== original) writeFileSync(arquivo, texto);
}
trocar('src/lib/fetcher.ts', [`slice(${base.length})`, `slice(${emIngles.length})`]);
trocar('src/demo/Faixa.tsx', ["lang={EM_INGLES ? 'en-GB'", "lang={EM_INGLES ? 'pt-BR'"]);
trocar('src/lib/navegacao.ts', ["case 'Reciclar'", 'case "Recycle"'], ["case 'Impacto'", 'case "Impact"'], ["case 'Perfil'", 'case "Profile"']);
for (const nome of ['CardPonto', 'MarcadorPonto']) {
  trocar(`src/components/mapa/${nome}.tsx`, ['>a {formatarDistancia(ponto.distanciaMetros)}<', '>{formatarDistancia(ponto.distanciaMetros)} away<']);
}
trocar('src/components/institucional/Lixeiras.tsx', ['{atual.feminina}.', '{atual.feminina} bin.'], ["feminina: 'azul'", "feminina: 'blue'"], ["feminina: 'vermelha'", "feminina: 'red'"], ["feminina: 'amarela'", "feminina: 'yellow'"], ["feminina: 'verde'", "feminina: 'green'"]);
trocar(
  'src/components/comum/Lixeira.tsx',
  ...Object.entries({ azul: 'blue', vermelha: 'red', verde: 'green', amarela: 'yellow', marrom: 'brown', laranja: 'orange', preta: 'black', branca: 'white', roxa: 'purple', cinza: 'gray' })
    .map(([de, para]) => [`nome: '${de}'`, `nome: '${para}'`]),
);
trocar('src/components/pontos/SelecaoMateriais.tsx', ["'sim'", "'yes'"]);
trocar('src/components/institucional/NumerosAoVivo.tsx', ["'carregando'", "'loading'"]);
trocar('src/components/catador/peso.ts', ["replace('.', ',')", "replace(',', '.')"]);
trocar('src/lib/busca.ts', ["  'por',\n", "  'por',\n  'the',\n  'of',\n  'and',\n  'an',\n  'to',\n  'my',\n"]);

const textosDosDados = lerDicionario(join(raiz, 'demo/idiomas/dados-en.txt'));
const dados = JSON.parse(ler('src/demo/dados.json'));

/** Os relatos gerados trazem o bairro no fim: "Caçamba transbordando há dias. (Centro)". */
function emInglesODado(texto) {
  const [, frase, bairro] = /^(.*?\.)( \([^)]+\))?$/.exec(texto) ?? [null, texto, ''];

  if (!textosDosDados.has(frase)) throw new Error(`[demo] dado de exemplo sem tradução: ${texto}`);

  return (textosDosDados.get(frase) ?? frase) + (bairro ?? '');
}

for (const m of dados.colecoes.tiposMateriais) {
  m.nome = emInglesODado(m.nome);
  m.instrucoesSeparacao = emInglesODado(m.instrucoesSeparacao);
  m.palavrasChave = m.palavrasChave.flatMap((p) => emInglesODado(p).split(' | '));
}

for (const nome of ['recompensas', 'denuncias', 'sugestoesPontos']) {
  for (const d of dados.colecoes[nome]) d.descricao = emInglesODado(d.descricao);
}

for (const p of dados.colecoes.pontosColeta) p.nome = textosDosDados.get(p.nome) ?? p.nome;
writeFileSync(no('src/demo/dados.json'), JSON.stringify(dados));

Object.assign(env, { NEXT_PUBLIC_DEMO_BASE: emIngles, NEXT_PUBLIC_DEMO_IDIOMA: 'en' });
executar(alvo, 'next', 'build');
// As fotos e as miniaturas são lidas da raiz, sem cópia.
for (const pasta of ['telas', 'fotos']) rmSync(no('out', pasta), { recursive: true });
renameSync(no('out'), no('out-pt/en'));
renameSync(no('out-pt'), no('out'));
writeFileSync(no('out/.nojekyll'), '');
console.log('[demo] pronto em .demo/out');

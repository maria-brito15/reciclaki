// Fotografa cada função do guia para as miniaturas de demo/public/telas.
// Uso: sirva .demo/out em DEMO_URL (padrão http://127.0.0.1:3300/reciclaki) e rode este arquivo.
import { mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { chromium } from '@playwright/test';

// Com DEMO_URL terminando em /en, as miniaturas vão para demo/public/telas/en.
const url = process.env.DEMO_URL ?? 'http://127.0.0.1:3300/reciclaki';
const pasta = new URL(url.endsWith('/en') ? 'public/telas/en/' : 'public/telas/', import.meta.url).pathname;
const navegador = await chromium.launch({ executablePath: process.env.CHROMIUM });
const pagina = await navegador.newPage({ viewport: { width: 400, height: 900 }, deviceScaleFactor: 1 });
let erros = 0;

mkdirSync(pasta, { recursive: true });
pagina.on('pageerror', (e) => (erros++, console.log('  ERRO', e.message)));
pagina.on('console', (m) => {
  if (m.type() === 'error' && !m.text().includes('404')) (erros++, console.log('  CONSOLE', m.text().slice(0, 300)));
});
await pagina.goto(`${url}/demonstracao/`);

const ids = await pagina.locator('[data-funcao]').evaluateAll((b) => b.map((x) => x.dataset.funcao));

for (const id of ids) {
  await pagina.goto(`${url}/demonstracao/`);
  await pagina.waitForLoadState('networkidle');
  await pagina.locator(`[data-funcao="${id}"]`).click();
  await pagina.waitForURL((u) => !u.pathname.includes('/demonstracao'));
  await pagina.waitForLoadState('networkidle');
  await pagina.waitForTimeout(700);
  console.log(id, pagina.url().replace(url, ''), '|', await pagina.locator('h1').first().innerText().catch(() => '(sem título)'));
  await pagina.addStyleTag({
    content: '.demo-faixa, .rk-bottomnav, .rk-topbar { display: none !important; }',
  });

  // No mapa, o que interessa está mais abaixo.
  const topo = await pagina.evaluate((mapa) => {
    const alvo = mapa && document.querySelector('.leaflet-container');

    return alvo ? alvo.getBoundingClientRect().top + scrollY - 110 : 0;
  }, id === 'mapa');

  const png = await pagina.screenshot({
    fullPage: true,
    clip: { x: 0, y: topo, width: 400, height: 500 },
  });

  execFileSync('magick', ['png:-', '-quality', '78', '-strip', `${pasta}${id}.webp`], { input: png });
}
await navegador.close();
console.log(`${ids.length} telas, ${erros} erros`);
process.exitCode = erros ? 1 : 0;

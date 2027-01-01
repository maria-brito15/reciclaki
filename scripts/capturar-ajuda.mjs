// scripts/capturar-ajuda.mjs
// Gera as capturas de tela da Central de Ajuda (public/ajuda/*.png) a partir do app REAL
// rodando em http://localhost:3000, com o banco LOCAL populado (`pnpm seed:reset`).
// As telas são marcadas com contornos e números que correspondem às etapas dos tutoriais.
//
// Uso: (com RESTHEART_URL=http://localhost:8080 e o app em `pnpm build && pnpm start`)
//      node scripts/capturar-ajuda.mjs
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import dotenv from 'dotenv';

dotenv.config({ path: ['.env.local', '.env'] });

const BASE = process.env.AJUDA_BASE_URL ?? 'http://localhost:3000';
const SAIDA = process.env.AJUDA_SAIDA ?? 'public/ajuda';
const CIDADAO = 'rosana.lima@exemplo.com';
const CATADOR = 'fatima.souza@exemplo.com';
const GESTOR = 'ana.lopes@slu.exemplo.gov.br';
const PNG_1PX = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);
const BARRA = 'nav[aria-label$="(barra inferior)"]';

mkdirSync(SAIDA, { recursive: true });

const navegador = await chromium.launch();
const falhas = [];

async function abrirSessao(email) {
  const contexto = await navegador.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    geolocation: { latitude: -19.9208, longitude: -43.9378 },
    permissions: ['geolocation'],
  });
  const page = await contexto.newPage();

  page.setDefaultTimeout(30_000);

  if (email) {
    await page.goto(`${BASE}/entrar`);
    await page.getByLabel('E-mail').fill(email);
    await page.getByLabel('Senha', { exact: true }).fill(process.env.SEED_SENHA ?? '');
    await page.getByRole('button', { name: 'Entrar' }).click();
    await page.waitForURL((u) => !u.pathname.startsWith('/entrar'));
  }

  return page;
}

/** Esconde a barra fixa inferior (atrapalha capturas de página inteira). */
async function limpar(page, mostrarBarra = false) {
  await page.addStyleTag({
    content: `${mostrarBarra ? '' : `${BARRA}{display:none!important}`} .rk-topbar{position:static!important}`,
  });
}

/**
 * Desenha contornos numerados sobre os alvos e fotografa a região que os contém.
 * alvos: [[locator, número], ...]. Alvos sem correspondência são ignorados e registrados.
 */
async function foto(page, nome, alvos, { viewport = false, margem = 20 } = {}) {
  await page.evaluate(() => document.querySelectorAll('[data-ajuda]').forEach((e) => e.remove()));

  const caixas = [];

  for (const [locator, n] of alvos) {
    const alvo = locator.first();

    if (!(await alvo.count())) {
      falhas.push(`${nome}: alvo ${n} não encontrado`);
      continue;
    }
    await alvo.scrollIntoViewIfNeeded();

    const c = await alvo.evaluate((el) => {
      const r = el.getBoundingClientRect();

      return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height };
    });

    caixas.push({ ...c, n });
  }

  await page.evaluate((lista) => {
    for (const c of lista) {
      const caixa = document.createElement('div');

      caixa.dataset.ajuda = '1';
      caixa.style.cssText = `position:absolute;left:${c.x - 4}px;top:${c.y - 4}px;width:${c.w + 8}px;height:${c.h + 8}px;border:3px solid #ff7a00;border-radius:12px;box-shadow:0 0 0 3px rgba(255,255,255,.9);pointer-events:none;z-index:99998`;

      const bola = document.createElement('div');

      bola.dataset.ajuda = '1';
      bola.textContent = String(c.n);
      bola.style.cssText = `position:absolute;left:${Math.max(4, c.x - 14)}px;top:${c.y - 18}px;width:28px;height:28px;border-radius:50%;background:#ff7a00;color:#fff;font:700 16px/28px system-ui,sans-serif;text-align:center;border:2px solid #fff;z-index:99999;pointer-events:none`;
      document.body.append(caixa, bola);
    }
  }, caixas);

  if (viewport || caixas.length === 0) {
    await page.screenshot({ path: `${SAIDA}/${nome}.png` });

    return;
  }

  const topo = Math.max(0, Math.min(...caixas.map((c) => c.y)) - margem - 24);
  const base = Math.max(...caixas.map((c) => c.y + c.h)) + margem + 40;

  await page.screenshot({
    path: `${SAIDA}/${nome}.png`,
    fullPage: true,
    clip: { x: 0, y: topo, width: 390, height: Math.min(base - topo, 1100) },
  });
}

async function cena(nome, fn) {
  try {
    await fn();
    console.log('ok   ', nome);
  } catch (e) {
    falhas.push(`${nome}: ${String(e.message).split('\n')[0]}`);
    console.log('FALHA', nome);
  }
}

async function ir(page, caminho, esperar, mostrarBarra = false) {
  await page.goto(`${BASE}${caminho}`);
  if (esperar) await esperar.first().waitFor();
  await page.waitForLoadState('networkidle').catch(() => {});
  await limpar(page, mostrarBarra);
}

const BUSCA = 'Ex.: papelão, pilhas, garrafa PET';

/* ---------------------------- Visitante ---------------------------- */
{
  const page = await abrirSessao(null);

  await cena('menu-visitante', async () => {
    await ir(page, '/mapa', page.getByText('O que você quer descartar?'), true);
    await page.evaluate(() => scrollTo(0, 0));
    await foto(page, 'menu-visitante', [
      [page.getByRole('navigation', { name: /barra inferior/ }), 1],
      [page.getByRole('link', { name: 'Entrar' }).first(), 2],
      [page.getByRole('link', { name: 'Cadastrar' }).first(), 3],
    ], { viewport: true });
  });

  await cena('mapa-busca', async () => {
    await ir(page, '/mapa', page.getByText('O que você quer descartar?'));
    await foto(page, 'mapa-busca', [
      [page.getByPlaceholder(BUSCA), 1],
      [page.getByLabel('Catálogo de materiais'), 2],
      [page.getByRole('button', { name: /Usar minha localização/ }), 3],
    ]);
  });

  await cena('mapa-resultado', async () => {
    await page.getByRole('button', { name: 'Plástico', exact: true }).click();
    await page.getByText(/Mostrando \d+ pontos? que aceitam?/).waitFor();
    await page.getByText(/Mostrando [1-9]/).waitFor({ timeout: 10_000 }).catch(() => {});
    await foto(page, 'mapa-resultado', [
      [page.getByRole('button', { name: 'Plástico', exact: true }), 1],
      [page.getByText(/Mostrando \d+ pontos? que aceitam?/), 2],
      [page.getByRole('button', { name: 'Lista', exact: true }), 3],
    ]);
  });

  await cena('ponto-detalhe', async () => {
    const pontos = await (await page.request.get(`${BASE}/api/pontos?situacao=ATIVO`)).json();

    await ir(page, `/pontos/${pontos[0].id}`, page.getByRole('heading', { level: 1 }));
    await page.waitForTimeout(800);
    await foto(page, 'ponto-detalhe', [
      [page.getByText('Horário de funcionamento'), 1],
      [page.getByText('Materiais aceitos'), 2],
    ]);
  });

  await cena('materiais', async () => {
    await ir(page, '/materiais', page.getByText('Ou escolha no catálogo:'));
    await foto(page, 'materiais', [
      [page.getByPlaceholder(BUSCA), 1],
      [page.getByRole('button', { name: 'Pilhas e baterias' }), 2],
    ]);
  });

  await cena('materiais-resultado', async () => {
    await page.getByRole('button', { name: 'Pilhas e baterias' }).click();
    await page.getByRole('heading', { name: 'Como separar' }).waitFor();
    await foto(page, 'materiais-resultado', [
      [page.getByRole('heading', { name: 'Como separar' }), 1],
      [page.getByRole('heading', { name: 'Onde levar' }), 2],
    ]);
  });

  await cena('recompensas-visitante', async () => {
    await ir(page, '/recompensas', page.getByText('Custa 15 pontos'));
    await foto(page, 'recompensas-visitante', [
      [page.getByText('Custa 15 pontos'), 1],
      [page.getByRole('link', { name: 'Entrar para resgatar' }), 2],
    ]);
  });

  await cena('painel', async () => {
    await ir(page, '/painel', page.getByText('Total de descartes'));
    await page.waitForTimeout(800);
    await foto(page, 'painel', [
      [page.getByText('Total de descartes'), 1],
      [page.getByText('Descartes realizados por cidadãos'), 2],
    ]);
  });

  await cena('cadastro-tipo', async () => {
    await ir(page, '/cadastrar', page.getByText('Tipo de conta'));
    await page.getByLabel('Nome completo').fill('Maria de Exemplo');
    await page.getByLabel('CPF').fill('123.456.789-09');
    await page.getByLabel('Data de nascimento').fill('1995-04-20');
    await foto(page, 'cadastro-tipo', [
      [page.getByText('Tipo de conta'), 1],
      [page.getByLabel('Nome completo'), 2],
      [page.getByLabel('CPF'), 3],
      [page.getByLabel('Data de nascimento'), 4],
    ]);
  });

  await cena('cadastro-fim', async () => {
    await page.getByLabel('Telefone').fill('(31) 91234-5678');
    await page.getByLabel('E-mail').fill('maria@exemplo.com');
    await foto(page, 'cadastro-fim', [
      [page.getByLabel('Telefone'), 1],
      [page.getByLabel('E-mail'), 2],
      [page.getByLabel('Senha', { exact: true }), 3],
      [page.getByLabel('Confirmar senha'), 4],
    ]);
  });

  await cena('cadastro-botao', async () => {
    await foto(page, 'cadastro-botao', [
      [page.locator('form').getByRole('button').last(), 1],
    ]);
  });

  await cena('entrar', async () => {
    await ir(page, '/entrar', page.getByLabel('E-mail'));
    await page.getByLabel('E-mail').fill('maria@exemplo.com');
    await foto(page, 'entrar', [
      [page.getByLabel('E-mail'), 1],
      [page.getByLabel('Senha', { exact: true }), 2],
      [page.getByRole('button', { name: 'Entrar' }).last(), 3],
    ]);
  });

  await page.context().close();
}

/* ----------------------------- Cidadão ----------------------------- */
{
  const page = await abrirSessao(CIDADAO);

  await cena('menu-participante', async () => {
    await ir(page, '/mapa', page.getByText('O que você quer descartar?'), true);
    await page.evaluate(() => scrollTo(0, 0));
    await foto(page, 'menu-participante', [
      [page.getByRole('navigation', { name: /barra inferior/ }), 1],
      [page.getByRole('link', { name: /pontos/ }).first(), 2],
    ], { viewport: true });
  });

  await cena('descarte-ponto', async () => {
    await ir(page, '/descartes/novo', page.getByText('Etapa 1: Ponto'));
    await foto(page, 'descarte-ponto', [
      [page.getByText('Etapa 1: Ponto'), 1],
      [page.getByLabel('Ponto de coleta'), 2],
      [page.getByRole('button', { name: 'Continuar' }), 3],
    ]);
  });

  await cena('descarte-materiais', async () => {
    await page.getByLabel('Ponto de coleta').selectOption({ index: 1 });
    await page.getByRole('button', { name: 'Continuar' }).click();
    await page.getByText('Etapa 2: Materiais e pesos').waitFor();

    const material = page.getByLabel('Material').first();

    await material.selectOption({ index: 1 });
    await page.getByLabel(/^Peso/).first().fill('2,5');
    await page.waitForTimeout(600);
    await foto(page, 'descarte-materiais', [
      [material, 1],
      [page.getByLabel(/^Peso/).first(), 2],
      [page.getByRole('button', { name: 'Continuar' }), 3],
    ]);
  });

  await cena('descarte-revisao', async () => {
    await page.getByRole('button', { name: 'Continuar' }).click();
    if (await page.getByText('Etapa 3: Comprovante').count()) {
      await foto(page, 'descarte-comprovante', [
        [page.getByText('Tirar foto'), 1],
        [page.getByText('Escolher da galeria'), 2],
        [page.getByRole('button', { name: 'Continuar' }), 3],
      ]);
      await page.getByRole('button', { name: 'Continuar' }).click();
    }
    await page.getByLabel('Revisão do descarte').waitFor();
    await foto(page, 'descarte-revisao', [
      [page.getByLabel('Revisão do descarte'), 1],
      [page.getByRole('button', { name: 'Registrar descarte' }), 2],
    ]);
  });

  await cena('descarte-sucesso', async () => {
    await page.getByRole('button', { name: 'Registrar descarte' }).click();
    await page.getByRole('heading', { name: 'Descarte registrado!' }).waitFor();
    await foto(page, 'descarte-sucesso', [
      [page.getByRole('heading', { name: 'Descarte registrado!' }), 1],
      [page.getByRole('button', { name: 'Registrar outro descarte' }), 2],
    ]);
  });

  await cena('descartes-lista', async () => {
    await ir(page, '/descartes', page.getByRole('heading', { name: 'Meus descartes' }));
    await page.waitForTimeout(1000);
    await foto(page, 'descartes-lista', [
      [page.getByRole('link', { name: 'Novo descarte' }).first(), 1],
      [page.getByRole('heading', { name: /Ecoponto/ }).first(), 2],
    ]);
  });

  await cena('denuncia-nova', async () => {
    await ir(page, '/denuncias/nova', page.getByText('Localização da ocorrência *'));
    await foto(page, 'denuncia-nova-local', [
      [page.getByText('Localização da ocorrência *'), 1],
      [page.getByRole('button', { name: /Usar minha localização/ }), 2],
    ]);
  });

  await cena('foto-opcoes', async () => {
    await foto(page, 'foto-opcoes', [
      [page.getByText('Tirar foto'), 1],
      [page.getByText('Escolher da galeria'), 2],
    ]);
  });

  await cena('denuncia-enviar', async () => {
    await page.getByTestId('campo-foto').setInputFiles({ name: 'ocorrencia.png', mimeType: 'image/png', buffer: PNG_1PX });
    await page.getByLabel(/^Descrição/).fill('Entulho e lixo acumulado na calçada, em frente ao número 120.');
    await foto(page, 'denuncia-enviar', [
      [page.getByLabel(/^Descrição/), 1],
      [page.getByRole('button', { name: /denúncia/i }).last(), 2],
    ]);
  });

  await cena('denuncias-lista', async () => {
    await ir(page, '/denuncias', page.getByRole('heading', { name: 'Minhas denúncias' }));
    await page.waitForTimeout(800);
    await foto(page, 'denuncias-lista', [
      [page.getByRole('heading', { name: 'Minhas denúncias' }), 1],
    ]);
  });

  await cena('sugestao-nova', async () => {
    await ir(page, '/sugestoes/nova', page.getByText('Localização *'));
    await foto(page, 'sugestao-nova', [
      [page.getByText('Localização *'), 1],
      [page.getByLabel(/^Descrição/), 2],
    ]);
  });

  await cena('sugestoes-lista', async () => {
    await ir(page, '/sugestoes', page.getByRole('heading', { name: 'Sugestões de novos pontos' }));
    await page.waitForTimeout(800);
    await foto(page, 'sugestoes-lista', [
      [page.getByRole('link', { name: 'Sugerir novo ponto' }), 1],
      [page.getByText(/apoio/).first(), 2],
    ]);
  });

  await cena('perfil', async () => {
    await ir(page, '/perfil', page.getByText('Seu saldo'));
    await page.waitForTimeout(500);
    await foto(page, 'perfil', [
      [page.getByText('Seu saldo'), 1],
      [page.getByText('Editar perfil'), 2],
    ]);
  });

  await page.context().close();
}

/* ----------------------------- Catador ----------------------------- */
{
  const page = await abrirSessao(CATADOR);

  await cena('recompensas-cidadao', async () => {
    await ir(page, '/recompensas', page.getByText('Custa 15 pontos'));
    await foto(page, 'recompensas-cidadao', [
      [page.getByRole('link', { name: /pontos/ }).first(), 1],
      [page.getByRole('button', { name: /Resgatar Vale-transporte/ }), 2],
    ]);
  });

  await cena('resgate-confirmar', async () => {
    await page.getByRole('button', { name: /Resgatar Vale-transporte/ }).click();
    await page.getByRole('dialog').waitFor();
    await foto(page, 'resgate-confirmar', [
      [page.getByRole('dialog'), 1],
    ], { viewport: true });
  });

  await cena('resgate-comprovante', async () => {
    await page.getByRole('dialog').getByRole('button', { name: /Confirmar/ }).click();
    await page.getByRole('heading', { name: /Resgate realizado|Comprovante/i }).first().waitFor();
    await page.waitForTimeout(800);
    await limpar(page);
    await foto(page, 'resgate-comprovante', [
      [page.getByText('Código do resgate'), 1],
      [page.getByText('Situação').first(), 2],
    ]);
  });

  await cena('resgates-lista', async () => {
    await ir(page, '/resgates', page.getByRole('heading', { name: 'Meus resgates' }));
    await page.waitForTimeout(800);
    await foto(page, 'resgates-lista', [
      [page.getByRole('heading', { name: 'Meus resgates' }), 1],
      [page.getByText(/RES-/).first(), 2],
    ]);
  });

  await cena('catador-ponto', async () => {
    await ir(page, '/catador/entrega', page.getByText('O que você entregou?'));
    await page.waitForTimeout(800);
    await foto(page, 'catador-ponto', [
      [page.getByText('1. Ponto de entrega'), 1],
    ]);
  });

  await cena('catador-materiais', async () => {
    await page.getByRole('radio').first().check({ force: true });
    await page.waitForTimeout(800);
    await foto(page, 'catador-materiais', [
      [page.getByText('Materiais aceitos'), 1],
    ]);
  });

  await cena('catador-comprovante', async () => {
    await foto(page, 'catador-comprovante', [
      [page.getByText('Tirar foto'), 1],
      [page.getByText('Escolher da galeria'), 2],
      [page.getByRole('button', { name: 'Registrar entrega' }), 3],
    ]);
  });

  await page.context().close();
}

/* ------------------------------ Gestor ------------------------------ */
{
  const page = await abrirSessao(GESTOR);

  await cena('gestor-menu', async () => {
    await ir(page, '/gestor/denuncias', page.getByRole('heading', { name: 'Gestão de denúncias' }), true);
    await page.evaluate(() => scrollTo(0, 0));
    await foto(page, 'gestor-menu', [
      [page.getByRole('navigation', { name: /barra inferior/ }), 1],
    ], { viewport: true });
  });

  await cena('gestor-denuncias', async () => {
    await ir(page, '/gestor/denuncias', page.getByRole('heading', { name: 'Gestão de denúncias' }));
    await page.waitForTimeout(800);
    await foto(page, 'gestor-denuncias', [
      [page.getByLabel('Situação').first(), 1],
      [page.getByRole('link', { name: /Ver detalhes/ }), 2],
    ]);
  });

  await cena('gestor-denuncia-detalhe', async () => {
    await page.getByRole('link', { name: /Ver detalhes/ }).first().click();
    await page.getByText('Linha do tempo').waitFor();
    await page.waitForTimeout(800);
    await limpar(page);
    await foto(page, 'gestor-denuncia-detalhe', [
      [page.getByLabel('Dados da denúncia'), 1],
      [page.getByText('Linha do tempo'), 2],
    ]);
  });

  await cena('gestor-sugestoes', async () => {
    await ir(page, '/gestor/sugestoes', page.getByRole('heading', { name: 'Moderação de sugestões' }));
    await page.waitForTimeout(800);
    await foto(page, 'gestor-sugestoes', [
      [page.getByLabel('Situação').first(), 1],
      [page.getByRole('button', { name: 'Aprovar' }), 2],
      [page.getByRole('button', { name: 'Rejeitar' }), 3],
    ]);
  });

  await cena('gestor-pontos', async () => {
    await ir(page, '/gestor/pontos', page.getByRole('heading', { name: 'Pontos de coleta' }));
    await page.waitForTimeout(800);
    await foto(page, 'gestor-pontos', [
      [page.getByRole('link', { name: 'Novo ponto' }), 1],
      [page.getByRole('link', { name: /Editar/ }), 2],
    ]);
  });

  await cena('gestor-ponto-novo', async () => {
    await ir(page, '/gestor/pontos/novo', page.getByText('Identificação'));
    await foto(page, 'gestor-ponto-novo', [
      [page.getByLabel(/^Nome do ponto/), 1],
      [page.getByLabel(/^Capacidade do ponto/), 2],
      [page.getByText('Localização *'), 3],
    ]);
  });

  await cena('gestor-ocupacao', async () => {
    await ir(page, '/gestor/ocupacao', page.getByRole('heading', { name: 'Ocupação dos pontos' }));
    await page.waitForTimeout(800);
    await foto(page, 'gestor-ocupacao', [
      [page.getByText('Mostrar só pontos em alerta'), 1],
      [page.getByRole('link', { name: 'Registrar recolhimento' }), 2],
    ]);
  });

  await cena('gestor-recolhimento', async () => {
    await ir(page, '/gestor/recolhimentos/novo', page.getByText('Origem e destino'));
    await foto(page, 'gestor-recolhimento', [
      [page.getByLabel('Ponto de coleta'), 1],
      [page.getByLabel('Organização'), 2],
      [page.getByText('Materiais recolhidos'), 3],
    ]);
  });

  await cena('gestor-resgates', async () => {
    await ir(page, '/gestor/resgates', page.getByText('Código do resgate'));
    await page.getByLabel('Código do resgate').fill('RES-2026-00001');
    await foto(page, 'gestor-resgates', [
      [page.getByLabel('Código do resgate'), 1],
      [page.getByRole('button', { name: 'Consultar' }), 2],
    ]);
  });

  await page.context().close();
}

await navegador.close();
console.log(falhas.length ? `\nProblemas:\n- ${falhas.join('\n- ')}` : '\nTodas as capturas foram geradas.');

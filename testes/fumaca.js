// Teste de fumaça do site. Sobe um servidor local, abre o index.html num Chrome sem tela e confere:
// rotas e links internos, componentes interativos, cronômetros, treino guiado inteiro (com o relógio acelerado),
// diário, volume do sintetizador e uso offline pelo service worker.
//
// Uso:  python3 build.py && node testes/fumaca.js
// Precisa de Node, do pacote playwright e de um Chrome instalado (a variável CHROME aponta o executável).
// Sai com código 1 se algo falhar.
const fs = require('fs');
const http = require('http');
const path = require('path');
const { chromium } = require('playwright');

const raiz = path.resolve(__dirname, '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain' };

// O site é servido dentro de /vocal-extremo/, como no GitHub Pages.
const servidor = http.createServer((req, res) => {
  let caminho = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (!caminho.startsWith('/vocal-extremo/')) { res.writeHead(404); res.end(); return; }
  caminho = caminho.slice('/vocal-extremo'.length);
  if (caminho.endsWith('/')) caminho += 'index.html';
  const arq = path.join(raiz, caminho);
  if (!arq.startsWith(raiz) || !fs.existsSync(arq) || fs.statSync(arq).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TIPOS[path.extname(arq)] || 'application/octet-stream' });
  fs.createReadStream(arq).pipe(res);
});

const falhas = [];
const confere = (ok, nome, detalhe) => { console.log((ok ? '  ok    ' : '  FALHA ') + nome + (detalhe ? ' · ' + detalhe : '')); if (!ok) falhas.push(nome); };

(async () => {
  await new Promise(r => servidor.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + servidor.address().port + '/vocal-extremo/';
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const erros = [];
  const abrir = async (largura, relogio) => {
    const ctx = await browser.newContext({ viewport: { width: largura, height: 900 } });
    const page = await ctx.newPage();
    page.on('pageerror', e => erros.push('erro de script: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text()); });
    page.on('requestfailed', r => erros.push('pedido falhou: ' + r.url()));
    page.on('request', r => { if (!r.url().startsWith(base)) erros.push('pedido a outro site: ' + r.url()); });
    if (relogio) await page.clock.install();
    await page.goto(base);
    await page.waitForFunction(() => window.VX && document.querySelector('.view.ativa'));
    await page.evaluate(() => document.fonts.ready);
    return page;
  };
  const ir = async (page, id) => {
    await page.evaluate(h => { location.hash = h; }, id);
    await page.waitForFunction(h => (document.querySelector('.view.ativa') || {}).id === h, id);
  };
  const txt = (page, sel) => page.$eval(sel, e => e.textContent.replace(/\s+/g, ' ').trim());

  console.log('Rotas e links');
  let page = await abrir(1280);
  const info = await page.evaluate(() => ({
    views: Array.from(document.querySelectorAll('.view')).map(v => v.id),
    aulas: window.VX_AULAS.length,
    links: Array.from(new Set(Array.from(document.querySelectorAll('a[href^="#"]')).map(a => a.getAttribute('href').slice(1)))),
    refsCitadas: Array.from(new Set(Array.from(document.querySelectorAll('a[data-ref]')).map(a => a.dataset.ref))),
    refs: Array.from(document.querySelectorAll('.refs li')).map(li => li.id.replace('ref-', ''))
  }));
  confere(info.aulas > 30, 'aulas carregadas', info.aulas + ' aulas, ' + info.views.length + ' telas');
  const semDestino = info.links.filter(h => h && !info.views.includes(h));
  confere(!semDestino.length, 'links internos têm destino', semDestino.join(', '));
  const refsFaltando = info.refsCitadas.filter(n => !info.refs.includes(n));
  confere(!refsFaltando.length, 'toda citação aponta para uma referência', refsFaltando.join(', '));
  const semCitacao = info.refs.filter(n => !info.refsCitadas.includes(n));
  confere(!semCitacao.length, 'toda referência é citada em alguma aula', semCitacao.join(', '));
  let rolagem = [];
  for (const id of info.views) {
    await ir(page, id);
    if (await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)) rolagem.push(id);
  }
  confere(!rolagem.length, 'nenhuma tela com rolagem horizontal no computador', rolagem.join(', '));
  confere(await page.evaluate(() => ['700 20px "Barlow Condensed"', '400 18px "Source Serif 4"', '500 15px Barlow', '600 14px "JetBrains Mono"', '400 30px "Pirata One"'].every(f => document.fonts.check(f))), 'fontes carregadas do próprio site');
  await page.context().close();

  page = await abrir(390);
  rolagem = [];
  for (const id of info.views) {
    await ir(page, id);
    if (await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)) rolagem.push(id);
  }
  confere(!rolagem.length, 'nenhuma tela com rolagem horizontal no celular', rolagem.join(', '));
  await page.click('#abre-trilho');
  confere(await page.$eval('#trilho', e => e.classList.contains('aberto')), 'menu do celular abre');
  await page.context().close();

  console.log('Componentes e ferramentas (relógio acelerado)');
  page = await abrir(1280, true);
  await ir(page, 'laringe');
  const modos = await page.$$eval('#laringe .w .seg button', bs => bs.length);
  for (let i = 0; i < modos; i++) { await page.click(`#laringe .w .seg button >> nth=${i}`); await page.clock.runFor(200); }
  await page.click('#laringe .w .btn');
  await page.clock.runFor(400);
  confere(modos === 8 && await page.evaluate(() => !!VX.sint.ativo()), 'laringe: 8 modos e o modelo toca');
  await page.clock.runFor(5000);
  confere(await page.evaluate(() => !VX.sint.ativo()), 'laringe: o modelo para sozinho');
  await ir(page, 'laboratorio');
  await page.click('#laboratorio .w .btn-forte');
  for (const t of ['Grave', 'Agudo', 'Tunnel', 'Pig squeal', 'Goblin', 'Berro', 'Neutro']) { await page.click(`#laboratorio .w button:has-text("${t}")`); await page.clock.runFor(300); }
  confere(await page.evaluate(() => !!VX.sint.ativo()), 'laboratório: troca de formato com o som ligado');
  await page.click('#laboratorio .w .btn-forte');

  await ir(page, 'aula-fry-achar');
  await page.click('.view.ativa .mini-timer >> nth=0');
  await page.clock.runFor(4000);
  const andando = await txt(page, '.view.ativa .mini-timer');
  await page.clock.runFor(70000);
  confere(/Som \d+ s · 1\/5/.test(andando) && /^Cronômetro/.test(await txt(page, '.view.ativa .mini-timer')), 'cronômetro de exercício conta e termina', andando);
  await page.check('.view.ativa [data-feita]');
  confere(/^1 de /.test(await txt(page, '#prog-txt')), 'aula marcada como concluída', await txt(page, '#prog-txt'));

  await ir(page, 'respiracao');
  await page.click('#re-iniciar');
  await page.clock.runFor(9000);
  const fase = await txt(page, '#re-fase');
  await page.clock.runFor(120000);
  confere(fase.length > 3 && await txt(page, '#re-fase') === 'Concluído', 'respiração guiada percorre os ciclos', fase);

  await ir(page, 'cronometro');
  for (const [k, ms] of [[0, 21000], [1, 20000], [2, 18500]]) {
    await page.click(`#cr-cartoes .painel >> nth=${k} >> button`);
    await page.clock.runFor(ms);
    await page.click(`#cr-cartoes .painel >> nth=${k} >> button`);
    await page.clock.runFor(200);
  }
  const medida = await txt(page, '#cr-res');
  confere(/21,0 s/.test(medida) && /s\/z: 1,08/.test(medida), 'cronômetro de fonação calcula a relação s/z', medida);
  await page.click('#cr-salvar');

  await ir(page, 'metronomo');
  await page.click('#me-iniciar');
  await page.clock.runFor(3000);
  confere(await txt(page, '#me-iniciar') === 'Desligar', 'metrônomo liga');
  await page.click('#me-iniciar');

  await ir(page, 'checagem');
  for (const id of ['ck-antes-voz-0', 'ck-antes-dor-0', 'ck-antes-ivas-0', 'ck-antes-agudo-0', 'ck-antes-carga-0', 'ck-antes-sono-0']) await page.click('#' + id);
  confere(/^Verde/.test(await txt(page, '#ck-res strong')), 'checagem: tudo normal dá verde', await txt(page, '#ck-res strong'));
  await page.click('#ck-antes-dor-1');
  confere(/^Vermelho/.test(await txt(page, '#ck-res strong')), 'checagem: dor dá vermelho', await txt(page, '#ck-res strong'));
  await page.click('#ck-antes-dor-0');
  await page.click('#ck-salvar');

  for (const [fase, sessoes] of [[1, 2], [2, 2], [3, 3], [4, 3]]) {
    await ir(page, 'treino');
    await page.click(`#tr-fases button >> nth=${fase - 1}`);
    const n = await page.$$eval('#tr-sessoes button', b => b.length);
    confere(n === sessoes, `treino: fase ${fase} tem ${sessoes} sessões`, await txt(page, '#tr-resumo'));
  }
  await page.click('#tr-fases button >> nth=0');
  await page.click('#tr-iniciar');
  await page.clock.runFor(3000);
  await page.click('#tr-pausa');
  await page.clock.runFor(5000);
  confere(await txt(page, '#tr-rep') === 'Em pausa', 'treino: pausa segura o relógio');
  await page.click('#tr-pausa');
  let voltas = 0;
  while (!(await page.$eval('#tr-palco', e => e.hidden)) && voltas++ < 400) await page.clock.runFor(10000);
  confere(voltas < 400 && /Sessão concluída/.test(await txt(page, '#tr-final h3')), 'treino guiado chega ao fim', await txt(page, '#tr-final h3'));
  for (const id of ['trf-dor-0', 'trf-voz-0', 'trf-agudo-0', 'trf-tosse-0']) await page.click('#' + id);
  confere(/^Verde/.test(await txt(page, '#tr-final-res strong')), 'treino: checagem final', await txt(page, '#tr-final-res strong'));
  await page.click('#tr-salvar');
  await ir(page, 'diario');
  const dia = await txt(page, '#di-lista');
  confere(/sessão 1A/.test(dia) && /antes: verde/.test(dia) && /depois: verde/.test(dia) && /fonação 21,0 s/.test(dia), 'diário reúne treino, checagens e medidas', dia.slice(0, 90));
  const salvo = await page.evaluate(() => VX.store.exportar());
  await page.click('#di-apagar'); await page.click('#di-apagar');
  confere(await txt(page, '#di-total') === '0', 'apagar tudo zera o diário');
  await page.evaluate(t => VX.store.importar(t), salvo);
  confere(await txt(page, '#di-total') !== '0' && /^1 de /.test(await txt(page, '#prog-txt')), 'importar devolve diário e progresso');
  await page.context().close();

  console.log('Sintetizador');
  page = await abrir(800);
  const niveis = await page.evaluate(async () => {
    const sr = 44100, saida = [];
    for (const fo of Object.keys(VX.sint.FONTES)) for (const fm of Object.keys(VX.sint.FORMAS)) {
      const off = new OfflineAudioContext(1, sr * 2, sr);
      const m = off.createGain(); m.gain.value = 0.9;
      const lim = off.createDynamicsCompressor();
      lim.threshold.value = -12; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.2;
      m.connect(lim); lim.connect(off.destination);
      const v = VX.sint.montar(off, m, fo, fm);
      v.env.gain.value = 1; v.src.start(0);
      const d = (await off.startRendering()).getChannelData(0);
      let s = 0, pico = 0;
      for (let i = sr / 2; i < d.length; i++) { s += d[i] * d[i]; pico = Math.max(pico, Math.abs(d[i])); }
      saida.push({ nome: fo + '/' + fm, db: 10 * Math.log10(s / (d.length - sr / 2)), pico });
    }
    return saida;
  });
  const fora = niveis.filter(n => n.db < -24 || n.db > -16 || n.pico > 0.95);
  const dbs = niveis.map(n => n.db);
  confere(!fora.length, 'volume das ' + niveis.length + ' combinações dentro da faixa', 'de ' + Math.min(...dbs).toFixed(1) + ' a ' + Math.max(...dbs).toFixed(1) + ' dBFS' + (fora.length ? ' · fora: ' + fora.map(n => n.nome).join(', ') : ''));

  console.log('Uso offline');
  await page.evaluate(async () => { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; });
  await page.waitForFunction(async () => { const k = await caches.keys(); return k.length && (await (await caches.open(k[0])).keys()).length >= 18; });
  await page.context().setOffline(true);
  await page.reload();
  await page.waitForFunction(() => window.VX && document.querySelector('.view.ativa'));
  await page.evaluate(() => document.fonts.ready);
  confere(await page.evaluate(() => window.VX_AULAS.length > 30 && document.fonts.check('700 20px "Barlow Condensed"')), 'sem rede, a página e as fontes abrem do cache');
  await page.context().close();

  const ruido = erros.filter(e => !/favicon/.test(e));
  confere(!ruido.length, 'nenhum erro no console e nenhum pedido a outro site', ruido.slice(0, 5).join(' | '));
  await browser.close();
  servidor.close();
  console.log(falhas.length ? '\n' + falhas.length + ' falha(s).' : '\nTudo certo.');
  process.exit(falhas.length ? 1 : 0);
})().catch(e => { console.error('FALHA', e); servidor.close(); process.exit(1); });

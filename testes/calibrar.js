// Mede o volume de cada combinação de fonte e formato do sintetizador e grava a tabela de ganhos
// em src/js/11-niveis.js, para todas soarem com volume parecido.
// Rode depois de mexer em FONTES ou FORMAS em src/js/10-sintese.js:
//   python3 build.py && node testes/calibrar.js && python3 build.py
// Precisa de Node, do pacote playwright e de um Chrome instalado (variável CHROME aponta o executável).
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const raiz = path.resolve(__dirname, '..');
const ALVO_DB = -24; // RMS antes do limitador de saída; depois dele fica perto de -18 dBFS

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.goto('file://' + path.join(raiz, 'index.html'));
  await page.waitForFunction(() => window.VX && VX.sint);
  const res = await page.evaluate(async alvoDb => {
    const alvo = Math.pow(10, alvoDb / 20), sr = 44100, tabela = {}, linhas = [];
    const medir = async (fo, fm, ganho, comSaida) => {
      const off = new OfflineAudioContext(1, sr * 3, sr);
      let destino = off.destination;
      if (comSaida) { // mesma saída da página: ganho 0,9 e limitador
        const m = off.createGain(); m.gain.value = 0.9;
        const lim = off.createDynamicsCompressor();
        lim.threshold.value = -12; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.2;
        m.connect(lim); lim.connect(off.destination); destino = m;
      }
      const v = VX.sint.montar(off, destino, fo, fm, 0, ganho);
      v.env.gain.value = 1;
      v.src.start(0);
      const d = (await off.startRendering()).getChannelData(0);
      let s = 0, pico = 0;
      for (let i = sr / 2; i < d.length; i++) { s += d[i] * d[i]; if (Math.abs(d[i]) > pico) pico = Math.abs(d[i]); }
      return { rms: Math.sqrt(s / (d.length - sr / 2)), pico };
    };
    for (const fo of Object.keys(VX.sint.FONTES)) {
      tabela[fo] = {};
      for (const fm of Object.keys(VX.sint.FORMAS)) {
        let soma = 0;
        for (let k = 0; k < 3; k++) soma += (await medir(fo, fm, 1, false)).rms;
        const g = alvo / (soma / 3);
        tabela[fo][fm] = +g.toFixed(2);
        const fim = await medir(fo, fm, g, true);
        linhas.push(fo + '/' + fm + ': ganho ' + g.toFixed(1) + ', saída ' + (20 * Math.log10(fim.rms)).toFixed(1) + ' dBFS, pico ' + fim.pico.toFixed(2));
      }
    }
    return { tabela, linhas };
  }, ALVO_DB);
  await browser.close();
  const js = "'use strict';\n/* Tabela gerada por testes/calibrar.js. Não edite à mão: rode o script de novo. */\nVX.sintNiveis = " +
    JSON.stringify(res.tabela).replace(/"/g, '').replace(/\},/g, '},\n  ').replace(/^\{/, '{\n  ').replace(/\}\}$/, '}\n}') + ';\n';
  fs.writeFileSync(path.join(raiz, 'src/js/11-niveis.js'), js);
  console.log(res.linhas.join('\n'));
  console.log('Tabela gravada em src/js/11-niveis.js. Rode python3 build.py para aplicar.');
})().catch(e => { console.error('FALHA', e); process.exit(1); });

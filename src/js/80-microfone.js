'use strict';
/* Espelho de voz: espectrograma ao vivo pelo microfone, ou de um arquivo gravado.
   O áudio não sai do aparelho. Dentro do Claude o microfone é bloqueado e só o arquivo funciona. */
(function () {
  const { $ } = VX;
  const tela = $('#mi-tela');
  if (!tela) return;
  const g = tela.getContext('2d'), W = tela.width, H = tela.height, FMAX = 6000;
  const PAL = (function () {
    const pts = [[0, 11, 9, 8], [0.3, 70, 20, 14], [0.6, 210, 76, 52], [0.82, 232, 176, 74], [1, 246, 236, 214]], lut = new Uint8Array(256 * 3);
    for (let i = 0; i < 256; i++) {
      const v = i / 255;
      let k = 1;
      while (k < pts.length - 1 && pts[k][0] < v) k++;
      const a = pts[k - 1], b = pts[k], t = (v - a[0]) / (b[0] - a[0]);
      for (let c = 0; c < 3; c++) lut[i * 3 + c] = Math.round(a[c + 1] + (b[c + 1] - a[c + 1]) * VX.clamp(t, 0, 1));
    }
    return lut;
  })();
  const estado = t => { $('#mi-estado').textContent = t; };

  function eixos() {
    g.font = '15px Barlow, "Segoe UI", sans-serif';
    g.fillStyle = 'rgba(235,227,213,0.75)';
    for (let k = 1; k <= 5; k++) g.fillText(k + ' kHz', 6, H - (k * 1000 / FMAX) * H + 5);
  }
  function limpar() { g.fillStyle = '#0b0908'; g.fillRect(0, 0, W, H); eixos(); }
  function coluna(x, larg, valor /* f(y) -> 0..1 */) {
    const img = g.createImageData(larg, H), d = img.data;
    for (let y = 0; y < H; y++) {
      const i = Math.round(VX.clamp(valor(y), 0, 1) * 255) * 3;
      for (let k = 0; k < larg; k++) { const o = (y * larg + k) * 4; d[o] = PAL[i]; d[o + 1] = PAL[i + 1]; d[o + 2] = PAL[i + 2]; d[o + 3] = 255; }
    }
    g.putImageData(img, x, 0);
  }

  /* ----- ao vivo ----- */
  let fluxo = null, an = null, raf = 0, fonte = null, freq = null, tempo = null, somDesde = 0, silencio = 0, maior = 0;
  function desligar() {
    cancelAnimationFrame(raf);
    if (fluxo) fluxo.getTracks().forEach(t => t.stop());
    if (fonte) { try { fonte.disconnect(); } catch (e) {} }
    fluxo = an = fonte = null;
    $('#mi-ligar').textContent = 'Ligar microfone';
  }
  function quadro(agora) {
    if (!an) return;
    an.getFloatFrequencyData(freq);
    an.getFloatTimeDomainData(tempo);
    let soma = 0;
    for (let i = 0; i < tempo.length; i++) soma += tempo[i] * tempo[i];
    const db = 10 * Math.log10(soma / tempo.length + 1e-12);
    $('#mi-db').textContent = db < -80 ? '–' : Math.round(db);
    $('#mi-nivel').style.width = (VX.clamp((db + 60) / 60, 0, 1) * 100).toFixed(0) + '%';
    if (db > -42) { if (!somDesde) somDesde = agora; silencio = 0; maior = (agora - somDesde) / 1000; }
    else if (somDesde && (silencio = silencio || agora) && agora - silencio > 450) { somDesde = 0; silencio = 0; }
    $('#mi-tempo').textContent = VX.seg1(maior);
    g.drawImage(tela, -2, 0);
    const bins = freq.length, sr = an.context.sampleRate;
    coluna(W - 2, 2, y => {
      const b = Math.min(bins - 1, Math.round(((H - y) / H * FMAX) / (sr / 2) * bins));
      return (freq[b] + 100) / 75;
    });
    if (Math.round(agora / 16) % 180 === 0) eixos();
    raf = requestAnimationFrame(quadro);
  }
  async function ligar() {
    if (fluxo) { desligar(); estado('Microfone desligado.'); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { estado('Este navegador não oferece microfone para a página. Use "Analisar uma gravação".'); return; }
    const ctx = VX.som.ctx();
    if (!ctx) { estado('Áudio indisponível neste navegador.'); return; }
    try {
      fluxo = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch (e) {
      fluxo = null;
      estado('O microfone foi recusado ou é bloqueado aqui. Grave no celular e use "Analisar uma gravação".');
      return;
    }
    an = ctx.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = 0.2;
    fonte = ctx.createMediaStreamSource(fluxo);
    fonte.connect(an);
    freq = new Float32Array(an.frequencyBinCount); tempo = new Float32Array(an.fftSize);
    somDesde = 0; silencio = 0; maior = 0;
    limpar();
    $('#mi-ligar').textContent = 'Desligar microfone';
    estado('Microfone ligado. O áudio é processado só neste aparelho.');
    raf = requestAnimationFrame(quadro);
  }

  /* ----- arquivo ----- */
  function fft(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang), m = len >> 1;
      for (let i = 0; i < n; i += len) {
        let cr = 1, ci = 0;
        for (let k = 0; k < m; k++) {
          const a = i + k, b = a + m, vr = re[b] * cr - im[b] * ci, vi = re[b] * ci + im[b] * cr;
          re[b] = re[a] - vr; im[b] = im[a] - vi; re[a] += vr; im[a] += vi;
          const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
        }
      }
    }
  }
  async function arquivo(arq) {
    desligar();
    const ctx = VX.som.ctx();
    if (!ctx) { estado('Áudio indisponível neste navegador.'); return; }
    estado('Lendo a gravação…');
    let buf;
    try { buf = await ctx.decodeAudioData(await arq.arrayBuffer()); }
    catch (e) { estado('Não consegui abrir esse arquivo. Tente MP3, M4A ou WAV.'); return; }
    const sr = buf.sampleRate, n = Math.min(buf.length, Math.floor(sr * 30)), x = new Float32Array(n);
    for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) x[i] += d[i] / buf.numberOfChannels; }
    const N = 2048;
    if (n < N * 2) { estado('Gravação curta demais para analisar.'); return; }
    let soma = 0, pico = 0;
    for (let i = 0; i < n; i++) { soma += x[i] * x[i]; const a = Math.abs(x[i]); if (a > pico) pico = a; }
    const jan = new Float32Array(N);
    for (let i = 0; i < N; i++) jan[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1));
    /* Duas passadas: primeiro calcula tudo e acha o ponto mais forte, depois desenha os 62 dB abaixo dele.
       Assim uma gravação baixa aparece tão legível quanto uma alta. */
    const cols = W / 2, M = N / 2, salto = (n - N) / (cols - 1), re = new Float32Array(N), im = new Float32Array(N), mag = new Float32Array(cols * M);
    let topo = -200;
    for (let c = 0; c < cols; c++) {
      const ini = Math.floor(c * salto);
      for (let i = 0; i < N; i++) { re[i] = x[ini + i] * jan[i]; im[i] = 0; }
      fft(re, im);
      for (let i = 0; i < M; i++) {
        const v = 10 * Math.log10((re[i] * re[i] + im[i] * im[i]) / (N * N / 16) + 1e-12);
        mag[c * M + i] = v;
        if (v > topo) topo = v;
      }
    }
    limpar();
    for (let c = 0; c < cols; c++) {
      coluna(c * 2, 2, y => {
        const b = Math.min(M - 1, Math.round(((H - y) / H * FMAX) / (sr / 2) * M));
        return (mag[c * M + b] - topo + 62) / 62;
      });
    }
    eixos();
    const dbm = 10 * Math.log10(soma / n + 1e-12), dbp = 20 * Math.log10(pico + 1e-9);
    $('#mi-db').textContent = Math.round(dbm);
    $('#mi-nivel').style.width = (VX.clamp((dbm + 60) / 60, 0, 1) * 100).toFixed(0) + '%';
    $('#mi-tempo').textContent = VX.seg1(n / sr);
    estado('Gravação de ' + VX.seg1(n / sr) + ' s' + (buf.length > n ? ' (analisados os primeiros 30 s)' : '') + '. Nível médio ' + Math.round(dbm) + ' dB e pico ' + Math.round(dbp) + ' dB, contados a partir do teto digital (0 dB).');
  }

  $('#mi-ligar').addEventListener('click', ligar);
  $('#mi-arquivo').addEventListener('change', ev => { const a = ev.target.files && ev.target.files[0]; if (a) arquivo(a); ev.target.value = ''; });
  VX.on('rota', id => { if (id !== 'microfone' && fluxo) { desligar(); estado('Microfone desligado.'); } });
  limpar();
})();

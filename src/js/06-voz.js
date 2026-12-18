'use strict';
/* Voz sintética para ler aulas e instruções.
   Fora do Claude usa a síntese do navegador (speechSynthesis).
   Dentro do Claude, se a página declarar a capacidade "tts", usa a voz do Claude. */
VX.voz = (function () {
  const ss = ('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window) ? window.speechSynthesis : null;
  let tts = null, vozes = [], atual = null, negada = false, cancelouEm = -1e9;

  function carregar() {
    if (!ss) return;
    try { vozes = ss.getVoices().filter(v => /^pt/i.test(v.lang)); } catch (e) { vozes = []; }
    VX.emit('voz');
  }
  if (ss) {
    carregar();
    try { ss.addEventListener('voiceschanged', carregar); } catch (e) { ss.onvoiceschanged = carregar; }
  }
  if (window.claude && typeof window.claude.use === 'function') {
    Promise.resolve().then(() => window.claude.use('tts')).then(t => {
      tts = t || null;
      if (tts && tts.onLine) tts.onLine(e => { if (atual && atual.vivo && atual.aoLinha && e && e.id != null) atual.aoLinha(+e.id); });
      VX.emit('voz');
    }).catch(() => {});
  }

  function escolher() {
    const nome = VX.store.get().cfg.vozNome;
    const salva = vozes.find(v => v.name === nome);
    if (salva) return salva;
    const br = vozes.filter(v => /pt[-_]br/i.test(v.lang));
    const grupo = br.length ? br : vozes;
    return grupo.find(v => /natural|neural/i.test(v.name)) || grupo.find(v => /google/i.test(v.name)) || grupo[0] || null;
  }

  /* Corta em pedaços curtos: alguns navegadores interrompem falas longas. */
  function pedacos(txt) {
    const frases = txt.replace(/\s+/g, ' ').trim().match(/[^.!?;:]+[.!?;:]*\s*/g) || [txt];
    const saida = [];
    let cur = '';
    const empurra = () => { if (cur.trim()) saida.push(cur.trim()); cur = ''; };
    for (const f of frases) {
      if ((cur + f).length > 200) empurra();
      if (f.length > 200) {
        for (const parte of f.split(/,\s*/)) {
          if ((cur + parte).length > 200) empurra();
          cur += parte + ', ';
        }
      } else cur += f;
    }
    empurra();
    return saida;
  }

  const disponivel = () => !negada && !!(tts || (ss && vozes.length));
  const ligada = () => disponivel() && VX.store.get().cfg.voz !== false;
  const vel = () => VX.clamp(+VX.store.get().cfg.vel || 1, 0.7, 1.5);

  function parar() {
    if (atual) atual.vivo = false;
    atual = null;
    if (tts) { try { tts.stop().catch(() => {}); } catch (e) {} }
    if (ss) { try { if (ss.speaking || ss.pending || ss.paused) { ss.cancel(); cancelouEm = performance.now(); } } catch (e) {} }
  }

  function peloNavegador(linhas, ficha) {
    return new Promise((ok, erro) => {
      const v = escolher();
      let i = 0, sub = [], j = 0;
      const proxima = () => {
        if (!ficha.vivo) return erro({ code: 'stopped' });
        while (j >= sub.length) {
          if (i >= linhas.length) return ok();
          sub = pedacos(linhas[i]); j = 0;
          if (ficha.aoLinha) ficha.aoLinha(i);
          i++;
        }
        const u = new SpeechSynthesisUtterance(sub[j++]);
        if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'pt-BR';
        u.rate = vel();
        u.onend = proxima;
        u.onerror = ev => { if (!ficha.vivo || ev.error === 'interrupted' || ev.error === 'canceled') erro({ code: 'stopped' }); else proxima(); };
        ficha.u = u; /* mantém a referência viva até terminar */
        try { ss.speak(u); } catch (e) { erro({ code: 'falha' }); }
      };
      try { ss.resume(); } catch (e) {}
      /* A primeira fala sai dentro do clique, como o Safari exige. Logo depois de um cancelamento, espera um instante: alguns navegadores descartam a fala seguinte. */
      if (performance.now() - cancelouEm < 120) setTimeout(proxima, 90); else proxima();
    });
  }

  async function peloClaude(linhas, ficha) {
    for (let i = 0; i < linhas.length; i += 80) {
      if (!ficha.vivo) throw { code: 'stopped' };
      const lote = linhas.slice(i, i + 80).map((t, k) => ({ text: t.slice(0, 1990), language: 'pt-BR', id: String(i + k) }));
      try { await tts.speak(lote, { language: 'pt-BR', rate: vel() }); }
      catch (e) { if (e && e.code === 'not_granted') { negada = true; VX.emit('voz'); } throw e; }
    }
  }

  /* falar(texto | [textos], {aoLinha(i)}) devolve uma promessa que resolve ao terminar. */
  function falar(o, opcoes) {
    const linhas = (Array.isArray(o) ? o : [o]).map(s => String(s || '').trim()).filter(Boolean);
    parar();
    if (!linhas.length || !disponivel()) return Promise.reject({ code: 'indisponivel' });
    const ficha = atual = { vivo: true, aoLinha: opcoes && opcoes.aoLinha };
    const p = tts ? peloClaude(linhas, ficha) : peloNavegador(linhas, ficha);
    return p.finally(() => { if (atual === ficha) atual = null; });
  }

  return {
    falar, parar, disponivel, ligada,
    ativa: () => !!atual,
    pausar() { try { if (tts) tts.pause().catch(() => {}); else if (ss) ss.pause(); } catch (e) {} },
    continuar() { try { if (tts) tts.resume().catch(() => {}); else if (ss) ss.resume(); } catch (e) {} },
    ritmo(r) { VX.store.cfg({ vel: r }); try { if (tts && tts.setRate) tts.setRate(r); } catch (e) {} },
    vozes: () => (tts ? [] : vozes.slice()),
    escolhida: () => { const v = escolher(); return v ? v.name : ''; }
  };
})();

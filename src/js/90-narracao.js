'use strict';
/* Leitura das aulas em voz alta, com destaque do trecho que está sendo lido. */
VX.narra = (function () {
  const { $, $$ } = VX;
  let blocos = [], lendo = false, pausado = false, secao = null;

  function texto(e) {
    const c = e.cloneNode(true);
    c.querySelectorAll('.ev, .cit, button, .dose, svg').forEach(x => x.remove());
    let t = e.tagName === 'TR'
      ? Array.from(c.children).map(td => td.textContent.trim()).filter(Boolean).join('. ')
      : c.textContent;
    t = t.replace(/\s+/g, ' ').trim()
      .replace(/cmH2O/g, 'centímetros de água').replace(/kHz/g, 'quilohertz').replace(/dB\(A\)/g, 'decibéis').replace(/ dB\b/g, ' decibéis')
      .replace(/s\/z/g, 's sobre z').replace(/ × /g, ' vezes ').replace(/ · /g, ', ').replace(/\//g, ' ');
    if (/^H\d$/.test(e.tagName) && t && !/[.!?:]$/.test(t)) t += '.';
    return t;
  }
  function coletar(sec) {
    const lista = [];
    $$('.prosa h2, .prosa h3, .prosa h4, .prosa p, .prosa li, .prosa tbody tr, .prosa figcaption', sec).forEach(e => {
      if (e.closest('.w')) return;
      if (e.querySelector('p, li, tr')) return;
      const t = texto(e);
      if (t.length > 1) lista.push({ e, t });
    });
    return lista;
  }
  function marcar(i) {
    $$('.lendo').forEach(x => x.classList.remove('lendo'));
    const b = blocos[i];
    if (!b) return;
    b.e.classList.add('lendo');
    const r = b.e.getBoundingClientRect();
    if (r.top < 90 || r.bottom > window.innerHeight - 110) b.e.scrollIntoView({ block: 'center', behavior: VX.reduzMovimento() ? 'auto' : 'smooth' });
  }
  function botoes() {
    $$('[data-narrar]').forEach(b => {
      b.hidden = !VX.voz.disponivel();
      b.textContent = lendo && b.closest('.view') === secao ? 'Parar a leitura' : 'Ouvir a aula';
    });
    $('#narra').hidden = !lendo;
    $('#na-pausa').textContent = pausado ? 'Continuar' : 'Pausar';
  }
  function parar() {
    if (!lendo) return;
    lendo = false; pausado = false;
    VX.voz.parar();
    $$('.lendo').forEach(x => x.classList.remove('lendo'));
    botoes();
  }
  function ler(sec) {
    parar();
    blocos = coletar(sec);
    if (!blocos.length) return;
    secao = sec; lendo = true; pausado = false;
    $('#na-txt').textContent = 'Lendo: ' + ((sec.querySelector('h1') || {}).textContent || 'aula');
    botoes();
    const fim = () => { if (secao === sec && lendo) { lendo = false; $$('.lendo').forEach(x => x.classList.remove('lendo')); botoes(); } };
    VX.voz.falar(blocos.map(b => b.t), { aoLinha: marcar }).then(fim).catch(e => {
      fim();
      if (e && e.code && !/stopped|indisponivel/.test(e.code)) VX.aviso('A leitura em voz alta não está disponível agora.');
    });
  }

  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-narrar]');
    if (!b) return;
    const sec = b.closest('.view');
    if (lendo && secao === sec) parar(); else ler(sec);
  });
  $('#na-parar').addEventListener('click', parar);
  $('#na-pausa').addEventListener('click', () => {
    pausado = !pausado;
    if (pausado) VX.voz.pausar(); else VX.voz.continuar();
    botoes();
  });
  $('#na-vel').addEventListener('change', e => VX.voz.ritmo(+e.target.value));
  $('#na-vel').value = String(VX.store.get().cfg.vel || 1);
  VX.on('voz', botoes);
  VX.on('rota', parar);
  botoes();
  return { parar };
})();

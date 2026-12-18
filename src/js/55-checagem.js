'use strict';
/* Checagem vocal: perguntas rápidas antes e depois do treino, com resultado em semáforo. */
VX.checagem = (function () {
  const { $, el } = VX;
  const PERGUNTAS = {
    antes: [
      { k: 'voz', t: 'Como está a voz falada agora?', o: [['Normal', 0], ['Um pouco cansada ou grossa', 1], ['Rouca ou falhando', 2]] },
      { k: 'dor', t: 'Dor ou ardência na garganta?', o: [['Não', 0], ['Sim', 2]] },
      { k: 'ivas', t: 'Gripe, resfriado, tosse ou laringite?', o: [['Não', 0], ['Sim', 2]] },
      { k: 'agudo', t: 'Teste do agudo suave: o começo de "Parabéns pra você", bem baixinho, no agudo.', o: [['No teto de sempre', 0], ['Um ou dois semitons abaixo', 1], ['Bem abaixo, com ar ou falha', 2], ['Ainda não conheço o meu teto', 0]] },
      { k: 'carga', t: 'Ontem ou hoje a voz já trabalhou muito? Show, ensaio, aula longa, bar, torcida.', o: [['Não', 0], ['Sim', 1]] },
      { k: 'sono', t: 'Dormiu mal ou está de ressaca?', o: [['Não', 0], ['Sim', 1]] }
    ],
    depois: [
      { k: 'dor', t: 'Dor, arranhão ou ardência em algum momento do treino?', o: [['Não', 0], ['Sim', 2]] },
      { k: 'voz', t: 'A voz falada agora está:', o: [['Igual a antes', 0], ['Um pouco cansada', 1], ['Rouca ou áspera', 2]] },
      { k: 'agudo', t: 'O agudo suave agora sai:', o: [['Igual a antes', 0], ['Um pouco pior', 1], ['Bem pior ou falhando', 2]] },
      { k: 'tosse', t: 'Cócega ou tosse durante os exercícios?', o: [['Não', 0], ['Um pouco', 1], ['Várias vezes', 1]] }
    ]
  };
  const TEXTOS = {
    antes: {
      verde: ['Verde: treino completo', 'Siga a sessão do plano. Aqueça antes de qualquer distorção.'],
      amarelo: ['Amarelo: hoje sem distorção', 'Faça só aquecimento, respiração e voz limpa leve. Se amanhã continuar amarelo, descanse.'],
      vermelho: ['Vermelho: descanso', 'Água, sono e nada de distorção. Com dor, febre ou rouquidão que não melhora, veja a aula de sinais de alarme.']
    },
    depois: {
      verde: ['Verde: dose adequada', 'Mantenha a dose ou avance conforme o plano.'],
      amarelo: ['Amarelo: dose um pouco alta', 'No próximo treino, corte um terço do tempo de distorção e respire pelo nariz entre as repetições.'],
      vermelho: ['Vermelho: passou do ponto', 'Dois dias sem distorção e volte uma fase do plano. Se a voz não normalizar, veja a aula de sinais de alarme.']
    }
  };

  function veredito(modo, r) {
    const ps = PERGUNTAS[modo];
    if (ps.some(p => r[p.k] == null)) return null;
    const vals = ps.map(p => r[p.k]);
    if (vals.includes(2)) return 'vermelho';
    if (modo === 'antes') return (r.voz === 1 || r.agudo === 1 || r.carga + r.sono >= 2) ? 'amarelo' : 'verde';
    return vals.some(v => v >= 1) ? 'amarelo' : 'verde';
  }
  function mostrar(sem, modo, cor) {
    if (!cor) {
      sem.removeAttribute('data-cor');
      sem.querySelector('strong').textContent = 'Responda a todas as perguntas';
      sem.querySelector('p').textContent = 'O resultado aparece aqui.';
      return;
    }
    sem.setAttribute('data-cor', cor);
    sem.querySelector('strong').textContent = TEXTOS[modo][cor][0];
    sem.querySelector('p').textContent = TEXTOS[modo][cor][1];
  }
  /* Monta o formulário em "caixa". Devolve {cor()} e chama aoMudar(cor) a cada resposta. */
  function montar(caixa, modo, prefixo, aoMudar) {
    const r = {};
    caixa.textContent = '';
    PERGUNTAS[modo].forEach(p => {
      const grupo = el('div', { class: 'seg', role: 'group', 'aria-label': p.t });
      p.o.forEach((op, i) => {
        grupo.append(el('button', {
          type: 'button', 'aria-pressed': 'false', id: prefixo + '-' + p.k + '-' + i, text: op[0],
          onclick: ev => {
            VX.$$('button', grupo).forEach(b => b.setAttribute('aria-pressed', 'false'));
            ev.currentTarget.setAttribute('aria-pressed', 'true');
            r[p.k] = op[1];
            aoMudar(veredito(modo, r));
          }
        }));
      });
      caixa.append(el('div', { class: 'perg' }, el('span', { text: p.t }), grupo));
    });
    return { cor: () => veredito(modo, r) };
  }

  /* Tela de checagem */
  if ($('#ck-form')) {
    let modo = 'antes', forma = null;
    const sem = $('#ck-res'), salvar = $('#ck-salvar');
    const refazer = () => {
      forma = montar($('#ck-form'), modo, 'ck-' + modo, cor => { mostrar(sem, modo, cor); salvar.disabled = !cor; });
      mostrar(sem, modo, null);
      salvar.disabled = true;
    };
    VX.$$('#ck-modo button').forEach(b => b.addEventListener('click', () => {
      VX.$$('#ck-modo button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      modo = b.dataset.v;
      refazer();
    }));
    salvar.addEventListener('click', () => {
      const cor = forma.cor();
      if (!cor) return;
      VX.store.hoje(modo === 'antes' ? { antes: cor } : { depois: cor });
      VX.aviso('Checagem salva no diário de hoje.');
    });
    refazer();
  }
  return { montar, mostrar };
})();

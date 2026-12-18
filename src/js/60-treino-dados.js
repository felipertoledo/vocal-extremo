'use strict';
/* Roteiros do treino guiado.
   Passo: { t: título, d: instrução (mostrada e lida em voz alta), dur: segundos por repetição,
            reps, rest: pausa entre repetições, dist: conta como distorção, bpm: metrônomo durante o som }. */
VX.roteiros = (function () {
  const AQUECE = { nome: 'Aquecimento', passos: [
    { t: 'Soltar o corpo', d: 'Gire os ombros para trás, incline a cabeça devagar para cada lado, massageie a mandíbula e termine com dois bocejos.', dur: 40 },
    { t: 'Respiração baixa', d: 'Mãos nas últimas costelas. Inspire pelo nariz em quatro segundos, abrindo para os lados, e solte em sss por oito.', dur: 12, reps: 3, rest: 2 },
    { t: 'Canudo, nota parada', d: 'Um u suave no canudo, ou vibração de lábios, em volume baixo. O som sai liso, sem falhas.', dur: 10, reps: 3, rest: 5 },
    { t: 'Canudo, sirene', d: 'No canudo, deslize do grave ao agudo e volte, como uma sirene.', dur: 8, reps: 4, rest: 4 },
    { t: 'Do mmm ao a', d: 'Comece num mmm com cócega nos lábios e abra devagar para a, sem perder a vibração da frente do rosto.', dur: 6, reps: 3, rest: 4 }
  ] };
  const ar = seg => ({ nome: 'Respiração', passos: [
    { t: 'Sibilo longo', d: 'Inspire baixo e solte em sss, com chiado e volume constantes do começo ao fim.', dur: seg, reps: seg > 20 ? 2 : 3, rest: 10 },
    { t: 'Sibilo em pulsos', d: 'Oito ts curtos, um por segundo, num só fôlego. Quem corta é a barriga.', dur: 8, reps: 2, rest: 8 },
    { t: 'Gole de ar', d: 'Seis segundos de sibilo e reposição do ar em um segundo, pela boca, sem barulho.', dur: 7, reps: 4, rest: 0 }
  ] });
  const SAIDA = { nome: 'Desaquecimento', passos: [
    { t: 'Sirene descendente', d: 'No canudo ou em u, comece no agudo leve e desça devagar até o grave.', dur: 8, reps: 4, rest: 4 },
    { t: 'Mmm grave', d: 'Um mmm grave e preguiçoso, com vibração nos lábios.', dur: 8, reps: 3, rest: 4 },
    { t: 'Bocejo e suspiro', d: 'Um bocejo completo, soltando o ar num suspiro sonoro e descendente.', dur: 6, reps: 3, rest: 3 },
    { t: 'Teste do agudo suave', d: 'Cante bem baixinho, no agudo, o começo de Parabéns pra você. Tem de sair como saiu antes do treino.', dur: 20 }
  ] };

  const TEC = {
    '1A': { foco: 'Achar o fry', aula: 'aula-fry-achar', passos: [
      { t: 'Porta rangendo', d: 'Um a no ponto mais grave e relaxado da voz, deixando crepitar. Quase nenhum ar sai da boca.', dur: 5, reps: 5, rest: 5, dist: true },
      { t: 'Fry nas cinco vogais', d: 'A, é, i, ó, u num só fôlego, com a crepitação igual em todas.', dur: 6, reps: 4, rest: 5, dist: true },
      { t: 'Fry de boca fechada', d: 'O mesmo rangido em mmm. Procure a vibração nos lábios e na raiz do nariz.', dur: 5, reps: 4, rest: 5, dist: true },
      { t: 'Fry no alto', d: 'Um ê leve, quase de falsete, rangendo. Pequeno e brilhante, como choro de bebê.', dur: 3, reps: 5, rest: 6, dist: true },
      { t: 'Liga e desliga', d: 'Um segundo de fry, um segundo de silêncio. Começa sem estalo e termina sem tranco.', dur: 1, reps: 8, rest: 1, dist: true },
      { t: 'Voz de chamada', d: 'Um Ei firme para a parede oposta, em intensidade média. A mandíbula cai e o pescoço fica quieto.', dur: 2, reps: 4, rest: 6 }
    ] },
    '1B': { foco: 'Achar o false cord', aula: 'aula-false-achar', passos: [
      { t: 'Suspiro quente', d: 'Embace um espelho imaginário com ar quente e lento. Estreite a garganta bem pouco, até aparecer um ruído no alto. Sem voz.', dur: 4, reps: 5, rest: 5 },
      { t: 'Levantar peso', d: 'Finja erguer um móvel pesado, sinta a garganta fechar acima do pomo de adão e solte só um pouco, num som sujo e curto.', dur: 3, reps: 5, rest: 6, dist: true },
      { t: 'Zumbi com sono', d: 'Um ó grave e preguiçoso, de mau humor, deixando sujar. Queixo solto.', dur: 3, reps: 5, rest: 6, dist: true },
      { t: 'Canto de garganta', d: 'Cante um ó grave e confortável. Sem aumentar o volume, incline-se para o som até surgir um segundo ronco por baixo.', dur: 4, reps: 4, rest: 6, dist: true },
      { t: 'Sustentar o melhor ronco', d: 'O caminho que funcionou melhor, por dois segundos, em volume de conversa. Respire pelo nariz entre as repetições.', dur: 2, reps: 5, rest: 6, dist: true },
      { t: 'Nhé-nhé', d: 'Voz de criança implicante, bem estridente e em volume baixo. É o twang.', dur: 4, reps: 4, rest: 4 }
    ] },
    '2A': { foco: 'Fry scream sustentado', aula: 'aula-fry-grito', passos: [
      { t: 'Fry com apoio', d: 'Fry no alto. Sem mudar a garganta, acione a barriga como no sibilo. A crepitação fica mais densa.', dur: 3, reps: 5, rest: 6, dist: true },
      { t: 'Fry com twang', d: 'Junte o nhé implicante com a crepitação. Pequeno e ardido. Depois tire o nh.', dur: 3, reps: 5, rest: 6, dist: true },
      { t: 'Grito em é', d: 'Um é rasgado em volume de conversa firme. Confira: garganta sem sensação nenhuma.', dur: 3, reps: 6, rest: 6, dist: true },
      { t: 'Vogais', d: 'É, a, ó num fôlego, com o mesmo grão. Mantenha o twang no ó.', dur: 6, reps: 4, rest: 8, dist: true },
      { t: 'Ataques', d: 'Ié, ré, qué. Curtos, um por segundo. Sem estalo no início e sem tranco no fim.', dur: 8, reps: 2, rest: 10, dist: true },
      { t: 'Três volumes', d: 'O mesmo grito em volume de conversa, de sala e de chamada, dois segundos em cada. Se apertar, pare no segundo.', dur: 6, reps: 3, rest: 8, dist: true }
    ] },
    '2B': { foco: 'Rugido de false cord sustentado', aula: 'aula-false-rugido', passos: [
      { t: 'Sustentar o ronco', d: 'O seu melhor ronco, por três segundos, em volume de conversa. Tem de sair igual todas as vezes.', dur: 3, reps: 6, rest: 6, dist: true },
      { t: 'Abrir espaço', d: 'Comece um bocejo e pare no meio. Solte o ronco nesse espaço. Ele engorda sem ficar mais forte.', dur: 3, reps: 5, rest: 6, dist: true },
      { t: 'Apoio', d: 'O mesmo ronco com a barriga trabalhando como no sibilo longo. O pescoço não participa.', dur: 4, reps: 5, rest: 8, dist: true },
      { t: 'Dosar a voz por baixo', d: 'Ronco puro, depois deixe entrar aos poucos uma voz falada por baixo, e volte ao ronco.', dur: 6, reps: 4, rest: 8, dist: true },
      { t: 'Vogais', d: 'A, ó, u num fôlego, com o mesmo ronco. Nenhuma vogal muda o esforço.', dur: 6, reps: 4, rest: 8, dist: true },
      { t: 'Latidos', d: 'Rá, curto, um por segundo. Início sem estalo, fim seco. O corte é do ar.', dur: 8, reps: 2, rest: 10, dist: true }
    ] },
    '3A': { foco: 'Graves', aula: 'aula-graves', passos: [
      { t: 'Médio de referência', d: 'O seu grito médio em a, quatro segundos. É o ponto de partida.', dur: 4, reps: 3, rest: 8, dist: true },
      { t: 'Ó de caverna', d: 'Do médio em a, feche a vogal para ó, leve os lábios para a frente e solte a laringe. O som desce um andar.', dur: 4, reps: 5, rest: 8, dist: true },
      { t: 'Trombone', d: 'Ó deslizando para u. Vá até onde o som ainda tem corpo.', dur: 6, reps: 4, rest: 8, dist: true },
      { t: 'Elevador', d: 'Do médio em a ao grave em u, mudando só mandíbula, lábios e língua. O volume fica igual.', dur: 6, reps: 4, rest: 8, dist: true },
      { t: 'Palavras graves', d: 'Sombra, fundo, morro, túmulo, ossos. Uma palavra por repetição, lenta, com as vogais exageradas.', dur: 3, reps: 5, rest: 6, dist: true },
      { t: 'Oitava de baixo', d: 'Cante um ó grave e baixo. Aproxime de leve a sensação de pré-tosse, até o som cair uma oitava com um ronco regular.', dur: 4, reps: 4, rest: 8, dist: true }
    ] },
    '3B': { foco: 'Agudos, em dose pequena', aula: 'aula-agudos', passos: [
      { t: 'Médio de referência', d: 'O seu grito médio em é, quatro segundos.', dur: 4, reps: 3, rest: 8, dist: true },
      { t: 'Gato bravo', d: 'O chiado de um gato ameaçando. Curto, pequeno e agudo, quase só ruído em forma de i.', dur: 2, reps: 5, rest: 8, dist: true },
      { t: 'Nhé rasgado agudo', d: 'O nhé implicante, no alto e rasgado. Tire o nh quando estabilizar.', dur: 2, reps: 5, rest: 8, dist: true },
      { t: 'Sirene rasgada', d: 'Do médio em é até o agudo em i, deslizando só o formato, e de volta.', dur: 5, reps: 4, rest: 10, dist: true },
      { t: 'Gangorra', d: 'Num fôlego, dois segundos de grave em ó e dois de agudo em i.', dur: 5, reps: 4, rest: 10, dist: true },
      { t: 'Coruja', d: 'Um u leve e agudo, limpo, sem peso. Serve para conferir que o falsete continua intacto.', dur: 4, reps: 3, rest: 4 }
    ] },
    '3C': { foco: 'Ritmo e dicção', aula: 'aula-diccao', passos: [
      { t: 'Explosivas faladas', d: 'Quebra, corta, bate, parte. Uma palavra por tempo, falada, sem distorção.', dur: 16, reps: 2, rest: 10, bpm: 90 },
      { t: 'Explosivas em chamada', d: 'As mesmas palavras em voz de chamada, com twang.', dur: 16, reps: 2, rest: 15, bpm: 90 },
      { t: 'Explosivas com distorção', d: 'Agora com o seu grito médio. Uma palavra por tempo.', dur: 16, reps: 2, rest: 15, bpm: 90, dist: true },
      { t: 'Vibrantes', d: 'Ferro range, terra treme, pedra racha. O r é sempre na ponta da língua.', dur: 16, reps: 2, rest: 15, bpm: 90, dist: true },
      { t: 'Nasais abertas', d: 'Chão, não, mão, cão. Vogal aberta longa e nasal curta só no fim.', dur: 16, reps: 2, rest: 15, bpm: 90, dist: true },
      { t: 'Frase longa', d: 'Nada fica de pé quando a terra abre o chão. Gole de ar depois de pé.', dur: 8, reps: 3, rest: 10, dist: true }
    ] },
    '4A': { foco: 'Berro hardcore e thrash', aula: 'aula-hardcore', passos: [
      { t: 'Chamada limpa', d: 'Ei, Ô, Vai. Voz de chamada com twang, intensidade média.', dur: 2, reps: 5, rest: 6 },
      { t: 'Grão por cima', d: 'A mesma chamada, deixando o ronco do false cord sujar o som. A nota continua audível.', dur: 2, reps: 5, rest: 8, dist: true },
      { t: 'Palavras de ordem', d: 'Corre, bate, grita, vai. Uma palavra por tempo, quatro tempos de som e quatro de pausa.', dur: 16, reps: 2, rest: 20, bpm: 100, dist: true },
      { t: 'Frase de dois compassos', d: 'Ninguém aqui vai ficar calado. Gole de ar no fim.', dur: 8, reps: 4, rest: 10, dist: true },
      { t: 'Vogal longa', d: 'Ô, ó, a. Rugido médio com voz falada firme por baixo, quatro segundos.', dur: 4, reps: 5, rest: 8, dist: true },
      { t: 'Comando', d: 'Acorda, levanta, avança. Uma palavra por compasso, sustentando a vogal tônica.', dur: 16, reps: 2, rest: 20, bpm: 96, dist: true },
      { t: 'Thrash rápido', d: 'Quebra-corta, bate-parte, em colcheias, com voz de chamada e pouco grão. A velocidade vem da língua.', dur: 6, reps: 3, rest: 15, bpm: 150, dist: true }
    ] },
    '4B': { foco: 'Deathcore', aula: 'aula-suicide-silence', passos: [
      { t: 'Agudo curto', d: 'O seu agudo em ê, dois segundos.', dur: 2, reps: 5, rest: 10, dist: true },
      { t: 'Grave curto', d: 'O seu gutural em ó, dois segundos.', dur: 2, reps: 5, rest: 8, dist: true },
      { t: 'Gangorra', d: 'Grave, agudo, grave, agudo, num fôlego.', dur: 6, reps: 4, rest: 12, dist: true },
      { t: 'Staccato no bumbo', d: 'Tá-tá-tá-tá em colcheias. Um compasso grave, um compasso agudo.', dur: 16, reps: 2, rest: 20, bpm: 120, dist: true },
      { t: 'Efeito da semana', d: 'Tunnel, goblin ou guincho: só um, o da semana. Curto e em volume baixo.', dur: 3, reps: 5, rest: 8, dist: true },
      { t: 'Carrossel', d: 'Num fôlego: grave em ó, médio em a, agudo em ê. A fonte é a mesma, só o formato muda.', dur: 8, reps: 3, rest: 15, dist: true }
    ] },
    '4C': { foco: 'Resistência e repertório', aula: 'aula-plano', passos: [
      { t: 'Médio de referência', d: 'O seu grito médio, quatro segundos, para conferir o dia.', dur: 4, reps: 3, rest: 8, dist: true },
      { t: 'Bloco de repertório 1', d: 'Um trecho da música que você está estudando, primeiro falado no ritmo e depois com distorção.', dur: 40, reps: 1, rest: 0, dist: true },
      { t: 'Pausa longa', d: 'Um minuto. Água, respiração pelo nariz, ombros soltos.', dur: 60 },
      { t: 'Bloco de repertório 2', d: 'O mesmo trecho, agora inteiro com distorção. Respeite os goles de ar marcados.', dur: 40, reps: 1, rest: 0, dist: true },
      { t: 'Pausa longa', d: 'Um minuto. Confira a voz falada.', dur: 60 },
      { t: 'Bloco de repertório 3', d: 'Um trecho diferente, de outro registro.', dur: 40, reps: 1, rest: 0, dist: true },
      { t: 'Gravação', d: 'Grave no celular o melhor trecho de hoje. Guarde com a data para comparar no fim do mês.', dur: 30 }
    ] }
  };
  const SESSOES = { 1: ['A', 'B'], 2: ['A', 'B'], 3: ['A', 'B', 'C'], 4: ['A', 'B', 'C'] };
  const FASES = { 1: 'Achar', 2: 'Sustentar', 3: 'Estender', 4: 'Aplicar' };
  const SIBILO = { 1: 15, 2: 20, 3: 25, 4: 30 };

  function montar(fase, letra) {
    const tec = TEC[fase + letra];
    return { id: fase + letra, foco: tec.foco, aula: tec.aula,
      blocos: [AQUECE, ar(SIBILO[fase]), { nome: 'Técnica: ' + tec.foco, passos: tec.passos }, SAIDA] };
  }
  const tempo = p => p.dur * (p.reps || 1) + (p.rest || 0) * ((p.reps || 1) - 1);
  return { montar, tempo, SESSOES, FASES };
})();

/* Missões secundárias que somem. Só entram as documentadas pelo GTABase ou pelo Save Garage.
 * somem: { missao } some quando essa missão é feita (ou o capítulo acaba); { fimDoCapitulo } some com o capítulo.
 * incerta: o jogo só a oferece por mensagem ou por pouco tempo, e o save não diz se ela apareceu. Não entra na conta do alerta.
 * semAlerta: a missão que a encerra só abre depois dela, então avisar “X faz sumir” confundiria.
 * grotti-collab e no-paws-clause: o estado vem de lerProvas (saveParser.js), não de registro.
 * semPrazo: pode ser perdida de outro jeito, mas não por avanço da história. */
(function (raiz) {
  'use strict';
  const local = (i) => i && { locationId: i[0], nome: i[1], precisao: i[2] || 'lugar' };
  const P = (id, titulo, capitulo, registros, requer, inicio, somem, comoComeca, oQueFazer, extras = {}) => ({
    id, titulo, tituloPt: null, capitulo, partes: registros.length ? [{ registros, dono: null }] : [], requer, inicio: local(inicio), somem, janela: null, comoComeca, oQueFazer, fonte: 'GTABase', ...extras,
  });
  raiz.RADAR_DADOS = raiz.RADAR_DADOS || {};
  raiz.RADAR_DADOS.perdiveis = [
    P('get-shirleys-rum', "Get Shirley's Rum", 1, [], ['gear-up', 'lab-fees', 'just-a-scratch', 'unwanted-attention'], ['random-event-075', 'Casa da Shirley'], { missao: 'tourist-trap' },
      'Passe na frente da casa da vizinha: ela chama Jason.', 'Compre uma garrafa de rum e leve para Shirley.'),
    P('steal-the-scooter', 'Steal the Scooter', 1, [], ['get-shirleys-rum'], ['random-event-075', 'Casa da Shirley'], { missao: 'tourist-trap' },
      'Shirley chama de novo cerca de um dia depois do rum.', 'Leve a scooter da vizinha Peggy.'),
    P('go-home-and-sleep', 'Go Home and Sleep', 1, [0xdd3cb651], ['feng-shui'], ['safehouse-001', 'Casa do Jason'], { missao: 'coming-home' },
      'Aparece quando você termina de preparar a casa para a volta da Lucia.', 'Durma na cama do Jason até Lucia ligar. Se ela ligar antes, a missão some.', { semAlerta: true, fonte: 'MeowDB' }),
    P('meditate-with-lucia', 'Meditate with Lucia', 1, [], ['down-to-earth'], ['safehouse-001', 'Casa do Jason'], { fimDoCapitulo: 1 },
      'Na manhã seguinte a Down to Earth, fale com Lucia na cozinha. Não há marcador.', 'Siga Lucia até a varanda e aceite meditar.',
      { janela: { de: '06:00', ate: '12:00', exata: false, texto: 'de manhã (aproximado)' } }),
    P('ring-the-bell', 'Ring the Bell!', 1, [], ['day-release'], ['food-and-drink-002', 'The Rusty Anchor'], { missao: 'swamped' },
      'Cal manda mensagem quando Jason vai encontrar Brian para Swamped.', 'Passe no bar antes de encontrar Brian.'),
    P('clock-out', 'Clock Out', 1, [], ['day-release'], null, { fimDoCapitulo: 1 },
      'Aceite a ligação de Lucia no dia seguinte a Day Release. Pode depender de uma relação boa entre os dois.', 'Busque Lucia no trabalho antes das 16:00.',
      { incerta: true, janela: { de: '00:00', ate: '16:00', exata: true, texto: 'antes das 16:00' } }),
    P('this-is-a-free-call-from', 'This Is a Free Call From…', 3, [], [], ['landmark-006', 'Presídio de Hamlet'], { fimDoCapitulo: 5 },
      'Com Lucia, passe perto de Hamlet: Shayna manda mensagem.', 'Busque Shayna no presídio assim que o marcador aparecer.', { incerta: true, capituloInferido: true }),
    P('grotti-collab', '1010 x Grotti Collab', 3, [], ['welcome-to-vice-city'], null, { fimDoCapitulo: 3 },
      'Evento ligado aos murais 1010 de Vice City.', 'Procure os murais no mapa (camada “Murais”) antes de fechar o capítulo 3.', { fonte: 'Save Garage' }),
    P('no-paws-clause', 'No Paws Clause', 3, [0x4e808b50], ['welcome-to-vice-city'], ['nightclub-003', 'Miramar Drive, Crosstown', 'regiao'], { fimDoCapitulo: 5 },
      'Evento secreto, à noite, em Miramar Drive.', 'Siga o evento até o fim sem morrer. Não expira com a história.',
      { semPrazo: true, fonte: 'Save Garage', janela: { de: '20:00', ate: '05:00', exata: false, texto: 'à noite (aproximado)' } }),
    P('race-against-yago', 'Race Against Yago', 3, [], ['bumper-to-bumper'], ['convenience-store-035', 'Salton', 'regiao'], { fimDoCapitulo: 5 },
      'Yago manda mensagem alguns dias depois de Bumper to Bumper. Aparece com ampulheta.', 'Vá ao encontro assim que a mensagem chegar.', { incerta: true, capituloInferido: true }),
    P('pool-day', 'Pool Day', 4, [], ['another-life'], ['safehouse-005', 'Y Hotel, quarto 701'], { missao: 'lawyer-up' },
      'Fale com Lucia na varanda logo depois de Another Life.', 'Desça com ela até a piscina, sem sair do jogo antes.', { semAlerta: true }),
    P('attend-eddie-acostas-party', "Attend Eddie Acosta's Party", 4, [], ['pool-day'], null, { fimDoCapitulo: 4 },
      'Eddie manda o convite por mensagem alguns dias de jogo depois de Pool Day.', 'Vá sozinho à festa em Heathcliff Heights. É golpe: não pague os $50.000. Fuja de moto pelos painéis solares do telhado.', { incerta: true, foraDos100: true }),
    P('bad-driver', 'Bad Driver!', 4, [0x0aabbf63], ['party-hard'], ['city-town-013', 'Bar em Millport', 'regiao'], { missao: 'power-play' },
      'Andrea avisa depois de Party Hard.', 'Entre no bar e vá até os fundos: Felipe tenta fugir.'),
  ];
  // Conferido nas páginas do GTABase: estas não contam para os 100%.
  for (const m of raiz.RADAR_DADOS.perdiveis) if (['get-shirleys-rum', 'steal-the-scooter', 'meditate-with-lucia', 'ring-the-bell', 'pool-day'].includes(m.id)) m.foraDos100 = true;
  // Objetivos perdíveis que o Save Garage achou nos saves, mas cujo nome ninguém descobriu: [id, capítulo].
  raiz.RADAR_DADOS.semNome = [[0x9ddb9029, 2], [0x76e2c2e7, 2], [0x261dff95, 3], [0x7491d8e1, 4], [0xbdac8450, 4]];
  if (typeof module !== 'undefined' && module.exports) module.exports = raiz.RADAR_DADOS;
})(typeof globalThis !== 'undefined' ? globalThis : this);

/* Missões da história. Registros e capítulos: Save Garage (NotHGM, GPL-3.0). Onde começam e o que vem antes: GTABase.com.
 * Posições: Open GTA 6 Map (fbritoferreira, CC BY 4.0), sempre pelo id do local, nunca digitadas à mão.
 * M(id, título, capítulo, partes, requer, início, como começa, o que fazer, extras)
 *   partes: cada parte é uma lista de registros; `dono` é a linha de estatística que também comprova a missão.
 *   início: [id do local, nome mostrado, 'lugar' | 'regiao'] ou null (telefonema, começo automático, lugar desconhecido). */
(function (raiz) {
  'use strict';
  const lista = [], ordem = {};
  const p = (...registros) => ({ registros, dono: registros[0] });
  const com = (dono, ...registros) => ({ registros, dono });
  const local = (i) => i && { locationId: i[0], nome: i[1], precisao: i[2] || 'lugar' };
  function M(id, titulo, capitulo, partes, requer, inicio, comoComeca, oQueFazer, extras = {}) {
    ordem[capitulo] = (ordem[capitulo] || 0) + 1;
    lista.push({ id, titulo, tituloPt: null, capitulo, ordem: ordem[capitulo], opcional: false, partes, requer, inicio: local(inicio), comoComeca, oQueFazer, janela: null, fechaCapitulo: false, fonte: 'GTABase', ...extras });
  }
  const DEDUZIDO = { requerInferido: true };
  const KEY = ['city-town-006', 'Key Lento', 'regiao'], CASA = ['safehouse-001', 'Casa do Jason'], MARINA = ['landmark-002', 'Marina do Brian'];
  const MOTEL = ['safehouse-003', 'Starlet Motel'], APE = ['safehouse-002', 'Apartamento 201, Bayside'], JACK = ['nightclub-003', 'Jack of Hearts'];
  const SALA = ['landmark-026', 'Sala de planejamento, Stockyard', 'regiao'], YHOTEL = ['safehouse-005', 'Y Hotel, quarto 701'], AJAX = ['gym-001', 'Ajax Gym'];
  const TEQ = ['bank-020', 'Tequesta', 'regiao'], CENTRO = ['landmark-012', 'Downtown', 'regiao'], COBERTURA = ['safehouse-006', 'Cobertura, Pegassi Residences'];

  // ---------- Capítulo 1 ----------
  M('prologue', 'Prologue', 1, [p(0x62131f35, 0x98c85f2a)], [], null, 'Começa sozinha com o jogo.', 'Siga as instruções da abertura.');
  M('gone-fishing', 'Gone Fishing', 1, [p(0x03da4607)], ['prologue'], null, 'Começa sozinha depois do prólogo.', 'De barco, siga o avião e passe devagar ao lado de cada pacote para Cal recolher.');
  M('gear-up', 'Gear Up', 1, [com(3425824578, 1555553116, 2874888770)], ['gone-fishing'], ['ammu-nation-006', 'Loja de armas de Key Lento'], 'Vá à loja de armas perto da casa do Jason.', 'Compre a arma longa pedida.');
  M('just-a-scratch', 'Just a Scratch', 1, [com(882676847, 3527723888, 3834417994)], ['gone-fishing'], ['vehicle-mod-shop-006', 'Coastal Auto Care'], 'Leve o carro pessoal do Jason até a oficina.', 'Conserte o carro. Se ele foi destruído, salve e recarregue para ele voltar à casa.');
  M('lab-fees', 'Lab Fees', 1, [p(763175268)], ['gone-fishing'], null, 'Marcada no mapa do jogo. A loja está fechada: ligue para Brian.', 'Entre na loja de lembranças e cobre o aluguel que devem a Brian.', DEDUZIDO);
  M('unwanted-attention', 'Unwanted Attention', 1, [p(1525089684)], ['gone-fishing'], KEY, 'Fale com Cal na praia, no norte de Key Lento.', 'Recupere o pagamento que ficou no carro apreendido em Hamlet.', DEDUZIDO);
  M('pipework', 'Pipework', 1, [p(3360764313)], ['gear-up', 'just-a-scratch', 'lab-fees', 'unwanted-attention'], ['landmark-068', 'Casa da Mandy'], 'Fale com Mandy na frente da casa dela.', 'Resolva a pia entupida para ela pagar o aluguel.');
  M('hey-arnold', 'Hey Arnold!', 1, [p(567295567)], ['pipework'], ['bar-137', 'Bar da piscina, sul de Key Lento', 'regiao'], 'Encontre Brian no bar da piscina, ao sul de Key Lento.', 'Ajude Brian a descobrir por que Arnold parou de atender.', DEDUZIDO);
  M('island-dreams', 'Island Dreams', 1, [p(1635391589)], ['pipework'], ['fence-014', 'Loja Island Dreams (Kenton)'], 'Fale com Kenton na loja dele, perto da praia.', 'Leve o grupo de barco e mergulhe no naufrágio.', DEDUZIDO);
  M('feng-shui', 'Feng Shui', 1, [p(793331796)], ['hey-arnold'], CASA, 'Cal manda mensagem pouco depois de Hey Arnold!. Entre em casa.', 'Sente com Cal e siga o plano dele para arrumar a casa.');
  M('coming-home', 'Coming Home', 1, [com(2539818655, 3852997374, 2123565410)], ['feng-shui'], ['landmark-006', 'Presídio de Hamlet'], 'Lucia liga na manhã seguinte a Feng Shui e liga de novo quando for a hora.', 'Busque Lucia na saída do presídio.');
  M('buck-me', 'Buck Me', 1, [p(123079358)], ['coming-home'], ['bank-006', 'Fleeca, Key Lento'], 'Lucia liga cerca de meio dia depois de Coming Home.', 'Encontre Lucia no banco e abra a conta.');
  M('donnies-drop', "Donnie's Drop", 1, [com(104699535, 9749882, 3937944236)], ['coming-home'], ['city-town-004', 'Pântano a sudoeste de Hamlet', 'regiao'], 'Donnie liga na manhã seguinte a Coming Home. O guia chama esta missão de “Clean Up After Donnie”.', 'Siga o sinal até o ponto de pesca e recupere o pacote.');
  M('down-to-earth', 'Down to Earth', 1, [com(1287179335, 984180265)], ['buck-me', 'donnies-drop'], MARINA, 'Fale com Brian no escritório da marina.', 'Acompanhe Brian e Cal até o barco e faça a entrega.');
  M('clear-skies', 'Clear Skies', 1, [p(4267441815)], ['down-to-earth'], ['city-town-015', 'Southwind', 'regiao'], 'Brian liga depois de Down to Earth. Vá ao hidroavião em Southwind.', 'Ache Brian no bar da rua e faça o serviço com Donnie.');
  M('building-a-life', 'Building a Life', 1, [p(1765024884)], ['clear-skies'], CASA, 'Começa quando Clear Skies termina, na casa do Jason.', 'Ajude Lucia a montar a mesa de centro.');
  M('day-release', 'Day Release', 1, [p(2767286861)], ['down-to-earth'], ['food-and-drink-002', 'The Rusty Anchor'], 'Kat e Mattia ligam depois de Down to Earth.', 'Peça uma bebida no bar e passe o dia com o grupo.');
  M('swamped', 'Swamped', 1, [p(821132866)], ['day-release', 'clear-skies', 'building-a-life'], MARINA, 'Entre na sala dos fundos da marina.', 'Leve Brian de caminhonete ao acampamento dos Kingfishers.');
  M('don-gone', 'Don Gone', 1, [p(280906900)], ['swamped'], ['fence-006', 'Trailer do Donnie'], 'Marcada depois de Swamped.', 'Arrume o trailer e leve a bolsa que está na cama.');
  M('recalibration', 'Recalibration', 1, [p(1107698607)], ['don-gone'], CASA, 'Lucia liga. A missão começa quando você chega em casa.', 'Compre um pacote de cervejas para Cal e passe um tempo com ele.', { tituloPt: 'Recalibrando' });
  M('tourist-trap', 'Tourist Trap', 1, [com(2335553228, 3149655030)], ['recalibration'], KEY, 'Fale com Lucia, que recolhe lixo na praia, no sul de Key Lento.', 'Antes de ir: salve em outro espaço e guarde pelo menos $5.000 em Family Savings. Você perde o dinheiro do bolso e a casa.', { fechaCapitulo: true });
  M('home-sweet-home', 'Home Sweet Home', 1, [p(436584875)], ['tourist-trap'], null, 'Começa sozinha depois de Tourist Trap.', 'Entre na casa e enfrente os invasores.');
  M('discharge-time', 'Discharge Time', 1, [p(4120625770)], ['home-sweet-home'], null, 'Começa sozinha depois de Home Sweet Home.', 'Suba ao segundo andar do hospital seguindo a linha rosa do chão.');

  // ---------- Capítulo 2 ----------
  M('whats-in-the-bag', "What's in the Bag?", 2, [p(1016828852)], [], null, 'Abre o capítulo 2 sozinha, no motel.', 'Acorde no quarto e siga as instruções.');
  M('ambulance-chaser', 'Ambulance Chaser', 2, [{ registros: [], dono: 1128570837 }], ['whats-in-the-bag'], ['safehouse-003', 'Celeiro a leste do Starlet Motel', 'regiao'], 'Marcada assim que você sai do quarto pela primeira vez.', 'Entre no celeiro pela escada dos fundos e chegue à ambulância.', { somem: { missao: 'slam-dunk' } });
  M('just-moved-in', 'Just Moved In', 2, [p(341596963)], ['whats-in-the-bag'], ['convenience-store-064', 'Loja Alpha, em frente ao motel'], 'Atravesse a rua até a loja do posto.', 'Compre os oito itens marcados no minimapa.');
  M('play-nurse', 'Play Nurse', 2, [com(2749770591, 51073933, 3928056475)], ['whats-in-the-bag'], MOTEL, 'Corre em segundo plano o capítulo todo, sem marcador próprio. O guia chama de “Take Care of Jason”.', 'Volte ao quarto no fim de cada dia para ver como Jason está.');
  M('overnight-charges', 'Overnight Charges', 2, [p(3856550733, 2638589893)], ['whats-in-the-bag'], MOTEL, 'Vá à recepção do motel, à esquerda do quarto.', 'Resolva o pagamento do quarto com Linda.');
  M('behind-on-payments', 'Behind on Payments', 2, [com(198875542, 3432781250, 3632148728)], ['overnight-charges'], MOTEL, 'Fica aberta depois de Overnight Charges.', 'Junte $900 e pague Linda na recepção.');
  M('girls-trip', "Girls' Trip", 2, [p(2160409261)], ['overnight-charges', 'just-moved-in'], MOTEL, 'Uma área de busca aparece no motel. Fale com Zach.', 'Procure Vicki no quarto 10.');
  M('moses', 'Moses', 2, [p(1804783802)], ['girls-trip'], ['fence-007', 'Garagem do Moses'], 'Leve qualquer carro à garagem dele.', 'Um carro sem rastreador encurta a missão.');
  M('daily-driver', 'Daily Driver', 2, [{ registros: [], dono: 3166114512 }], ['moses'], null, 'Moses manda a foto do carro pouco depois da missão dele.', "Ache o Canis Crawler '82 branco no centro da área de busca e leve a Moses.");
  M('slam-dunk', 'Slam Dunk', 2, [p(2447732397)], ['girls-trip', 'moses'], ['fence-008', 'Trailer do Dunk'], 'Dunk liga alguns dias depois de Girls’ Trip. Fazer as outras missões ajuda a passar o tempo.', 'Siga Dunk e espere Doctor Bill aparecer. Ao começar esta, Ambulance Chaser some.');
  M('breakfast-run', 'Breakfast Run', 2, [p(2604845360)], ['slam-dunk'], MOTEL, 'Espere cerca de meio dia pela ligação do Jason e volte ao quarto.', 'Vá com Lucia ao Hank’s Waffles.');
  M('coffee-break', 'Coffee Break', 2, [p(747786669)], ['breakfast-run'], MOTEL, 'Começa logo depois de Breakfast Run.', 'Vá com Lucia até a cozinha, no canto sul do motel.');
  M('afternoon-delight', 'Afternoon Delight', 2, [p(4160404736)], ['coffee-break'], null, 'Vicki liga algum tempo depois de Coffee Break.', 'Entre com Lucia no clube em que Vicki trabalha.');
  M('checking-out', 'Checking Out', 2, [com(170860792, 599754616, 3774190964)], ['afternoon-delight'], MOTEL, 'Junte $15.000 e termine as outras principais. A ligação marca o motel; use a porta do banheiro.', 'Antes de ir: pegue as duas cartas colecionáveis do quarto e salve em outro espaço. O motel deixa de ser sua casa.', { fechaCapitulo: true });
  M('thrillbillies', 'Thrillbillies', 2, [p(0x03cdad54)], ['coffee-break'], ['landmark-022', 'Thrillbilly Mud Club'], 'Wyman fala do lugar durante Coffee Break.', 'Compre roupa para os dois na loja da entrada e dispute as corridas de terra.', { opcional: true });
  M('twist-wrist', 'Twist Wrist, Smash, Grab', 2, [p(0x94e786df)], ['thrillbillies'], ['city-town-008', 'Port Gellhorn', 'regiao'], 'Billy manda mensagem algumas horas depois de Thrillbillies.', 'Espere no banco marcado e faça o assalto de moto com Billy.', { opcional: true });

  // ---------- Capítulo 3 ----------
  M('welcome-to-vice-city', 'Welcome to Vice City', 3, [p(1145404032)], [], JACK, 'Abre o capítulo 3 sozinha.', 'Dirija até o Jack of Hearts e encontre Dre’Quan.', { tituloPt: 'Boas-vindas a Vice City' });
  M('dealers-choice', "Dealer's Choice", 3, [p(3521374014)], ['welcome-to-vice-city'], JACK, 'Volte ao Jack of Hearts e suba até o estúdio.', 'Espere Dre’Quan terminar de gravar e fale com ele.');
  M('meet-the-heders', 'Meet the Heders', 3, [p(3062680556)], ['dealers-choice'], APE, 'Brian chama um ou dois dias depois de Dealer’s Choice. Use a sacola de roupas no quarto.', 'Leve Lucia ao jantar. Pedir o prato que ela quer melhora a relação.');
  M('dubious-provenance', 'Dubious Provenance', 3, [com(1543558544, 986732076), p(4051636857), p(2927138575, 3730525887)], ['meet-the-heders'], APE, 'Use a bolsa no armário do apartamento.', 'Vá ao antiquário em Capri. A missão tem três partes no save.', { ...DEDUZIDO, tituloPt: 'Procedência duvidosa' });
  M('mami-knows-best', 'Mami Knows Best', 3, [p(118703441)], ['dealers-choice'], ['bank-010', 'Peacock Bay', 'regiao'], 'Com Lucia, encontre Mia em Peacock Bay.', 'Vá com Mia ver o imóvel em Hamlet.', DEDUZIDO);
  M('south-leonida-real-estate', 'South Leonida Real Estate', 3, [p(44212037)], ['mami-knows-best'], ['city-town-004', 'Escritório da Mia, Hamlet', 'regiao'], 'Mia chama de novo depois de alguns dias. Leia o bilhete na porta do escritório.', 'Encontre Mia na casa à venda.');
  M('tyrone', 'Tyrone', 3, [p(1327718121)], ['dealers-choice'], ['fence-012', 'Apartamento do Tyrone'], 'Tyrone chama algum tempo depois de Dealer’s Choice. Só com Jason.', 'Bata na porta do apartamento dele.');
  M('here-kitty-kitty', 'Here, Kitty Kitty', 3, [p(76631693)], ['tyrone', 'dubious-provenance#1'], ['hospital-003', 'Rockridge', 'regiao'], 'Tyrone passa o serviço e Dook manda o endereço.', 'Vá à casa de Charles, em Rockridge.');
  M('car-service', 'Car Service', 3, [p(0x2be94893)], ['meet-the-heders'], ['convenience-store-035', 'Salton', 'regiao'], 'Raul manda mensagem cerca de um dia depois de Meet the Heders.', 'Pegue a pistola com silenciador no porta-malas e roube o carro.');
  M('top-billing', 'Top Billing', 3, [p(0xff79e6ec)], ['car-service'], JACK, 'Dre’Quan convida depois de Car Service.', 'Encontre Dre’Quan nos bastidores.');
  M('boobie-time', 'Boobie Time', 3, [p(0xce6ef82c)], ['dubious-provenance#1'], JACK, 'Com Jason, vá ao Jack of Hearts depois da primeira parte de Dubious Provenance.', 'Seja o motorista de Boobie.');
  M('first-impressions', 'First Impressions', 3, [p(0xe0b68a56)], ['car-service'], ['public-transport-045', 'Garagem em Waxman Island', 'regiao'], 'Raul pede para buscar um carro. Leve Jason e Lucia.', 'Digite 2404 no painel da garagem.', { tituloPt: 'Primeiras impressões' });
  M('caught-slipping', 'Caught Slipping', 3, [p(0x5c5386eb)], ['boobie-time', 'first-impressions'], APE, 'Começa sozinha quando você tenta entrar no apartamento.', 'Persiga os ladrões pela obra ao lado.');
  M('crosstown-traffic', 'Crosstown Traffic', 3, [com(0x8c6fadd2, 0xd30cf4ae, 0x8d56c37d)], ['car-service'], ['bar-040', 'Courtyard Bar'], 'Raul liga. Lucia começa no Courtyard Bar; Jason, no estaleiro de La Perle.', 'Siga os barcos pela margem do rio.');
  M('credit-check', 'Credit Check', 3, [p(0x75c603d9)], ['crosstown-traffic'], SALA, 'Raul liga. Leve Jason e Lucia ao marcador perto da Vice Vinyl.', 'Escolha as máscaras e pegue o bloqueador em cima da mesa.');
  M('sinfrontera-national-bank', 'Sinfrontera National Bank', 3, [p(0x1fb50a82)], ['credit-check'], TEQ, 'Raul liga depois de Credit Check.', 'Entre no banco pela porta da frente.');
  M('security-expert', 'Security Expert', 3, [p(0x5288aa0f)], ['sinfrontera-national-bank'], null, 'Começa logo depois de Sinfrontera National Bank.', 'Passe devagar na frente da casa e estacione onde Jason disser.');
  M('ride-or-die', 'Ride or Die', 3, [p(0x73bfc775)], ['credit-check'], JACK, 'Dre’Quan manda mensagem cerca de um dia depois de Credit Check. Só com Jason.', 'Espere na mureta do lado de fora do clube.');
  M('company-property', 'Company Property', 3, [p(0xee41dcf6)], ['security-expert'], ['bar-012', "Skeeter's"], 'Encontre Brian no bar.', 'Siga Brian e receba a entrega de armas.');
  M('the-missing-link', 'The Missing Link', 3, [p(0xb9f57af0)], ['company-property'], ['city-town-007', 'Watson Bay', 'regiao'], 'Só com Lucia, vá ao Sloppy Molly’s, em Watson Bay.', 'Troque de roupa e siga Andrea.');
  M('safe-word', 'Safe Word', 3, [p(0x2b2ca2c9)], ['company-property'], SALA, 'Fale com Nicole na base de Raul.', 'Vá à mansão e treine com o cofre menor.', { tituloPt: 'Palavra de segurança' });
  M('cooties', 'Cooties', 3, [p(0xb5c5cbea)], ['ride-or-die'], ['nightclub-003', 'Crosstown', 'regiao'], 'Dre’Quan liga uns dois dias depois de Ride or Die.', 'Vá à gravação do clipe.');
  M('hidden-charges', 'Hidden Charges', 3, [p(0x6bf5fc36)], ['company-property', 'cooties'], SALA, 'Karim liga quando quase todas as principais estão feitas.', 'Ouça o plano e coloque as cargas.');
  M('bricked-up', 'Bricked Up', 3, [p(0xef2899ea)], ['hidden-charges', 'caught-slipping', 'here-kitty-kitty'], APE, 'Boobie chama quando as outras principais acabam. Volte ao apartamento.', 'Faça a cobrança para Boobie.');
  M('the-cartel-heist', 'The Cartel Heist', 3, [p(0xe9816d77)], ['hidden-charges', 'bricked-up', 'safe-word', 'the-missing-link'], SALA, 'Raul chama quando o resto do capítulo 3 está feito.', 'Salve em outro espaço e termine o que quiser do capítulo antes de ir.', { fechaCapitulo: true, inferido: true });
  M('spin-on-this', 'Spin on This', 3, [p(0x11609837)], ['here-kitty-kitty'], null, 'Lugar ainda sem confirmação no guia; siga o marcador do jogo.', 'O save só confirma quando ela termina.', { ...DEDUZIDO, opcional: true });

  // ---------- Capítulo 4 ----------
  M('ocean-beach', 'Ocean Beach', 4, [p(0x2625203a, 0x32367abd)], [], APE, 'Volte ao apartamento de Bayside.', 'Junte as coisas e deixe o apartamento.');
  M('another-life', 'Another Life', 4, [p(0x0044803f)], ['ocean-beach'], null, 'Começa logo depois de Ocean Beach.', 'Atenda o telefone em cima da mesa.');
  M('dubious-provenance-2', 'Dubious Provenance (conclusão)', 4, [p(0xc90e04b5)], ['another-life'], null, 'Continuação da missão do capítulo 3; siga o marcador do jogo.', 'Recupere a peça.', { ...DEDUZIDO, tituloPt: 'Procedência duvidosa (conclusão)' });
  M('company-cars', 'Company Cars', 4, [p(0x641c4974)], ['another-life'], YHOTEL, 'Fale com Santino no saguão do hotel, mesmo que o mapa mostre um cadeado.', 'Escolha os carros novos.');
  M('lawyer-up', 'Lawyer Up', 4, [p(0x41183694)], ['another-life'], CENTRO, 'Valentina liga depois do dia na piscina.', 'Vá ao escritório de Abe, em Downtown.');
  M('party-hard', 'Party Hard', 4, [p(0xf8869e20)], ['lawyer-up'], ['landmark-011', 'Aeroporto (VCIA)'], 'Encontre Valentina no aeroporto.', 'Leve Andrés em segurança até a inauguração.');
  M('heavy-lifting', 'Heavy Lifting', 4, [p(0xc78679a8)], ['lawyer-up'], null, 'Raul chama pouco depois de Lawyer Up.', 'Vá ao depósito, suba de elevador e pegue o disco no armário.');
  M('photo-shoot', 'Photo/Shoot', 4, [p(0xb8033a30)], ['party-hard'], TEQ, 'Dre’Quan chama depois de Party Hard.', 'Suba com ele ao terraço do prédio marcado.');
  M('making-gainz', 'Making Gainz', 4, [p(0x5184743f)], ['heavy-lifting'], SALA, 'Raul chama Lucia uns dois dias depois de Heavy Lifting. Vá só com ela.', 'Daqui em diante, Jason e Lucia não podem ser vistos juntos por um tempo.');
  M('blood-sweat-and-gear', 'Blood Sweat and Gear', 4, [p(0x489055b6)], ['making-gainz'], YHOTEL, 'Começa quando você troca para Lucia, depois de Making Gainz.', 'Compre a roupa e treine com o grupo.');
  M('amateur-hour', 'Amateur Hour', 4, [p(0x6fb30a0f)], ['blood-sweat-and-gear'], AJAX, 'Com Lucia, volte à academia depois do primeiro treino com o grupo.', 'Fale com Francisco e ajude na cobrança.');
  M('cash-injections', 'Cash Injections', 4, [p(0x1b5b1c56)], ['amateur-hour'], ['gym-002', 'Academia ao ar livre, Ocean Beach'], 'Com Lucia, ligue para Nate ou espere cerca de um dia até ele ligar.', 'Encontre Nate na academia da praia.');
  M('too-much-baggage', 'Too Much Baggage', 4, [p(0xc9bb6db9)], ['making-gainz'], ['landmark-011', 'Aeroporto (VCIA)'], 'Marcada depois de Making Gainz, com Jason.', 'Passe pelo guarda, estacione e encontre Andrea no escritório.');
  M('dirty-work', 'Dirty Work', 4, [p(0x6f300b0f)], ['too-much-baggage', 'cash-injections'], SALA, 'Vá à sala de planejamento com Jason ou Lucia.', 'Siga o plano de Andrea para ganhar a confiança de Raina.');
  M('watch-it', 'Watch It', 4, [p(0xd39f75a7)], ['making-gainz'], null, 'Dre’Quan marca a loja depois de Making Gainz.', 'Espere Dre’Quan no andar de cima e siga com ele.');
  M('adventures-in-babysitting', 'Adventures in Babysitting', 4, [p(0x87ea06e1)], ['making-gainz'], ['nightclub-005', 'Starfish Island, perto do The Vault', 'regiao'], 'Jason é chamado algum tempo depois de Making Gainz.', 'Vá à casa de Andrés e depois ao The Vault.');
  M('fresh-evidence', 'Fresh Evidence', 4, [p(0x71431e6f)], ['watch-it', 'adventures-in-babysitting'], JACK, 'Dre’Quan liga para Jason.', 'Diga que está pronto e siga Dre’Quan até o beco.');
  M('childs-play', "Child's Play", 4, [p(0x766ee092)], ['fresh-evidence'], ['landmark-012', 'Sede da Megamundo'], 'Andrés liga depois de Fresh Evidence. O relógio no mapa não é prazo de verdade.', 'Ajude Andrés a trazer Rafa de volta.', { tituloPt: 'Brincadeira de criança' });
  M('power-play', 'Power Play', 4, [p(0x404ec96f)], ['childs-play'], ['convenience-store-035', 'Base de Kordell, Salton', 'regiao'], 'Com Lucia, vá à base de Kordell.', 'Ao começar esta, Bad Driver! some.');
  M('headliners', 'Headliners', 4, [p(0x125aa80e)], ['power-play'], ['bar-144', 'Club VYB'], 'Encontre Dre’Quan perto da entrada do clube.', 'No fim, escolha ficar: a pistola única de DWNPLY está no depósito e não volta depois.', DEDUZIDO);
  M('close-surveillance', 'Close Surveillance', 4, [p(0x0a980553)], ['power-play'], ['gym-002', 'Estacionamento em Ocean Beach', 'regiao'], 'Com Jason, suba ao último andar do estacionamento marcado.', 'Encontre Karim na van e siga os suspeitos.');
  M('delivery-method', 'Delivery Method', 4, [p(0x3d819159)], ['power-play'], SALA, 'Com Jason, encontre Andrea na sala de planejamento.', 'Prepare a entrada de Lucia no aeroporto.');
  M('team-building', 'Team Building', 4, [p(0xe3b184f3)], ['power-play'], AJAX, 'Kordell chama Lucia.', 'Fale com ele e entre no carro, no beco.');
  M('fully-catered', 'Fully Catered', 4, [com(0x58fb9d4b, 0xaf46f8c6)], ['power-play'], null, 'Siga o marcador do jogo até a empresa de comida de avião.', 'Entre pelo lado direito, passe pelo telhado e leve um dos caminhões.', DEDUZIDO);
  M('vcia-takedown', 'VCIA Takedown', 4, [com(0x37108ffc, 0x360a9f27)], ['making-gainz', 'too-much-baggage', 'amateur-hour', 'cash-injections', 'dirty-work', 'adventures-in-babysitting', 'power-play', 'close-surveillance', 'delivery-method', 'team-building', 'fully-catered', 'headliners'], SALA, 'Abre quando todos os preparativos estão feitos.', 'Pegue a metralhadora única de Francisco ao lado do caminhão; ela não volta depois.');
  M('sunset', 'Sunset', 4, [p(0x10a6af1b)], ['vcia-takedown'], YHOTEL, 'Valentina liga para Lucia algum tempo depois de VCIA Takedown.', 'Termine o que quiser antes: ela leva a história ao capítulo 5.', { fechaCapitulo: true });
  M('starting-from-zero', 'Starting From Zero', 4, [p(0x34a82283)], ['sunset'], null, 'Começa logo depois de Sunset.', 'Dirija sem chamar a polícia até o ponto de encontro.');

  // ---------- Capítulo 5 (textos curtos de propósito) ----------
  M('bird-in-the-hand', 'Bird in the Hand', 5, [p(0x5f04e6e1)], [], COBERTURA, 'Abre o capítulo 5 sozinha.', 'Troque de roupa e desça até a academia.');
  M('taking-liberties', 'Taking Liberties', 5, [p(0x74367573)], ['bird-in-the-hand'], COBERTURA, 'Vá à sala marcada ao lado da academia.', 'Encontre Giorgio.', DEDUZIDO);
  M('vc-baby', 'VC Baby', 5, [p(0xdd0de1f0)], ['taking-liberties'], null, 'Siga o marcador do jogo.', 'Ajude Mattia; a escolha é sua.', DEDUZIDO);
  M('doggie-bag', 'Doggie Bag', 5, [p(0x58ca4532)], ['vc-baby'], ['landmark-009', 'Porto de Vice City', 'regiao'], 'Com Lucia, do lado de fora do navio.', 'Entre pela garagem sem ser vista.', DEDUZIDO);
  M('operation-savage-glory', 'Operation Savage Glory', 5, [p(0x050f6e37)], ['doggie-bag'], COBERTURA, 'Encontre Vinny no andar de cima.', 'Repasse o plano e siga as instruções.', DEDUZIDO);
  M('honest-abe', 'Honest Abe', 5, [p(0xb55619a6)], ['operation-savage-glory'], CENTRO, 'Vá ao escritório de Abe, em Downtown.', 'É só uma conversa. Depois dela o mundo fica livre.', DEDUZIDO);
  M('protective-custody', 'Protective Custody', 5, [p(0x7acf21d1)], ['honest-abe'], CENTRO, 'Volte ao escritório de Abe. O jogo pergunta se você está pronto; “adiar” mantém o mundo livre.', 'Leve $150.000 no BuckMe e salve em outro espaço. Daqui vai direto até o fim da história.', { fechaCapitulo: true });
  M('the-end-of-the-road', 'The End of the Road', 5, [com(0x070c0c9b, 0x9530ab91, 0x96f9a142, 0x9fd04b65)], ['protective-custody'], MARINA, 'Começa depois de Protective Custody.', 'Pegue todas as armas antes de sair.');
  M('delivery-day', 'Delivery Day', 5, [p(0x69804b7d)], [], null, 'Lugar ainda sem confirmação no guia; siga o marcador do jogo.', 'O save só confirma quando ela termina.', { ...DEDUZIDO, opcional: true, soComMarcador: true });

  raiz.RADAR_DADOS = raiz.RADAR_DADOS || {};
  raiz.RADAR_DADOS.missoes = lista;
  raiz.RADAR_DADOS.capitulos = [
    { n: 1, titulo: 'Just Like Paradise' }, { n: 2, titulo: 'Paradise Lost' }, { n: 3, titulo: 'Tits, Ass, Drug Money' },
    { n: 4, titulo: 'Vice City, Baby' }, { n: 5, titulo: 'Top of the World, Ma' },
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = raiz.RADAR_DADOS;
})(typeof globalThis !== 'undefined' ? globalThis : this);

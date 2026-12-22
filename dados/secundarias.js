/* Secundárias que não expiram. Títulos e registros: Save Garage. Lugares e capítulo de liberação: Open GTA 6 Map. Condições: GTABase.
 * ate: fazia parte de um momento da história que já pode ter passado; depois dele fica como "sem registro", nunca como pendente.
 * provadaPor: etapa sem registro; conta como feita quando a missão indicada (a seguinte da fila) está feita.
 * soComMarcador: não há guia de como libera; só aparece como disponível se o save tiver o marcador dela no mapa. */
(function (raiz) {
  'use strict';
  const local = (i) => i && { locationId: i[0], nome: i[1], precisao: i[2] || 'lugar' };
  const NOITE = { de: '20:00', ate: '05:00', exata: false, texto: 'à noite (aproximado)' };
  const TARDE = { de: '23:00', ate: '04:00', exata: false, texto: 'tarde da noite (aproximado)' };
  const S = (id, titulo, capitulo, registros, requer, inicio, comoComeca, oQueFazer, extras = {}) => ({
    id, titulo, tituloPt: null, capitulo, partes: registros.length ? [{ registros, dono: null }] : [], requer, inicio: local(inicio), janela: null, comoComeca, oQueFazer, fonte: 'GTABase', ...extras,
  });
  const X = (id, titulo, capitulo, registros) => S(id, titulo, capitulo, registros, [], null, 'Condição ainda sem guia. Vale o marcador que aparecer no mapa do jogo.', 'O save confirma quando ela termina.', { soComMarcador: true, capituloInferido: true, fonte: 'Save Garage' });
  const PAPA = { pessoa: 'Papa Audacity', fonte: 'gta.guide e ViceCity Pedia' };
  const MAPA = { fonte: 'Open GTA 6 Map' };
  raiz.RADAR_DADOS = raiz.RADAR_DADOS || {};
  raiz.RADAR_DADOS.secundarias = [
    // Capítulo 1
    S('pick-up-groceries', 'Pick Up Groceries', 1, [0x30d513e9], ['feng-shui'], ['convenience-store-002', '247, Key Lento', 'regiao'], 'Marcada enquanto Lucia não volta para casa.', 'Pegue três produtos destacados em rosa.', { ate: 'coming-home' }),
    S('if-the-clothes-fit', 'If the Clothes Fit', 1, [0xe77dd015], ['feng-shui'], ['bar-013', "Manatee's Rest"], 'Andy liga algum tempo depois de Feng Shui.', 'Busque as roupas de Lucia no bar.', { ate: 'coming-home' }),
    S('keepsake', 'Keepsake', 1, [0x64957eea], ['feng-shui'], ['city-town-006', "The Siren's Chest, sul de Key Lento", 'regiao'], 'Joalheria no sul de Key Lento.', 'Compre um colar para Lucia.', { ate: 'coming-home' }),
    S('flowers-for-a-lady', 'Flowers For a Lady', 1, [0xf51ef13e], ['feng-shui'], ['city-town-006', 'Banca de flores, sul de Key Lento', 'regiao'], 'Fale com o vendedor da banca marcada.', 'Compre flores; as rosas custam $25.', { ate: 'coming-home' }),
    S('get-the-chop', 'Get the Chop', 1, [0x55224cae], ['feng-shui'], ['haircut-004', 'Barnacle Beauties'], 'Entre no salão.', 'Pague por qualquer corte novo.', { ate: 'coming-home' }),
    S('catch-a-bigger-fish', 'Catch a Bigger Fish', 1, [], ['feng-shui'], null, 'Cal manda o desafio por mensagem.', 'Pesque um peixe-papagaio com mais de 2 lb no ponto marcado em Gambit Bay.'),
    S('recover-stashed-cocaine', 'Recover Stashed Cocaine', 1, [0xb2ad7e36], ['swamped'], ['hidden-package-118', 'Barco afundado do Donnie'], 'Brian comenta sobre o barco afundado.', 'Vá de barco até a área e mergulhe até a escotilha de trás.'),
    S('find-the-lost-drugs', 'Find the Lost Drugs', 1, [0x79e44764], ['down-to-earth'], null, 'Uma ligação depois de Down to Earth abre quatro áreas no pântano.', 'Siga o bipe e a luz amarela dos pacotes e venda a um receptador.'),
    S('skunk-apeology-101', 'Skunk Apeology 101', 1, [0xcc35fe30], [], ['side-mission-040', "Cartaz do Kirk, Skeeter's"], 'Leia o cartaz no bar e ligue para Kirk.', 'Encontre Kirk à noite, na caminhonete perto do rio Pelican.', { ...MAPA, pessoa: 'Kirk', janela: NOITE }),
    S('tree-effigies', 'Search for Tree Effigies', 1, [], ['skunk-apeology-101'], ['random-event-055', 'Uma das efígies', 'regiao'], 'Kirk manda mensagem depois de Skunk Apeology 101.', 'Encontre e olhe de perto três das nove efígies nas árvores.', { pessoa: 'Kirk', fonte: 'Sherafy', provadaPor: 'advanced-skunk-apeonomics' }),
    S('advanced-skunk-apeonomics', 'Advanced Skunk Apeonomics', 4, [0xcb69e1a3], ['tree-effigies'], ['unique-weapon-073', 'Perto do lago Cottonmouth', 'regiao'], 'Kirk manda mensagem dias depois das efígies, com a história mais avançada.', 'Vá à noite, com o mesmo personagem das outras, e cace o Mr. Mangrove do helicóptero.', { pessoa: 'Kirk', fonte: 'Sherafy e AllThings.How', capituloInferido: true, janela: NOITE }),
    X('treasure-hunter-rivals', 'Treasure Hunter - Rivals', 1, [0x8286bde8]),
    // Capítulo 2
    S('how-do-i-look', 'How Do I Look?', 2, [], ['whats-in-the-bag'], ['clothing-070', 'Bargain World'], 'Vá à loja de roupas no sul de Port Gellhorn.', 'Compre uma parte de cima e uma calça ou bermuda.', { ate: 'checking-out' }),
    S('new-look', 'New Look', 2, [], ['whats-in-the-bag'], ['haircut-017', 'Pearl House Hair Salon'], 'Entre no salão de Port Gellhorn.', 'Compre qualquer penteado.', { ate: 'checking-out' }),
    S('pick-up-a-gun', 'Pick Up a Gun', 2, [], ['girls-trip'], ['city-town-008', 'Ammu-Nation, Port Gellhorn', 'regiao'], 'Marcada depois de Girls’ Trip.', 'Compre uma arma ou pegue uma sua no armário verde.', { ate: 'checking-out' }),
    S('impounded-vehicle', 'Impounded Vehicle', 2, [], ['breakfast-run'], ['police-station-018', 'Pátio de apreensão, Port Gellhorn'], 'O carro de Lucia é apreendido depois de Breakfast Run.', 'Atravesse a cerca, leve o carro e despiste a polícia.', { ate: 'checking-out' }),
    S('hit-avery-pawn', 'Hit Avery Pawn', 2, [], ['coffee-break'], ['city-town-008', 'Loja de penhores, Port Gellhorn', 'regiao'], 'Um dos quatro serviços marcados depois de Coffee Break.', 'Ameace os funcionários e esvazie as vitrines.', { ate: 'checking-out' }),
    S('hit-kingpin-bowling', 'Hit Kingpin Bowling', 2, [], ['coffee-break'], null, 'Um dos quatro serviços marcados depois de Coffee Break.', 'Chame seu parceiro e leve cura: o lugar é cheio de inimigos.', { ate: 'checking-out' }),
    S('defeat-satan', 'Defeat Satan', 2, [], [], ['side-mission-039', 'Casa Circles of Hell'], 'Tarde da noite, quando a garagem da casa está aberta.', 'Entre na festa dos dois metaleiros.', { ...MAPA, janela: TARDE }),
    S('aerial-application', 'Aerial Application', 2, [0x45376922, 0xb032b1ad, 0x82c3e446], [], ['side-mission-041', 'Cartaz do Kyle, Starlet Motel'], 'Leia o anúncio ao lado da recepção do motel e ligue para Kyle.', 'Aceite o serviço de pulverizar a plantação da fazenda McKittrick.', MAPA),
    S('missing-tourists', "Gellhorn's Missing Tourists", 2, [], [], ['side-mission-042', 'Cartaz na sala da Linda, Starlet Motel'], 'Inspecione o cartaz de desaparecidos.', 'O número de denúncias entra nos seus contatos.', MAPA),
    S('ufo-abduction', 'UFO Abduction', 2, [], [], ['side-mission-043', 'Carro abandonado'], 'Ache o carro de portas abertas na beira da estrada.', 'Siga a trilha de roupas até a mata.', MAPA),
    S('manhunt', 'Manhunt', 2, [], [], ['side-mission-044', 'Mulher com um sofá'], 'Ajude a mulher com o sofá. Há outro ponto em Hamlet.', 'Salve antes: você é sequestrado.', MAPA),
    S('the-final-flush', 'The Final Flush', 2, [0xd4f31cf4], [], ['side-mission-046', 'Cartaz #NoFlushers'], 'Escaneie um cartaz #NoFlushers com o WAiNK.', 'Espere a mensagem do movimento.', { ...MAPA, capituloInferido: true }),
    // Capítulo 3
    S('steal-the-zorrusso', 'Steal the Zorrusso for Randy', 3, [], ['crosstown-traffic'], ['city-town-002', 'Hathaway Apartments, Ocean Beach', 'regiao'], 'Randy pede depois de Crosstown Traffic.', 'Pule o muro da garagem e leve o carro.'),
    S('yasmanis-jewelry-jobs', "Yasmani's Jewelry Jobs", 3, [], ['boobie-time'], ['fence-013', 'Loja do Yasmani'], 'Yasmani chama depois de Boobie Time.', 'Entregue a primeira peça logo: ele dá a Snap Gun, que abre portas sem alarme.'),
    S('sisters-of-the-sea', 'Sisters of the Sea', 3, [0xdfdfe85f], [], ['strangers-011', 'Oceanário de Vice City'], 'Fale com o protesto na frente do Oceanário.', 'Espere a mensagem de Rosebud.', MAPA),
    S('president-russos-bunkers', "President Russo's Bunkers", 3, [], [], ['strangers-012', 'Memorial Friends of Freedom'], 'Fale com o senhor no memorial.', 'Siga as pistas dos abrigos.', MAPA),
    X('bumper-to-bumper', 'Bumper to Bumper', 3, [0x3d8b5d44]), X('join-a-street-race', 'Join a Street Race', 3, [0x47dc640a]),
    X('mall-rats', 'Mall Rats', 3, [0x845ad609]), X('explore-capri-together', 'Explore Capri Together', 3, [0x8cfa0575]),
    X('veteran-hunted', 'Veteran Hunted', 3, [0xa3bc7019]), X('hazardous-materials', 'Hazardous Materials', 3, [0x8037df2a]),
    X('buddy', 'Buddy...?', 3, [0xd1d619dd]),
    X('non-disclosure-agreement', 'Non-Disclosure Agreement', 3, [0xc9b60901]), X('join-lucia-at-the-gym', 'Join Lucia at the Gym', 3, [0x2227ebc8]),
    X('help-lucia-old-hotel', 'Help Lucia at the Old Hotel', 3, [0x5e0d9ae1]),
    // Capítulo 4
    S('its-a-date', "It's a Date!", 4, [0xff9d7107], ['heavy-lifting'], ['bar-040', 'Courtyard Bar'], 'Marcada logo depois de Heavy Lifting.', 'Vá com Jason e Lucia juntos.'),
    S('thats-where-the-money-is', "That's Where The Money Is...", 4, [0x56fa677a], ['vcia-takedown'], ['cafe-takeout-089', 'Café Orquídea'], 'Yasmani passa a dica depois de VCIA Takedown.', 'Sente perto da janela e espere o carro-forte.'),
    X('brother-to-brother', 'Brother to Brother', 4, [0x028f9e1c]), X('last-mile-torch', 'The Last Mile: Passing the Torch', 4, [0x4ac3eb03]),
    // Papa Audacity: seis missões em fila, a partir do capítulo 3. O save só registra da terceira em diante.
    S('the-unknown-stuntman', 'The Unknown Stuntman', 3, [], ['caught-slipping'], ['random-event-091', 'Parque no sul de Ocean Beach'], 'Leia o cartaz da AudaCity no quadro do saguão do Bayside Apartments; depois disso aparece um “?” no mapa.', 'Conserte o cilindro na ponta da rampa, acenda o pavio da moto e, com o engenheiro, escolha “Give Details”.', { ...PAPA, provadaPor: 'quit-your-job' }),
    S('trial-by-tire', 'Trial by Tire', 3, [], ['the-unknown-stuntman'], ['food-and-drink-003', 'Garagem em La Perle', 'regiao'], 'Papa Audacity chama alguns dias de jogo depois. Use o mesmo personagem da primeira.', 'Faça o percurso de moto sem bater nas caixas e, no telhado, passe do multiplicador x50.', { ...PAPA, provadaPor: 'quit-your-job' }),
    S('quit-your-job', 'Quit Your Job, Sell Your House', 3, [0x512baeb5], ['trial-by-tire'], ['marina-009', 'Condomínio em Peacock Bay', 'regiao'], 'Papa Audacity chama alguns dias depois. Precisa de Jason e Lucia juntos.', 'Pegue o helicóptero no telhado, salte atrás dele no estádio, filme o pulo e leve-o ao hospital. Você fica com a Sandking da AudaCity.', PAPA),
    S('audacity-stunts', 'AudaCity Stunts', 3, [], ['quit-your-job'], null, 'Cinco rampas aparecem no mapa; as duas últimas chegam depois delas.', 'Faça as sete manobras.', { ...PAPA, partes: [{ registros: [0x07acfa38], dono: null }, { registros: [0xdaf120c1], dono: null }] }),
    S('catching-a-whale', 'Catching a Whale', 3, [0x612225c1], ['audacity-stunts'], ['public-transport-018', 'Aeródromo de Sundown, Waning Sands'], 'Papa Audacity chama depois das manobras.', 'Voe com ele pela rota marcada e salte de paraquedas no iate.', PAPA),
    S('the-audacity', 'The AudaCity', 3, [0x45a85dea], ['catching-a-whale'], ['knife-flight-029', 'Neo Paloma Apartments, Tequesta', 'regiao'], 'Papa Audacity chama para a festa de lançamento.', 'Venda os DacityCoin no celular antes do salto final: valem cerca de $25.250 e depois dele valem zero.', PAPA),
    X('hometown-heroes', 'Hometown Heroes', 4, [0x5efd1f79]), X('puff-puff-pass', 'Puff Puff Pass', 4, [0xb16a68e5]),
    X('read-the-label', 'Read the Label', 4, [0xcef46b49]), X('peach', 'PEACH!', 4, [0xd06a1205]), X('dale-mamba', '¡Dale Mamba!', 4, [0xe3d0f7e5]),
    X('the-impaler', 'The Impaler', 4, [0x408331e8]),
    // Capítulo 5
    X('last-mile-weather', 'The Last Mile: Stormy Weather', 4, [0x8d14cfe4]), X('last-mile-takeover', 'The Last Mile: Hostile Takeover', 4, [0xee5fe964]),
    X('last-mile-out', 'The Last Mile: Over and Out', 4, [0x74ed2fe5]), X('mansion-thrax', 'Mansion Thrax', 5, [0xe8e69f02]),
    X('maritime-disputes', 'Maritime Disputes', 4, [0x8acced29]), X('risen-from-the-ashes', 'Risen From the Ashes', 5, [0x50f6730a]),
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = raiz.RADAR_DADOS;
})(typeof globalThis !== 'undefined' ? globalThis : this);

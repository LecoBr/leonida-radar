/* Save de exemplo: um JSON pequeno com as mesmas chaves de um save real, lido pelo mesmo parser.
 * É um cenário de demonstração (capítulo 2, 21:30): deixa Slam Dunk em aberto e Checking Out já marcada,
 * o que junta dois momentos do capítulo para mostrar todos os estados e os dois alertas. */
(function (raiz) {
  'use strict';
  function montar(P, D) {
    const { S, K, INTERNO, joaat, chave } = P, dado = (n) => ({ $data: '0x' + P.hex8(n) });
    const deFora = new Set(['ambulance-chaser', 'play-nurse', 'behind-on-payments', 'daily-driver', 'slam-dunk', 'breakfast-run', 'coffee-break', 'afternoon-delight', 'checking-out', 'thrillbillies', 'twist-wrist']);
    const feitas = D.missoes.filter((m) => m.capitulo <= 2 && !deFora.has(m.id));
    const extras = D.secundarias.filter((m) => ['pick-up-groceries', 'keepsake', 'get-the-chop'].includes(m.id));
    const registros = [...feitas.map((m) => [m, 1]), ...extras.map((m) => [m, 2])]
      .flatMap(([m, tipo]) => m.partes.map((p) => ({ [K.idRegistro]: dado(p.registros[0]), [K.tipo]: tipo })));
    const pendente = D.missoes.find((m) => m.id === 'checking-out').partes[0].registros[0];
    const mundo = { $x: (344.9 - 512.2284) / 0.0312918, $y: (511.9986 - 405.6) / 0.03126402, $z: 5 };
    const secoes = {
      [S.relogio]: { [K.hora]: 21, [K.minuto]: 30, [K.segundo]: 0, [K.dia]: 14, [K.mes]: 4 },
      [S.tags]: { [K.listaTags]: ['flowchapter2', 'flowchapter1complete'].map((n) => ({ [K.idTag]: dado(joaat(n)) })) },
      [S.concluidas]: { [INTERNO]: { [K.registros]: registros } },
      [S.mapa]: { [K.flagState]: [{ [K.nome]: dado(pendente), [K.stateFlags]: 0x140 }] },
      [S.inicio]: { [INTERNO]: { [K.dadosInicio]: { [K.posicao]: mundo } } },
    };
    const j = { CodeSaveBlocks: [{ [chave('exemplo_codigo')]: secoes }], ScriptSaveBlocks: [] };
    return { dados: new TextEncoder().encode(JSON.stringify(j)), titulo: 'Moses', porcentagem: Math.round(feitas.length * 99) / 100 };
  }
  raiz.RADAR_DADOS = raiz.RADAR_DADOS || {};
  raiz.RADAR_DADOS.montarExemplo = montar;
  if (typeof module !== 'undefined' && module.exports) module.exports = raiz.RADAR_DADOS;
})(typeof globalThis !== 'undefined' ? globalThis : this);

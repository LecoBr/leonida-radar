const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const base = path.join(__dirname, '..');
// Saves reais e chave ficam fora do repositório. Sem eles, os testes que dependem deles são pulados.
const pessoal = fs.existsSync(path.join(base, 'chave-local.js')) && fs.existsSync(path.join(base, 'testes/amostras/SARC0015/0'));
if (pessoal) require('../chave-local.js');
const Relato = require('../relato.js');
const P = require('../saveParser.js'), R = require('../regras.js'), V = require('../vigia.js');
for (const f of ['missoes', 'perdiveis', 'secundarias', 'exemplo']) require(`../dados/${f}.js`);
const D = globalThis.RADAR_DADOS;
const amostra = (n) => fs.readFileSync(path.join(base, 'testes/amostras', n, '0'));
const abrir = async (n, o) => P.ler(amostra(n), o);
const avaliar = (e, manuais) => R.avaliar(D, e, manuais);
const est = (r, id) => r.porId.get(id).estado;
const exemplo = async () => { const x = P && D.montarExemplo(P, D); return (await P.ler(x.dados)).estado; };

test('parser: três saves reais', { skip: !pessoal }, async () => {
  const a = await abrir('SARC0000');
  assert.equal(a.estado.capitulo, 3); assert.equal(a.estado.registros.size, 79); assert.equal(a.cabecalho.porcentagem, 37.62);
  assert.equal(a.estado.hora, 13); assert.equal(a.estado.minuto, 5);
  for (const n of ['SARC0002', 'SARC0015']) {
    const b = await abrir(n);
    assert.equal(b.estado.capitulo, 4); assert.equal(b.estado.registros.size, 227); assert.equal(b.cabecalho.porcentagem, 81.18);
    assert.ok(b.estado.posicao.x > 0 && b.estado.posicao.x < 1024 && b.estado.posicao.y > 0 && b.estado.posicao.y < 1024);
  }
});

test('parser: sem chave mostra só o cabeçalho; lixo e truncado dão erro claro', { skip: !pessoal }, async () => {
  const r = await abrir('SARC0015', { segredo: null });
  assert.equal(r.modo, 'cabecalho'); assert.equal(r.estado, null); assert.equal(r.cabecalho.porcentagem, 81.18);
  await assert.rejects(P.ler(amostra('SARC0015').subarray(0, 90000)), { codigo: 'truncado' });
  await assert.rejects(P.ler(new Uint8Array(0)), { codigo: 'truncado' });
  await assert.rejects(P.ler(Buffer.from('isto não é um save')), { codigo: 'formato' });
  await assert.rejects(P.ler(Buffer.from('{"a":1}')), { codigo: 'formato' });
});

test('parser: corpo exportado em JSON dá o mesmo estado, e o mapeamento manual prevalece', { skip: !pessoal }, async () => {
  const a = await abrir('SARC0015'), t = Buffer.from(a.corpo);
  const b = await P.ler(t);
  assert.deepEqual([b.estado.capitulo, b.estado.hora, b.estado.registros.size], [a.estado.capitulo, a.estado.hora, a.estado.registros.size]);
  const c = await P.ler(t, { mapeamento: { hora: { caminho: `${P.S.relogio}/${P.K.minuto}` }, capitulo: { offset: 0, tipo: 'u8' } } });
  assert.equal(c.estado.hora, a.estado.minuto <= 23 ? a.estado.minuto : a.estado.hora);
  assert.equal(c.estado.capitulo, a.estado.capitulo, 'valor fora da faixa é ignorado');
});

test('regras: save real do capítulo 4', { skip: !pessoal }, async () => {
  const r = avaliar((await abrir('SARC0015')).estado);
  for (const id of ['childs-play', 'fresh-evidence', 'bad-driver']) assert.equal(est(r, id), 'concluida', id);
  assert.equal(est(r, 'cash-injections'), 'historia');
  assert.equal(est(r, 'power-play'), 'historia');
  assert.equal(est(r, 'dirty-work'), 'bloqueada');
  assert.deepEqual(r.porId.get('dirty-work').falta, ['cash-injections']);
  assert.notEqual(est(r, 'ambulance-chaser'), 'urgente');
  assert.equal(r.itens.filter((i) => i.estado === 'urgente').length, 0);
  assert.equal(est(r, 'sunset'), 'bloqueada'); assert.equal(r.alertas.length, 0);
});

test('provas fora dos registros: perdida confirmada, roubos feitos e o que só não tem registro', { skip: !pessoal }, async () => {
  const e = (await abrir('SARC0002')).estado, r = avaliar(e), i = (id) => r.porId.get(id);
  assert.equal(est(r, 'grotti-collab'), 'perdida'); assert.equal(i('grotti-collab').confirmada, true);
  assert.equal(est(r, 'no-paws-clause'), 'concluida'); assert.match(i('no-paws-clause').prova.nota, /desmarque/);
  for (const id of ['hit-avery-pawn', 'hit-kingpin-bowling']) assert.equal(est(r, id), 'concluida', id);
  assert.deepEqual(r.itens.filter((x) => x.estado === 'semRegistro').map((x) => x.id).sort(), ['behind-on-payments', 'how-do-i-look', 'impounded-vehicle', 'new-look', 'pick-up-a-gun']);
  assert.equal(est(r, 'pool-day'), 'concluida', 'já conheceu Eddie'); assert.equal(est(r, 'attend-eddie-acostas-party'), 'livre');
  assert.equal(est(r, 'the-unknown-stuntman'), 'livre'); assert.equal(est(r, 'trial-by-tire'), 'bloqueada'); assert.equal(est(r, 'the-audacity'), 'bloqueada');
  assert.equal(est(avaliar(e, { 'quit-your-job': true }), 'the-unknown-stuntman'), 'concluida', 'a terceira prova que a primeira passou');
  for (const id of ['skunk-apeology-101', 'tree-effigies', 'advanced-skunk-apeonomics']) assert.equal(est(r, id), 'concluida', id);
  assert.equal(est(avaliar(e, { 'tree-effigies': false }), 'tree-effigies') === 'concluida', false, 'a marca manual vale mais que a dedução');
  assert.equal(est(r, 'meditate-with-lucia'), 'concluida', 'o ponto da varanda está marcado');
  assert.equal(est(r, 'go-home-and-sleep'), 'perdida'); assert.equal(i('go-home-and-sleep').confirmada, true);
  assert.equal(est(r, 'get-shirleys-rum'), 'perdida'); assert.ok(!i('get-shirleys-rum').confirmada);
  assert.equal(est(avaliar(e, { 'grotti-collab': true }), 'grotti-collab'), 'concluida', 'a marca manual vale mais');
  const c3 = avaliar((await abrir('SARC0000')).estado);
  assert.notEqual(est(c3, 'grotti-collab'), 'perdida'); assert.equal(est(c3, 'hit-avery-pawn'), 'semRegistro', 'loja visitada, não roubada');
});

test('exemplo: capítulo 2, 21:30, todos os estados e os dois alertas', async () => {
  const e = await exemplo(); assert.deepEqual([e.capitulo, e.hora, e.minuto], [2, 21, 30]);
  const r = avaliar(e), tem = new Set(r.itens.map((i) => i.estado));
  for (const s of ['historia', 'urgente', 'horario', 'livre', 'concluida']) assert.ok(tem.has(s), s);
  assert.equal(est(r, 'ambulance-chaser'), 'urgente'); assert.equal(est(r, 'defeat-satan'), 'horario');
  assert.equal(r.porId.get('defeat-satan').espera, 90);
  assert.deepEqual(r.alertas.map((a) => a.missao), ['checking-out', 'slam-dunk']);
  assert.match(r.alertas[0].texto, /^⚠️ ATENÇÃO: Iniciar Checking Out encerrará o Capítulo 2\. Conclua a 1 missão secundária abaixo antes de ir até ela!$/);
});

test('alerta de fim de capítulo com 0 e com várias perdíveis', () => {
  const reg = new Map(D.missoes.filter((m) => m.capitulo === 1 && !['tourist-trap', 'home-sweet-home', 'discharge-time'].includes(m.id)).flatMap((m) => m.partes.map((p) => [p.registros[0], 1])));
  const e = { hora: 8, minuto: 0, capitulo: 1, registros: reg, marcadores: new Map(), objetivos: new Map(), medalhas: new Set() };
  const t = avaliar(e);
  assert.equal(est(t, 'steal-the-scooter'), 'bloqueada');
  assert.deepEqual(t.alertas[0].somem.sort(), ['get-shirleys-rum', 'meditate-with-lucia', 'steal-the-scooter'], 'a bloqueada também some');
  const r = avaliar(e, { 'get-shirleys-rum': true });
  assert.equal(r.alertas[0].texto, '⚠️ ATENÇÃO: Iniciar Tourist Trap encerrará o Capítulo 1. Conclua as 2 missões secundárias abaixo antes de ir até ela!');
  assert.deepEqual(r.alertas[0].somem.sort(), ['meditate-with-lucia', 'steal-the-scooter']);
  const z = avaliar(e, { 'get-shirleys-rum': true, 'steal-the-scooter': true, 'meditate-with-lucia': true });
  assert.match(z.alertas[0].texto, /encerrará o Capítulo 1\. Nenhuma missão perdível pendente\.$/);
});

test('alerta no meio do capítulo avisa de perdível ainda bloqueada', () => {
  const feitas = Object.fromEntries(D.missoes.filter((m) => m.capitulo < 4 || ['childs-play', 'lawyer-up'].includes(m.id)).map((m) => [m.id, true]));
  const r = avaliar({ hora: 8, minuto: 0, capitulo: 4, registros: new Map(), marcadores: new Map(), objetivos: new Map(), medalhas: new Set() }, feitas);
  assert.equal(est(r, 'bad-driver'), 'bloqueada');
  assert.deepEqual(r.alertas.find((a) => a.missao === 'power-play')?.somem, ['bad-driver']);
});

test('busca acha por pessoa, lugar e sem acento', () => {
  const r = avaliar(null), acha = (q) => r.itens.filter((i) => R.combina(i, q)).map((i) => i.id);
  assert.deepEqual(acha('pap').filter((id) => ['the-unknown-stuntman', 'trial-by-tire', 'quit-your-job', 'audacity-stunts', 'catching-a-whale', 'the-audacity'].includes(id)).length, 6);
  assert.ok(acha('EDDIE').includes('attend-eddie-acostas-party')); assert.ok(acha('academia ocean').includes('cash-injections'));
  assert.deepEqual(acha('presidio hamlet'), acha('Presídio Hamlet')); assert.equal(acha('zzzz').length, 0);
});

test('janela de horário atravessa a meia-noite', () => {
  const j = { de: '23:00', ate: '04:00' };
  assert.equal(R.esperaDaJanela(j, 23, 0), 0); assert.equal(R.esperaDaJanela(j, 3, 59), 0);
  assert.equal(R.esperaDaJanela(j, 4, 0), 19 * 60); assert.equal(R.esperaDaJanela(j, 21, 30), 90);
  assert.equal(R.esperaDaJanela({ de: '06:00', ate: '12:00' }, 12, 0), 18 * 60); assert.equal(R.esperaDaJanela(null, 5), 0);
});

test('marca manual vale mais que o save e pode ser desfeita', async () => {
  const e = await exemplo();
  assert.equal(est(avaliar(e, { 'ambulance-chaser': true }), 'ambulance-chaser'), 'concluida');
  assert.equal(avaliar(e, { moses: false }).porId.get('moses').feita, false);
  assert.equal(est(avaliar(e, {}), 'moses'), 'concluida');
});

test('anti-spoiler esconde capítulos futuros; sem save nada fica urgente', async () => {
  const r = avaliar(await exemplo());
  assert.ok(R.visiveis(r.itens, { capitulo: 2, antiSpoiler: true }).every((i) => i.capitulo <= 2));
  assert.equal(R.visiveis(r.itens, { capitulo: 2, antiSpoiler: false }).length, r.itens.length);
  const s = avaliar(null); assert.equal(s.alertas.length, 0);
  assert.ok(s.itens.every((i) => i.estado === 'bloqueada')); assert.equal(avaliar(null, { moses: true }).porId.get('moses').estado, 'concluida');
});

test('dados: ids únicos, requisitos e locais existem, sem ciclos', () => {
  const todos = [...D.missoes, ...D.perdiveis, ...D.secundarias], por = new Map(todos.map((m) => [m.id, m]));
  assert.equal(por.size, todos.length); assert.equal(D.missoes.filter((m) => !m.opcional).length, 97);
  const locais = new Set((require('../dados/copia-locations.js'), globalThis.RADAR_COPIAS.locations).map((l) => l.id));
  for (const m of todos) {
    if (m.inicio) assert.ok(locais.has(m.inicio.locationId), m.id);
    for (const r of [...m.requer, m.ate, m.provadaPor, m.somem?.missao].filter(Boolean)) {
      const x = por.get(r.split('#')[0]); assert.ok(x, `${m.id} -> ${r}`);
      if (m.requer.includes(r)) assert.ok(x.capitulo <= m.capitulo, `${m.id} pede missão de capítulo posterior`);
    }
  }
  const visto = new Map(), andar = (id) => { assert.notEqual(visto.get(id), 1, 'ciclo em ' + id); if (visto.get(id)) return; visto.set(id, 1); por.get(id).requer.forEach((r) => andar(r.split('#')[0])); visto.set(id, 2); };
  todos.forEach((m) => andar(m.id));
  assert.deepEqual([1, 2, 3, 4, 5].map((c) => D.missoes.filter((m) => m.capitulo === c && m.fechaCapitulo).length), [1, 1, 1, 1, 1]);
});

// ---------- vigia com pastas falsas ----------
const arq = (dados, quando) => ({ kind: 'file', getFile: async () => ({ name: '0', size: dados.length, lastModified: quando, arrayBuffer: async () => Uint8Array.from(dados).buffer }) });
const dir = (name, filhos) => ({
  kind: 'directory', name, filhos, async *entries() { yield* Object.entries(this.filhos); },
  async getFileHandle(n) { if (!this.filhos[n]) throw Object.assign(new Error(n), { name: 'NotFoundError' }); return this.filhos[n]; },
});

test('vigia: troca de versão, slot mais novo, gravação pela metade', { skip: !pessoal }, async () => {
  const bom = [...amostra('SARC0000')], slot = dir('SARC0015~ab', { v10: dir('v10', { 0: arq(bom, 100) }) });
  const raiz = dir('saves', { x: dir('x', { y: dir('y', { a: slot, b: dir('SARC0002~cd', { v3: dir('v3', { 0: arq(bom, 50) }) }) }) }) });
  const lidos = [], sit = [];
  const v = new V.Vigia({ intervalo: 1e6, aoMudarSituacao: (s) => sit.push(s), aoLer: async ({ dados, slot: s }) => { await P.ler(dados); lidos.push(`${s.slot} v${s.versao}`); } });
  await v.ligar(raiz); assert.deepEqual(lidos, ['SARC0015 v10']);
  await v.volta(); assert.equal(lidos.length, 1, 'não relê sem mudança');
  slot.filhos = { v11: dir('v11', { 0: arq(bom.slice(0, 5000), 200) }) };
  await v.volta(); assert.equal(sit.at(-1), 'tentando'); assert.equal(lidos.length, 1);
  slot.filhos.v11.filhos[0] = arq(bom, 201);
  await v.volta(); assert.deepEqual(lidos, ['SARC0015 v10', 'SARC0015 v11']); assert.equal(sit.at(-1), 'vivo');
  slot.filhos = { v11: slot.filhos.v11, v12: dir('v12', {}) };
  await v.volta(); assert.equal(lidos.length, 2, 'v12 ainda sem arquivo: fica na v11');
  await v.fixarSlot('SARC0002'); assert.equal(lidos.at(-1), 'SARC0002 v3');
  v.desligar();
});

test('relato: sem caminhos nem chave, e cabe no endereço', () => {
  const t = Relato.montar('A missão está errada', { versao: '1', navegador: 'x', origem: 'y', save: ['Save: ok'] }, [{ t: Relato.limpar('erro em file:///C:/Users/Fulano/radar/app.js:10 e C:\\Users\\Fulano\\save'), n: 2 }, { t: Relato.limpar('k=' + 'ab'.repeat(32)), n: 1 }]);
  assert.ok(!/Fulano|abab/.test(t), t); assert.match(t, /app\.js:10/); assert.match(t, /2 vezes/);
  const u = Relato.enderecoGithub('a/b', 'título & #1', 'ção😀'.repeat(3000));
  assert.ok(u.length < 6200); assert.match(new URL(u).searchParams.get('body'), /cortado/); assert.equal(new URL(u).searchParams.get('title'), 'título & #1');
});

test('chave: aceita texto colado com os dois códigos', () => {
  const k = '0a'.repeat(32), v = '0b'.repeat(16);
  assert.deepEqual(Relato.lerChave(`{key:"${k.toUpperCase()}",iv:"${v}"}`), { key: k, iv: v });
  assert.equal(Relato.lerChave(k), null); assert.equal(Relato.lerChave('nada'), null);
});

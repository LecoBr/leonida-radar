/* app.js: junta save, regras, painel e mapa. Todo texto vindo de save ou de JSON entra por textContent. */
(function () {
  'use strict';
  const D = RADAR_DADOS, C = RADAR_COPIAS, { el } = InspetorDeSave, { icone } = MapaRadar;
  const $ = (id) => document.getElementById(id);
  const Relato = globalThis.RadarRelato, PASTA = globalThis.RADAR_PASTA || ''; // caminho sugerido, só na cópia de uso pessoal (chave-local.js)
  const guardar = (k, v) => { try { localStorage.setItem('radar.' + k, JSON.stringify(v)); } catch { /* navegador sem armazenamento */ } };
  const lembrar = (k, padrao) => { try { return JSON.parse(localStorage.getItem('radar.' + k)) ?? padrao; } catch { return padrao; } };
  const hora2 = (h, m) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  const nome = (i) => i.tituloPt || i.titulo;

  const st = {
    save: null, ehExemplo: false, res: null, aba: lembrar('aba', 'radar'), antiSpoiler: lembrar('antiSpoiler', true), ocultarFeitas: lembrar('ocultarFeitas', false), filtro: 'todos', busca: '',
    escolhido: null, manuais: lembrar('manuais', {}), manuaisExemplo: {}, feitasAntes: null, camadas: new Set(), gruposAbertos: new Set(lembrar('gruposAbertos', [])), fundo: lembrar('fundo', 'night'), remoto: {},
  };
  const manuais = () => (st.ehExemplo ? st.manuaisExemplo : st.manuais);
  const capitulo = () => st.res?.capitulo ?? null;
  const ver = (itens) => Regras.visiveis(itens, { capitulo: capitulo(), antiSpoiler: st.antiSpoiler });

  // ---------- dados do mapa: ao vivo, com cópia local de reserva ----------
  const FONTES = {
    locations: ['https://gta6.fbritoferreira.com/data/locations.json', (j) => Array.isArray(j) && j.length > 1000 && Number.isFinite(j[0].x)],
    categories: ['https://gta6.fbritoferreira.com/data/categories.json', (j) => Array.isArray(j.kinds) && Array.isArray(j.groups)],
    l10n: ['https://gta6.fbritoferreira.com/data/l10n-pt-BR.json', (j) => j.kinds && j.items],
    thresholds: ['https://raw.githubusercontent.com/duanhesen/gta6-leonida-map-data/main/data/completion-100-thresholds.json', (j) => Array.isArray(j.thresholds)],
    marcadores: ['https://raw.githubusercontent.com/duanhesen/gta6-leonida-map-data/main/data/gta-6-markers.json', (j) => Array.isArray(j.markers)],
  };
  const dado = (k) => st.remoto[k] || C[k];
  let locaisPorId = new Map(C.locations.map((l) => [l.id, l]));
  async function buscarAoVivo() {
    const nomes = Object.keys(FONTES);
    await Promise.all(nomes.map(async (k) => {
      try { const r = await fetch(FONTES[k][0], { signal: AbortSignal.timeout(8000), credentials: 'omit' }); const j = await r.json(); if (r.ok && FONTES[k][1](j)) st.remoto[k] = j; } catch { /* fica a cópia local */ }
    }));
    const n = Object.keys(st.remoto).length;
    $('origem-dados').textContent = n === nomes.length ? 'Dados do mapa: ao vivo.' : n ? `Dados do mapa: ${n} de ${nomes.length} ao vivo, o resto da cópia local.` : 'Dados do mapa: cópia local (sem conexão com as fontes).';
    if (st.remoto.locations) locaisPorId = new Map([...C.locations, ...st.remoto.locations].map((l) => [l.id, l]));
    if (n) { desenharCamadas(); desenhar(); }
  }
  const lugar = (i) => { const l = i.inicio && locaisPorId.get(i.inicio.locationId); return l ? { x: l.x, y: l.y } : null; };

  // ---------- save ----------
  const nomesDeRegistro = new Map();
  for (const m of [...D.missoes, ...D.perdiveis, ...D.secundarias]) for (const p of m.partes) for (const r of p.registros) nomesDeRegistro.set(r, nome(m));

  const mapa = new MapaRadar.Mapa($('mapa'), { aoEscolher: (id) => escolher(id, { voar: false }),
    // [largura, altura] em pixels do mapa tapados pelo cartão ou, no celular, pelo cartão ou painel de baixo.
    coberto: () => {
      const c = $('cartao'), estreito = matchMedia('(max-width: 760px)').matches;
      if (estreito) return [0, c.hidden ? ($('painel').classList.contains('recolhido') ? 44 : $('painel').offsetHeight) : c.offsetHeight + 52];
      return c.hidden ? [0, 0] : [c.offsetWidth + 12, 0];
    } });
  const inspetor = new InspetorDeSave.Inspetor($('corpo-inspetor'), {
    nomes: (r) => nomesDeRegistro.get(r) || null, pegarMapa: () => lembrar('mapeamento', {}),
    salvarMapa: async (m) => { guardar('mapeamento', m); if (st.save) await receber(st.save.bruto, { exemplo: st.ehExemplo, extra: st.extra }); avisar('Mapeamento salvo.'); },
  });

  async function receber(dados, { exemplo = false, extra = null } = {}) {
    const save = await SaveParser.ler(dados, { mapeamento: exemplo ? null : lembrar('mapeamento', {}) });
    const trocou = st.ehExemplo !== exemplo || !st.save;
    Object.assign(st, { save, ehExemplo: exemplo, extra }); if (trocou) { st.feitasAntes = null; st.escolhido = null; }
    recalcular();
    const feitas = new Set(st.res.itens.filter((i) => i.doSave).map((i) => i.id));
    if (st.feitasAntes) { const novas = [...feitas].filter((x) => !st.feitasAntes.has(x)); if (novas.length) avisar('Concluída: ' + novas.slice(0, 3).map((x) => nome(st.res.porId.get(x))).join(', ') + (novas.length > 3 ? ` e mais ${novas.length - 3}` : '')); }
    st.feitasAntes = feitas;
    mapa.jogador(save.estado?.posicao); $('ir-save').hidden = !save.estado?.posicao;
    inspetor.mostrar(save); desenharCamadas(); desenhar();
    if (trocou && save.estado?.posicao) mapa.voar(save.estado.posicao.x, save.estado.posicao.y, 3);
    if (save.modo === 'cabecalho') avisar('Falta a chave dos saves. Ponha em Configurações para o radar ler o resto.');
  }
  const recalcular = () => { st.res = Regras.avaliar(D, st.save?.estado || null, manuais()); };

  function sinal(situacao, texto) { $('sinal').dataset.situacao = situacao; $('sinal').textContent = texto; }
  let ultimaLeitura = '';
  const vigia = new VigiaDeSave.Vigia({
    aoLer: async ({ dados, slots, slot }) => {
      await receber(dados);
      ultimaLeitura = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      const lista = slots.map((s) => [s.slot, `${s.slot.replace(/^SARC0*(?=\d)/, '')} · ${new Date(s.arquivo.lastModified).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}`]);
      $('slot-caixa').hidden = lista.length < 2;
      $('slot').replaceChildren(el('option', { value: '', texto: 'O mais recente' }), ...lista.map(([v, t]) => el('option', { value: v, texto: t }))); $('slot').value = vigia.fixo || '';
      if (slot) $('desvincular').hidden = false;
    },
    aoMudarSituacao: (s, erro) => {
      if (st.ehExemplo) return;
      if (erro) Relato.anotar('leitura do save', erro);
      if (s === 'vivo') sinal('vivo', `Ao vivo · lido às ${ultimaLeitura}`);
      else if (s === 'vazio') sinal('erro', 'Nenhum save (SARC…) nesta pasta');
      else if (s === 'permissao') { sinal('erro', 'O navegador pediu permissão de novo'); oferecerReconexao(); }
      else if (['formato', 'outro'].includes(erro?.codigo)) sinal('erro', erro.message);
      else sinal('tentando', ultimaLeitura ? `O jogo está gravando · último às ${ultimaLeitura}` : 'Tentando ler o save…');
    },
  });
  async function acompanhar(alvo) {
    st.reconectar = false; st.ehExemplo = false; st.save = null; st.feitasAntes = null; vigia.fixo = null; ultimaLeitura = '';
    $('vincular').textContent = 'Trocar pasta'; $('vincular').onclick = vincular; $('desvincular').hidden = false;
    VigiaDeSave.guardarAlvo(alvo).catch(() => {});
    await vigia.ligar(alvo);
    if (alvo.kind === 'file') avisar('Arquivo único: o jogo cria uma pasta nova a cada gravação, então ele não vai se atualizar. Vincule a pasta de saves.');
  }
  async function vincular() {
    if (!window.showDirectoryPicker) { avisar('Este navegador não acompanha pastas. Use Chrome ou Edge, ou abra um arquivo.'); return; }
    try { await acompanhar(await showDirectoryPicker({ mode: 'read', id: 'saves-gta6' })); } catch (e) { if (e.name !== 'AbortError') { Relato.anotar('pasta', e); avisar('Não consegui abrir a pasta: ' + e.message); } }
  }
  async function umaVez(arquivo) {
    try { vigia.desligar(); await receber(new Uint8Array(await arquivo.arrayBuffer())); $('slot-caixa').hidden = true; sinal('parado', 'Leitura única, sem acompanhar'); }
    catch (e) { Relato.anotar('arquivo', e); avisar(e.codigo ? e.message : 'Não consegui ler este arquivo: ' + e.message); }
  }
  let alvoLembrado = null;
  function oferecerReconexao() {
    if (!alvoLembrado) return;
    st.reconectar = true; $('vincular').textContent = 'Reconectar à pasta';
    $('vincular').onclick = async () => { try { if ((await alvoLembrado.requestPermission({ mode: 'read' })) === 'granted') await acompanhar(alvoLembrado); } catch { vincular(); } };
    desenhar();
  }
  async function retomar() {
    try {
      alvoLembrado = await VigiaDeSave.lembrarAlvo(); if (!alvoLembrado) return;
      if ((await alvoLembrado.queryPermission({ mode: 'read' })) === 'granted') await acompanhar(alvoLembrado); else oferecerReconexao();
    } catch { /* sem pasta lembrada */ }
  }
  async function carregarExemplo() {
    vigia.desligar(); st.manuaisExemplo = {}; const x = D.montarExemplo(SaveParser, D);
    await receber(x.dados, { exemplo: true, extra: x }); $('slot-caixa').hidden = true; $('menu-abrir').open = false;
    sinal('exemplo', 'Exemplo, não é o seu save'); trocarAba('radar');
  }

  // ---------- topo e alertas ----------
  function desenharTopo() {
    const s = st.save, h = s?.cabecalho, e = s?.estado; $('hud').hidden = !s; if (!s) return;
    $('hud-hora').textContent = e && e.hora !== null ? hora2(e.hora, e.minuto) : '--:--';
    $('hud-capitulo').textContent = e?.capitulo ?? '?';
    $('hud-missao-rotulo').textContent = 'Última missão'; $('hud-missao').textContent = h?.titulo || st.extra?.titulo || 'não informada';
    const pct = h?.porcentagem ?? st.extra?.porcentagem; $('hud-porcento').textContent = pct === undefined ? '–' : `${pct.toLocaleString('pt-BR')}%`;
  }
  const elo = (id) => { const i = st.res.porId.get(id); return el('button', { type: 'button', className: 'elo', texto: nome(i), onclick: () => escolher(id) }); };
  function desenharAlertas() {
    $('alertas').replaceChildren(...st.res.alertas.map((a) => el('div', { className: 'alerta ' + a.nivel }, el('p', { texto: a.texto }),
      a.nivel === 'fim' && a.somem.length ? el('ul', {}, ...a.somem.map((id) => el('li', {}, elo(id)))) : null)));
  }

  // ---------- listas ----------
  function detalheCurto(i) {
    if (i.estado === 'bloqueada') return i.falta.length ? 'Falta: ' + i.falta.map((f) => nome(st.res.porId.get(f.split('#')[0]))).join(', ') : !st.save ? '' : i.capitulo < capitulo() ? 'Não consta como feita. Nenhum guia diz se ainda abre' : 'O save ainda não mostra o marcador dela';
    const partes = [];
    if (i.estado === 'horario') partes.push(`Abre em ${Regras.textoEspera(i.espera)} de jogo`);
    if (['urgente', 'horario'].includes(i.estado) && i.somem) partes.push(i.somem.missao ? `some ao começar ${nome(st.res.porId.get(i.somem.missao))}` : `some no fim do capítulo ${i.somem.fimDoCapitulo}`);
    if (i.estado === 'semRegistro') partes.push('Sem registro no save. Se você fez, marque ao lado');
    if (i.estado === 'perdida') partes.push(i.confirmada ? 'Perdida: o save confirma' : 'O prazo passou. Se você fez, marque ao lado', i.foraDos100 ? 'não conta para os 100%' : '');
    if (i.manual !== null) partes.push('marcada por você');
    if (!partes.length || ['historia', 'livre', 'urgente'].includes(i.estado)) partes.push(i.inicio?.nome || (i.estado === 'concluida' ? '' : 'Sem ponto no mapa'));
    const t = partes.filter(Boolean).join(' · '); return t.charAt(0).toUpperCase() + t.slice(1);
  }
  function linha(i) {
    const marca = el('input', { type: 'checkbox', checked: i.feita, 'aria-label': `${nome(i)}: concluída`, onchange: () => marcar(i, !i.feita) });
    const b = el('button', { type: 'button', className: 'missao', 'aria-current': String(st.escolhido === i.id), onclick: () => escolher(i.id) }, icone(i.estado),
      el('span', {}, el('strong', { texto: nome(i) }), i.fechaCapitulo ? el('em', { texto: 'fecha o capítulo' }) : null, i.opcional || i.tipo === 'secundaria' ? el('em', { className: 'leve', texto: i.pessoa || 'secundária' }) : null, el('small', { texto: detalheCurto(i) })),
      el('span', { className: 'so-leitor', texto: Regras.ESTADOS[i.estado].nome }));
    b.dataset.id = i.id; return el('li', { className: i.estado }, b, marca);
  }
  const ordenar = (a, b) => a.capitulo - b.capitulo || (a.ordem ?? 99) - (b.ordem ?? 99);
  function marcar(i, valor) {
    const m = manuais(); if (valor === i.doSave) delete m[i.id]; else m[i.id] = valor;
    if (!st.ehExemplo) guardar('manuais', m);
    recalcular(); desenhar();
  }

  function boasVindas() {
    if (st.reconectar) return el('div', { className: 'boas-vindas' }, el('h2', { texto: 'Sua pasta de saves está lembrada' }),
      el('p', { texto: 'Clique em “Reconectar à pasta”, no topo, e permita a leitura. Se o navegador oferecer permitir em todas as visitas, ele para de perguntar.' }),
      el('button', { type: 'button', texto: 'Escolher outra pasta', onclick: vincular }));
    return el('div', { className: 'boas-vindas' }, el('h2', { texto: 'Vincule a pasta de saves' }),
      el('p', { texto: 'O radar lê o save, mostra o que fazer agora e se atualiza sozinho cada vez que o jogo gravar. Ele só lê; nada é alterado nem enviado.' }),
      el('ol', {}, el('li', { texto: 'Clique em “Vincular pasta de saves”.' }), ...(!PASTA ? [el('li', { texto: 'Escolha a pasta onde o jogo guarda os saves, a que tem pastas com nome SARC0000, SARC0001…' })] : [el('li', {}, 'Cole este caminho na janela que abrir: ', el('code', { texto: PASTA }), ' ', el('button', { type: 'button', className: 'elo', texto: 'copiar', onclick: async () => { try { await navigator.clipboard.writeText(PASTA); avisar('Caminho copiado.'); } catch { avisar('Selecione o caminho e copie com Ctrl+C.'); } } }))]), el('li', { texto: 'Confirme que o navegador pode ver os arquivos.' })),
      el('button', { type: 'button', texto: 'Ver com o save de exemplo', onclick: carregarExemplo }));
  }
  // Tudo de capítulos já passados que não consta como feito: o que perdeu o prazo e o que só não tem registro.
  function ficouParaTras(itens) {
    const perdidas = itens.filter((i) => i.estado === 'perdida').sort(ordenar), sem = itens.filter((i) => i.estado === 'semRegistro').sort(ordenar);
    const objetivos = st.save.estado.objetivos, conta = (vale) => { const m = new Map(); for (const [h, c] of D.semNome) if (c <= capitulo() && vale(objetivos.get(h))) m.set(c, (m.get(c) || 0) + 1); return [...m]; };
    const plural = (n) => `${n} ${n === 1 ? 'objetivo' : 'objetivos'}`;
    const notas = [...conta((x) => x === 0).map(([c, n]) => `O save também mostra ${plural(n)} do capítulo ${c} que o jogo retirou, sem dizer o nome.`),
      ...conta((x) => x === 1 || x === 2).map(([c, n]) => `Ainda em aberto no capítulo ${c}: ${plural(n)} que pode sumir, também sem nome no save.`.replace(/(objetivos) que pode/, '$1 que podem'))];
    if (!perdidas.length && !sem.length && !notas.length) return null;
    const grupo = (classe, titulo, l) => (l.length ? [el('h3', { className: classe }, titulo, el('span', { texto: String(l.length) })), el('ul', { className: 'lista' }, ...l.map(linha))] : []);
    const caixa = el('section', { className: 'grupo atras', id: 'ficou-para-tras', tabIndex: -1 }, el('h2', { texto: 'Ficou para trás' }),
      ...grupo('perdida', 'Prazo encerrado', perdidas), ...grupo('', 'Sem registro no save', sem), ...notas.map((t) => el('p', { className: 'nota', texto: t })));
    const texto = [perdidas.length ? `${perdidas.length} com prazo encerrado` : '', sem.length ? `${sem.length} sem registro` : ''].filter(Boolean).join(' e ');
    const atalho = texto ? el('p', { className: 'fim' }, 'Ficou para trás: ', el('button', { type: 'button', className: 'elo', texto, onclick: () => { const c = $('ficou-para-tras'); const p = $('painel-corpo'); p.scrollTop += c.getBoundingClientRect().top - p.getBoundingClientRect().top - 10; c.focus({ preventScroll: true }); } }), '.') : null;
    return { caixa, atalho };
  }
  function desenharRadar() {
    const c = $('corpo-radar'); if (!st.save?.estado) { c.replaceChildren(boasVindas()); return; }
    const itens = ver(st.res.itens), filhos = [];
    if (st.ehExemplo) filhos.push(el('p', { className: 'nota', texto: 'Cenário de demonstração: junta dois momentos do capítulo 2 para mostrar todos os estados.' }));
    const fim = st.res.itens.find((i) => i.fechaCapitulo && i.capitulo === capitulo());
    if (fim && fim.estado === 'bloqueada') {
      const n = Regras.faltaAte(st.res.porId, fim.id).size;
      filhos.push(el('p', { className: 'fim' }, 'Ponto de não retorno deste capítulo: ', elo(fim.id), `. Ainda bloqueado: ${n === 1 ? 'falta 1 missão' : `faltam ${n} missões`} antes dele.`));
    }
    const atras = ficouParaTras(itens); if (atras?.atalho) filhos.push(atras.atalho);
    // As que o jogo só oferece por tempo limitado ficam num grupo à parte das que esperam.
    for (const [e, limitada] of [['urgente'], ['historia'], ['horario'], ['livre', true], ['livre', false]]) {
      const g = itens.filter((i) => i.estado === e && (e !== 'livre' || !!i.incerta === limitada)).sort((a, b) => (e === 'livre' ? b.capitulo - a.capitulo : ordenar(a, b)) || ordenar(a, b)); if (!g.length) continue;
      filhos.push(el('section', { className: 'grupo ' + e }, el('h2', {}, limitada ? 'Por tempo limitado, se aparecer no jogo' : Regras.ESTADOS[e].grupo, el('span', { texto: String(g.length) })), el('ul', { className: 'lista' }, ...g.map(linha))));
    }
    const proximas = itens.filter((i) => i.estado === 'bloqueada' && i.tipo === 'historia').sort(ordenar);
    if (proximas.length) filhos.push(el('details', { className: 'grupo', open: st.abertas }, el('summary', { texto: `Próximas do capítulo, ainda bloqueadas (${proximas.length})`, onclick: () => { st.abertas = !st.abertas; } }), el('ul', { className: 'lista' }, ...proximas.map(linha))));
    if (atras) filhos.push(atras.caixa);
    c.replaceChildren(...filhos);
  }

  const CEM = { 'Main Story Missions': 'Missões da história', 'Gang Operations': 'Operações de gangue', 'Bank Jobs': 'Assaltos a banco', 'Payday Loan Jobs': 'Lojas de empréstimo', "Smash 'n' Grabs": 'Roubos de vitrine', 'Convenience Store Stick Ups': 'Assaltos a lojas de conveniência', 'Collectible Card Sets': 'Coleções de cartas', 'Cocaine Flamingos': 'Flamingos da cocaína', 'WAiNK Landmark Scans': 'Pontos escaneados (WAiNK)', 'Combined Stunts': 'Manobras somadas', 'Underwater Discoveries': 'Descobertas submarinas', 'Magazines, Books & Comics': 'Revistas, livros e quadrinhos', 'Meditation Spots': 'Pontos de meditação', 'Vehicles Scanned (WAiNK)': 'Veículos escaneados (WAiNK)', 'Animals Studied (Binoculars)': 'Animais observados', "Bret's Hunting Questline": 'Missões de caça do Bret', 'Basketball Hoops': 'Cestas de basquete', 'Drone Time Trials': 'Contrarrelógios de drone', 'Shooting Range Gold Medals': 'Medalhas de ouro no estande de tiro' };
  function mudarSpoiler(valor) {
    st.antiSpoiler = valor; guardar('antiSpoiler', valor); $('config-spoiler').checked = valor;
    if (st.escolhido && !ver([st.res.porId.get(st.escolhido)]).length) fecharCartao();
    desenharCamadas(); desenhar();
  }
  function desenharCapitulos() {
    const c = $('corpo-capitulos'), foco = document.activeElement?.id === 'busca';
    const filtros = el('div', { className: 'filtros', role: 'group', 'aria-label': 'Capítulo' }, ...['todos', 1, 2, 3, 4, 5].map((n) => el('button', { type: 'button', texto: n === 'todos' ? 'Todos' : String(n), 'aria-pressed': String(st.filtro === n), 'aria-label': n === 'todos' ? 'Todos os capítulos' : `Capítulo ${n}`, onclick: () => { st.filtro = n; desenhar(); } })));
    const spoiler = el('label', { className: 'chave' }, el('input', { type: 'checkbox', role: 'switch', checked: st.antiSpoiler, onchange: (ev) => mudarSpoiler(ev.target.checked) }), 'Anti-spoiler: esconder capítulos futuros');
    const busca = el('input', { type: 'search', id: 'busca', placeholder: 'Buscar missão, pessoa ou lugar', 'aria-label': 'Buscar missão, pessoa ou lugar', value: st.busca, oninput: (ev) => { st.busca = ev.target.value; desenharCapitulos(); } });
    const q = st.busca.trim(), vis = new Set(ver(st.res.itens).map((i) => i.id)), blocos = [];
    for (const { n, titulo } of D.capitulos) {
      if (st.filtro !== 'todos' && st.filtro !== n) continue;
      const doCap = st.res.itens.filter((i) => i.capitulo === n), hist = doCap.filter((i) => i.tipo === 'historia' || i.id === 'ambulance-chaser');
      if (!doCap.some((i) => vis.has(i.id))) { if (!q) blocos.push(el('section', { className: 'capitulo oculto' }, el('h2', { texto: `Capítulo ${n}` }), el('p', { texto: `${hist.length} missões escondidas pelo anti-spoiler.` }))); continue; }
      const lista = doCap.filter((i) => !q || Regras.combina(i, q)).sort((a, b) => (a.ordem ? 0 : 1) - (b.ordem ? 0 : 1) || ordenar(a, b)); if (q && !lista.length) continue;
      const feitas = hist.filter((i) => i.feita).length, sem = hist.filter((i) => i.estado === 'semRegistro').length;
      // Na busca, as concluídas aparecem sempre: quem procura pelo nome quer achar.
      const mostrar = st.ocultarFeitas && !q ? lista.filter((i) => !i.feita) : lista;
      const ocultar = el('label', { className: 'ocultar' }, el('input', { type: 'checkbox', id: `ocultar-${n}`, checked: st.ocultarFeitas, onchange: (ev) => { st.ocultarFeitas = ev.target.checked; guardar('ocultarFeitas', st.ocultarFeitas); desenhar(); $(`ocultar-${n}`)?.focus({ preventScroll: true }); } }), 'Ocultar concluídas');
      blocos.push(el('section', { className: 'capitulo' }, el('div', { className: 'titulo-cap' }, el('h2', {}, `Capítulo ${n}`, el('small', { texto: titulo })), q ? null : ocultar),
        el('div', { className: 'progresso' }, el('progress', { max: hist.length, value: feitas, 'aria-label': `Capítulo ${n}` }), el('span', { texto: `${feitas} de ${hist.length}${sem ? `, ${sem} sem registro no save` : ''}` })), mostrar.length ? el('ul', { className: 'lista' }, ...mostrar.map(linha)) : el('p', { className: 'vazio', texto: 'Tudo concluído neste capítulo.' })));
    }
    if (q && !blocos.length) {
      const naFaixa = st.res.itens.filter((i) => Regras.combina(i, q)), escondidas = naFaixa.filter((i) => !vis.has(i.id)).length;
      blocos.push(el('p', { className: 'vazio', texto: escondidas ? 'Só achei em capítulos futuros, escondidos pelo anti-spoiler.' : naFaixa.length ? 'Nada neste capítulo. Toque em “Todos” para ver os outros.' : 'Não achei nenhuma missão com esse nome, pessoa ou lugar.' }));
    }
    const princ = st.res.itens.filter((i) => i.tipo === 'historia' || i.id === 'ambulance-chaser');
    const cem = el('section', { className: 'cem' }, el('h2', { texto: 'Metas dos 100%' }), el('p', { className: 'nota', texto: 'O radar só confere a história no save; nas outras, o número é a meta. A lista de 100% fala em 91 missões e aqui aparecem 97, porque o save grava em separado partes que a lista junta.' }),
      el('table', { className: 'dados' }, el('tbody', {}, ...dado('thresholds').thresholds.map((t) => el('tr', {}, el('th', { scope: 'row', texto: CEM[t.category] || t.category }), el('td', { texto: t.category === 'Main Story Missions' ? `${princ.filter((i) => i.feita).length} de 97 no save` : `meta ${t.required_for_100}${t.total_in_game > t.required_for_100 ? ` (existem ${t.total_in_game})` : ''}` }))))));
    c.replaceChildren(filtros, spoiler, busca, ...blocos, ...(q ? [] : [cem]));
    if (foco) { const b = $('busca'); b.focus(); b.setSelectionRange(b.value.length, b.value.length); }
  }

  // ---------- mapa ----------
  function itensNoMapa() {
    let todos = ver(st.res.itens);
    if (st.aba === 'capitulos' && st.ocultarFeitas) todos = todos.filter((i) => !i.feita || i.id === st.escolhido);
    if (st.aba === 'capitulos') return todos.filter((i) => st.filtro === 'todos' ? Regras.PRIORIDADE.includes(i.estado) || i.estado === 'concluida' : i.capitulo === st.filtro);
    return todos.filter((i) => Regras.PRIORIDADE.includes(i.estado) || i.id === st.escolhido);
  }
  function desenharMapa() {
    const l = st.save?.estado || st.aba === 'capitulos' ? itensNoMapa() : [];
    mapa.mostrarPinos(l.map((i) => ({ i, p: lugar(i) })).filter((x) => x.p).map(({ i, p }) => ({ id: i.id, nome: `${nome(i)} (${Regras.ESTADOS[i.estado].nome})`, estado: i.estado, regiao: i.inicio.precisao === 'regiao', ...p })), st.escolhido);
  }
  const CAP_NO_TEXTO = /Chapter (\d)/g;
  const camadaVisivel = (l) => !st.antiSpoiler || [...`${l.name} ${l.description || ''}`.matchAll(CAP_NO_TEXTO)].every((m) => Number(m[1]) <= (capitulo() ?? 1));
  // Grupo com setinha. Fechado, ainda mostra quantas camadas dele estão ligadas no mapa.
  function grupoCamadas(chave, titulo, linhas) {
    const conta = el('small');
    const contar = () => { const n = caixa.querySelectorAll('input:checked').length; conta.textContent = n ? `${n} no mapa` : ''; };
    const caixa = el('details', { className: 'grupo-camadas', open: st.gruposAbertos.has(chave), ontoggle: () => { caixa.open ? st.gruposAbertos.add(chave) : st.gruposAbertos.delete(chave); guardar('gruposAbertos', [...st.gruposAbertos]); }, onchange: contar }, el('summary', {}, titulo, conta), ...linhas);
    contar();
    return caixa;
  }
  function desenharCamadas() {
    const t = dado('l10n'), cat = dado('categories'), porKind = new Map();
    for (const l of dado('locations')) if (camadaVisivel(l)) (porKind.get(l.kind) || porKind.set(l.kind, []).get(l.kind)).push(l);
    const ligar = (chave, pontos) => { if (st.camadas.has(chave)) mapa.camada(chave, pontos()); else mapa.camada(chave, null); };
    const conteudo = (l) => () => el('div', { className: 'balao' }, el('strong', { texto: t.names?.[l.name] || l.name }), el('p', { texto: t.items[l.id]?.d || l.description || '' }), el('small', { texto: t.kinds[l.kind] || l.kind }));
    const caixas = cat.groups.map((g) => grupoCamadas(g, t.groups?.[g] || g, cat.kinds.filter((k) => k.group === g && porKind.has(k.key)).map((k) => {
      const pontos = () => porKind.get(k.key).map((l) => ({ x: l.x, y: l.y, cor: k.colour || '#dcebec', conteudo: conteudo(l) })); ligar(k.key, pontos);
      return el('label', {}, el('input', { type: 'checkbox', checked: st.camadas.has(k.key), onchange: (ev) => { ev.target.checked ? st.camadas.add(k.key) : st.camadas.delete(k.key); ligar(k.key, pontos); } }), el('i', { style: `background:${/^#[0-9a-f]{3,8}$/i.test(k.colour) ? k.colour : '#dcebec'}` }), t.kinds[k.key] || k.name, el('small', { texto: String(porKind.get(k.key).length) }));
    })));
    const g6 = dado('marcadores').markers, pontos6 = () => g6.map((m) => ({ x: m.x * 1024, y: m.y * 1024, cor: '#b9a7ff', conteudo: () => el('div', { className: 'balao' }, el('strong', { texto: m.name }), el('p', { texto: 'Posição imprecisa: nesta fonte o erro típico é de umas 200 unidades do mapa.' }), el('small', { texto: 'GTA6Maps' })) })); ligar('gta6maps', pontos6);
    $('lista-camadas').replaceChildren(...caixas, grupoCamadas('outra-fonte', 'Outra fonte', [el('label', {}, el('input', { type: 'checkbox', checked: st.camadas.has('gta6maps'), onchange: (ev) => { ev.target.checked ? st.camadas.add('gta6maps') : st.camadas.delete('gta6maps'); ligar('gta6maps', pontos6); } }), el('i', { style: 'background:#b9a7ff' }), 'GTA6Maps (posição imprecisa)', el('small', { texto: String(g6.length) }))]));
  }

  // ---------- cartão da missão ----------
  function escolher(id, { voar = true } = {}) {
    const i = st.res.porId.get(id); if (!i || !ver([i]).length) return;
    st.escolhido = id; if (matchMedia('(max-width: 760px)').matches) recolher(true);
    desenhar(); const p = lugar(i); if (voar && p) mapa.voar(p.x, p.y, i.inicio.precisao === 'regiao' ? 4 : 5);
  }
  function fecharCartao() { const id = st.escolhido; st.escolhido = null; desenhar(); if (id) document.querySelector(`.missao[data-id="${id}"]`)?.focus(); }
  function desenharCartao() {
    const c = $('cartao'), i = st.escolhido && st.res.porId.get(st.escolhido); c.hidden = !i; if (!i) return;
    const e = st.save?.estado, j = i.janela, campos = [['Capítulo', String(i.capitulo)]];
    campos.push(['Janela de horário', !j ? 'Qualquer hora' : `${j.exata ? '' : `${hora2(...j.de.split(':'))}–${hora2(...j.ate.split(':'))}, `}${j.texto}${i.estado === 'horario' ? `. Abre em ${Regras.textoEspera(i.espera)} de jogo` : e && e.hora !== null && ['urgente', 'livre', 'historia'].includes(i.estado) ? '. Aberta agora' : ''}`]);
    const req = i.requer.length ? el('ul', {}, ...i.requer.map((r) => { const x = st.res.porId.get(r.split('#')[0]), ok = !i.falta.includes(r) && !!e; return el('li', { className: ok ? 'ok' : '' }, icone(ok ? 'concluida' : 'bloqueada', 14), elo(x.id), r.includes('#') ? ' (primeira parte)' : ''); })) : el('span', { texto: 'Nenhum' });
    const prazo = i.somem && !['concluida', 'perdida'].includes(i.estado) ? (i.semPrazo ? 'Não expira com a história.' : i.incerta ? 'O jogo oferece por tempo limitado; o save não mostra se ela já apareceu.' : i.somem.missao ? `Some quando você começa ${nome(st.res.porId.get(i.somem.missao))}.` : `Some no fim do capítulo ${i.somem.fimDoCapitulo}.`) : null;
    if (prazo) campos.push(['Prazo', prazo]);
    const p = lugar(i), obs = [];
    if (i.requerInferido) obs.push('Pré-requisito deduzido pela ordem da história.');
    if (i.inferido) obs.push('Ponto de não retorno deduzido: o guia diz que ela só abre com o resto do capítulo feito.');
    if (i.capituloInferido) obs.push('Capítulo aproximado.');
    if (i.prova && i.manual === null) obs.push(i.prova.nota);
    else if (i.deduzida && i.manual === null) obs.push('O save não registra esta missão, mas a seguinte da fila já foi feita.');
    else if (!i.partes.length) obs.push((['perdida', 'semRegistro'].includes(i.estado) ? 'O save não registra esta missão. Se você fez, marque à mão.' : 'O save não registra esta missão. Marque à mão quando terminar.'));
    c.replaceChildren(
      el('header', {}, icone(i.estado, 26), el('div', {}, el('h2', { texto: nome(i) }), i.tituloPt ? el('p', { className: 'original', texto: i.titulo }) : null, el('p', { className: 'estado ' + i.estado, texto: Regras.ESTADOS[i.estado].nome + (i.manual !== null ? ' (marcada por você)' : '') })), el('button', { type: 'button', className: 'fechar', 'aria-label': 'Fechar', texto: '×', onclick: fecharCartao })),
      el('dl', {}, ...campos.flatMap(([a, b]) => [el('dt', { texto: a }), el('dd', { texto: b })]), el('dt', { texto: 'Pré-requisitos' }), el('dd', {}, req), el('dt', { texto: 'Como começa' }), el('dd', { texto: i.comoComeca }), el('dt', { texto: 'O que fazer' }), el('dd', { texto: i.oQueFazer }),
        el('dt', { texto: 'Onde' }), el('dd', { texto: p ? `${i.inicio.nome}. ${i.inicio.precisao === 'regiao' ? 'O pino mostra só a região.' : 'Local aproximado.'}` : 'Sem ponto no mapa: siga o marcador ou a ligação no jogo.' })),
      obs.length ? el('p', { className: 'nota', texto: obs.join(' ') }) : '',
      el('div', { className: 'linha' }, el('button', { type: 'button', className: i.feita ? '' : 'principal', texto: i.feita ? 'Desmarcar' : 'Marcar como concluída', onclick: () => marcar(i, !i.feita) }), i.manual !== null ? el('button', { type: 'button', texto: 'Voltar ao que diz o save', onclick: () => marcar(i, i.doSave) }) : null, p ? el('button', { type: 'button', texto: 'Ver no mapa', onclick: () => mapa.voar(p.x, p.y, 5) }) : null),
      el('div', { className: 'linha rodape' }, el('p', { className: 'fonte', texto: `Fonte: ${i.fonte}` }), el('button', { type: 'button', className: 'elo', texto: 'Algo errado aqui?', onclick: () => abrirRelato(i) })));
  }

  // ---------- relato de erro ----------
  const contato = globalThis.RADAR_CONTATO || {}, titulos = () => missaoDoRelato ? `Missão errada: ${nome(missaoDoRelato)}` : 'Erro no radar';
  let missaoDoRelato = null;
  function textoDoRelato() {
    const s = st.save, e = s?.estado, i = missaoDoRelato, pct = s?.cabecalho?.porcentagem, conta = {};
    for (const x of st.res.itens) conta[x.estado] = (conta[x.estado] || 0) + 1;
    const save = !s ? ['Save: nenhum aberto'] : [`Save: ${st.ehExemplo ? 'de exemplo' : s.formato}, leitura ${s.modo === 'cabecalho' ? 'só do cabeçalho (sem chave)' : 'completa'}`, `Capítulo ${e?.capitulo ?? '?'}, ${e && e.hora !== null ? hora2(e.hora, e.minuto) : 'hora desconhecida'}${pct === undefined ? '' : `, ${pct}%`}`, 'Missões: ' + Object.entries(conta).map(([k, n]) => `${k} ${n}`).join(', ')];
    const marca = (r) => `0x${SaveParser.hex8(r)}: ${e?.registros.has(r) ? 'no registro' : e?.medalhas.has(r) ? 'só na estatística' : e?.marcadores.has(r) ? 'só no marcador' : 'ausente'}`;
    const missao = i && [`Missão: ${i.titulo} (${i.id}), capítulo ${i.capitulo}`, `O radar diz: ${i.estado}${i.manual !== null ? ', marcada à mão' : ''}`, ...(i.partes.length ? i.partes.flatMap((p) => p.registros.map(marca)) : ['Sem registro conhecido no save']), ...(i.falta?.length ? [`Falta: ${i.falta.join(', ')}`] : [])];
    return Relato.montar($('relato-texto').value, { versao: contato.versao || '?', navegador: Relato.navegador(), origem: location.protocol === 'file:' ? 'arquivo no computador' : 'site', save, missao });
  }
  function abrirRelato(i = null) {
    missaoDoRelato = i; $('config').open = false; $('relato-texto').value = ''; $('relato-aviso').textContent = '';
    $('relato-titulo').textContent = i ? `Algo errado em ${nome(i)}?` : 'Relatar um erro';
    $('relato-github').hidden = !contato.github; $('relato-email').hidden = !contato.email; $('relato-copiar').className = contato.github || contato.email ? '' : 'principal';
    $('relato-previa').textContent = textoDoRelato(); $('relato').showModal(); $('relato-texto').focus();
  }
  async function copiarRelato() { try { await navigator.clipboard.writeText(textoDoRelato()); return true; } catch { return false; } }
  $('relatar').addEventListener('click', () => abrirRelato());
  $('relato-texto').addEventListener('input', () => { $('relato-previa').textContent = textoDoRelato(); });
  $('relato-copiar').addEventListener('click', async () => { $('relato-aviso').textContent = (await copiarRelato()) ? 'Copiado. Cole na mensagem para quem cuida do projeto.' : 'O navegador não deixou copiar. Selecione o texto acima e use Ctrl+C.'; });
  $('relato-github').addEventListener('click', () => { const t = textoDoRelato(); copiarRelato(); open(Relato.enderecoGithub(contato.github, titulos(), t), '_blank', 'noopener'); $('relato-aviso').textContent = 'O GitHub abriu com o texto pronto. É preciso ter conta e confirmar o envio lá.'; });
  $('relato-email').addEventListener('click', () => { const t = textoDoRelato(); copiarRelato(); location.href = Relato.enderecoEmail(contato.email, titulos(), t); });

  // ---------- chave dos saves ----------
  const chaveDoArquivo = globalThis.RADAR_CHAVE;
  function usarChave() {
    const minha = lembrar('chave', null); globalThis.RADAR_CHAVE = minha || chaveDoArquivo;
    $('chave-apagar').hidden = !minha; $('chave').value = '';
    $('chave-nota').textContent = minha ? 'Chave guardada só neste navegador.' : chaveDoArquivo ? 'Usando a chave do arquivo chave-local.js.' : 'O jogo cifra os saves. Sem a chave, o radar só lê o cabeçalho. Cole a chave (64 letras e números) e o IV (32).';
  }
  const reler = async () => { if (st.save && !st.ehExemplo) await receber(st.save.bruto, { extra: st.extra }); };
  $('chave-guardar').addEventListener('click', async () => {
    const nova = Relato.lerChave($('chave').value), antes = lembrar('chave', null);
    if (!nova) { avisar('Não achei a chave nesse texto. São dois códigos: um com 64 e outro com 32 letras e números.'); return; }
    guardar('chave', nova); usarChave();
    try { await reler(); avisar('Chave guardada.'); } catch { guardar('chave', antes); usarChave(); avisar('Essa chave não abre o seu save. Continuei com a anterior.'); }
  });
  $('chave-apagar').addEventListener('click', async () => { guardar('chave', null); usarChave(); await reler(); avisar('Chave apagada deste navegador.'); });
  usarChave();

  // ---------- tela ----------
  function desenhar() {
    const corpo = $('painel-corpo'), rolagem = corpo.scrollTop, focado = document.activeElement?.dataset?.id;
    desenharTopo(); desenharAlertas(); if (st.aba === 'radar') desenharRadar(); if (st.aba === 'capitulos') desenharCapitulos();
    desenharMapa(); desenharCartao(); corpo.scrollTop = rolagem;
    if (focado) document.querySelector(`.missao[data-id="${focado}"]`)?.focus({ preventScroll: true });
  }
  const ABAS = ['radar', 'capitulos', 'inspetor'];
  function trocarAba(a) {
    st.aba = a; guardar('aba', a); document.body.dataset.aba = a;
    for (const x of ABAS) { const s = x === a; $('aba-' + x).setAttribute('aria-selected', String(s)); $('aba-' + x).tabIndex = s ? 0 : -1; $('corpo-' + x).hidden = !s; }
    $('painel-corpo').scrollTop = 0; recolher(false); desenhar(); if (a === 'inspetor') inspetor.desenhar(); mapa.ajustar();
  }
  function recolher(sim) { $('painel').classList.toggle('recolhido', sim); $('puxador').setAttribute('aria-expanded', String(!sim)); $('puxador').textContent = sim ? 'Abrir painel' : 'Recolher painel'; }
  let relogioAviso; function avisar(t) { $('aviso').textContent = t; $('aviso').hidden = false; clearTimeout(relogioAviso); relogioAviso = setTimeout(() => { $('aviso').hidden = true; }, 6000); }

  ABAS.forEach((a, n) => {
    $('aba-' + a).addEventListener('click', () => trocarAba(a));
    $('aba-' + a).addEventListener('keydown', (ev) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[ev.key]; if (d) { const b = ABAS[(n + d + ABAS.length) % ABAS.length]; trocarAba(b); $('aba-' + b).focus(); } });
  });
  $('puxador').addEventListener('click', () => recolher(!$('painel').classList.contains('recolhido')));
  $('vincular').onclick = vincular;
  $('exemplo').addEventListener('click', carregarExemplo);
  $('abrir-arquivo').addEventListener('click', async () => {
    $('menu-abrir').open = false;
    if (!window.showOpenFilePicker) { $('arquivo').click(); return; }
    try { const [h] = await showOpenFilePicker({ id: 'saves-gta6' }); await acompanhar(h); } catch (e) { if (e.name !== 'AbortError') $('arquivo').click(); }
  });
  $('arquivo').addEventListener('change', (ev) => { if (ev.target.files[0]) umaVez(ev.target.files[0]); ev.target.value = ''; });
  $('desvincular').addEventListener('click', () => { vigia.desligar(); VigiaDeSave.esquecerAlvo().catch(() => {}); alvoLembrado = null; st.reconectar = false; desenhar(); $('desvincular').hidden = true; $('menu-abrir').open = false; $('vincular').textContent = 'Vincular pasta de saves'; $('vincular').onclick = vincular; sinal('parado', 'Sem acompanhar'); });
  $('slot').addEventListener('change', (ev) => vigia.fixarSlot(ev.target.value));
  const mudarFundo = (v) => { st.fundo = v; guardar('fundo', v); pintarFundo(); };
  $('fundo').addEventListener('click', () => mudarFundo(st.fundo === 'night' ? 'day' : 'night'));
  $('config-dia').addEventListener('change', (ev) => mudarFundo(ev.target.checked ? 'day' : 'night'));
  $('config-spoiler').checked = st.antiSpoiler; $('config-spoiler').addEventListener('change', (ev) => mudarSpoiler(ev.target.checked));
  function pintarFundo() { mapa.fundo(st.fundo); $('config-dia').checked = st.fundo === 'day'; $('fundo').textContent = st.fundo === 'night' ? 'Ver de dia' : 'Ver de noite'; $('fundo').setAttribute('aria-pressed', String(st.fundo === 'day')); }
  $('ir-save').addEventListener('click', () => { const p = st.save?.estado?.posicao; if (p) mapa.voar(p.x, p.y, 5); });
  document.addEventListener('keydown', (ev) => { if (ev.key !== 'Escape' || $('relato').open) return; const m = document.querySelector('details.menu[open]'); if (m) { m.open = false; m.querySelector('summary').focus(); } else if (st.escolhido) fecharCartao(); });
  document.addEventListener('click', (ev) => { for (const m of document.querySelectorAll('details.menu[open]')) if (!m.contains(ev.target)) m.open = false; });

  let dentro = 0; const temArquivo = (ev) => [...(ev.dataTransfer?.types || [])].includes('Files');
  addEventListener('dragenter', (ev) => { if (temArquivo(ev)) { dentro++; $('solte').hidden = false; } });
  addEventListener('dragleave', () => { if (--dentro <= 0) { dentro = 0; $('solte').hidden = true; } });
  addEventListener('dragover', (ev) => ev.preventDefault());
  addEventListener('drop', async (ev) => {
    ev.preventDefault(); dentro = 0; $('solte').hidden = true; const item = ev.dataTransfer.items[0], arquivo = ev.dataTransfer.files[0]; if (!item) return;
    // Pasta solta também pode ser acompanhada ao vivo, onde o navegador deixa.
    let h = null; try { h = await item.getAsFileSystemHandle?.(); } catch { /* sem suporte */ }
    if (h?.kind === 'directory') await acompanhar(h); else if (arquivo) await umaVez(arquivo);
  });
  addEventListener('resize', () => mapa.ajustar());
  // O navegador atrasa os relógios da aba escondida atrás do jogo: relê assim que ela volta.
  const voltou = () => { if (!document.hidden) vigia.volta(); };
  document.addEventListener('visibilitychange', voltou); addEventListener('focus', voltou);

  recalcular(); pintarFundo(); desenharCamadas(); trocarAba(ABAS.includes(st.aba) ? st.aba : 'radar'); retomar(); buscarAoVivo();
  globalThis.RADAR_APP = { st, receber, umaVez, acompanhar, escolher, trocarAba, mapa };
})();

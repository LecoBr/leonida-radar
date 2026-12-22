/* regras.js: decide o estado de cada missão a partir do save. Sem DOM, sem rede. */
(function (raiz) {
  'use strict';

  const ESTADOS = {
    urgente:     { nome: 'Secundária perdível', forma: '▲', grupo: 'Urgente: some se a história avançar' },
    historia:    { nome: 'Missão da história', forma: '◆', grupo: 'História: próximo passo' },
    horario:     { nome: 'Aguardando horário', forma: '◷', grupo: 'Aguardando horário' },
    livre:       { nome: 'Disponível, sem pressa', forma: '●', grupo: 'Sem pressa: não expiram' },
    concluida:   { nome: 'Concluída', forma: '✓', grupo: 'Concluídas' },
    bloqueada:   { nome: 'Ainda não liberada', forma: '○', grupo: 'Ainda não liberadas' },
    semRegistro: { nome: 'Sem registro no save', forma: '–', grupo: 'Sem registro no save' },
    perdida:     { nome: 'Prazo encerrado', forma: '×', grupo: 'Prazo encerrado' },
    futura:      { nome: 'Capítulo futuro', forma: '·', grupo: 'Capítulos futuros' },
  };

  // Minutos até a janela abrir; 0 se já está aberta. A janela pode atravessar a meia-noite.
  function esperaDaJanela(janela, hora, minuto = 0) {
    if (!janela || hora === null || hora === undefined) return 0;
    const m = (t) => { const [h, x] = t.split(':').map(Number); return h * 60 + (x || 0); };
    const de = m(janela.de), ate = m(janela.ate), agora = hora * 60 + minuto;
    const aberta = de <= ate ? agora >= de && agora < ate : agora >= de || agora < ate;
    return aberta ? 0 : (de - agora + 1440) % 1440;
  }

  const temRegistro = (partes, e) => partes.length > 0 && partes.every((p) => p.registros.some((r) => e.registros.has(r) || e.medalhas.has(r)) || (p.dono && e.medalhas.has(p.dono)));
  const temMarcador = (partes, e) => partes.some((p) => p.registros.some((r) => { const f = e.marcadores.get(r); return f !== undefined && (f & 0x100) && !(f & 0x80); }));

  /** Junta dados + save + marcas manuais. Devolve { itens, porId, capitulo, alertas, semSave }. */
  function avaliar({ missoes, perdiveis, secundarias }, estado, manuais = {}) {
    const itens = [], porId = new Map(), cap = estado?.capitulo ?? null;
    const novo = (m, tipo) => {
      const prova = estado?.provas?.get(m.id) || null, doSave = estado ? prova?.valor === 'feita' || temRegistro(m.partes || [], estado) : false, manual = manuais[m.id];
      const i = { ...m, tipo, prova, doSave, manual: manual === undefined ? null : manual, feita: manual ?? doSave, espera: 0, falta: [], estado: null };
      itens.push(i); porId.set(m.id, i); return i;
    };
    missoes.forEach((m) => novo(m, m.somem ? 'perdivel' : m.opcional ? 'secundaria' : 'historia'));
    perdiveis.forEach((m) => novo(m, 'perdivel'));
    secundarias.forEach((m) => novo(m, 'secundaria'));

    // provadaPor: etapa sem registro que só pode ter sido feita se a seguinte da fila já foi.
    for (const i of [...itens].reverse()) if (i.provadaPor && porId.get(i.provadaPor).feita) { i.doSave = true; i.feita = i.manual ?? true; i.deduzida = true; }

    const feita = (id) => !!porId.get(id)?.feita;
    // Uma principal de capítulo já encerrado conta como cumprida mesmo sem registro.
    // "id#1" pede só a primeira parte de uma missão dividida em partes.
    const cumprida = (ref) => {
      const [id, parte] = ref.split('#'), m = porId.get(id);
      if (parte && m && m.manual === null && temRegistro([m.partes[parte - 1]], estado)) return true;
      return !m || m.feita || (cap !== null && m.tipo === 'historia' && m.capitulo < cap);
    };

    for (const i of itens) {
      if (i.feita) { i.estado = 'concluida'; continue; }
      if (cap === null) { i.estado = 'bloqueada'; continue; }
      if (i.capitulo > cap) { i.estado = 'futura'; continue; }
      if (i.prova?.valor === 'perdida') { i.estado = 'perdida'; i.confirmada = true; continue; }
      if (i.tipo === 'historia') {
        if (i.capitulo < cap) { i.estado = 'semRegistro'; continue; }
        i.falta = (i.requer || []).filter((r) => !cumprida(r));
        i.estado = !i.falta.length || temMarcador(i.partes, estado) ? 'historia' : 'bloqueada';
        continue;
      }
      if (i.tipo === 'perdivel') {
        const passou = i.somem.missao ? feita(i.somem.missao) || cap > i.capitulo : cap > i.somem.fimDoCapitulo;
        // Se a missão costuma deixar registro e ele não está lá, a perda é certa.
        if (passou && !i.semPrazo) { i.estado = 'perdida'; i.confirmada = i.partes.length > 0 && i.manual === null; continue; }
      }
      if (i.ate && cumprida(i.ate)) { i.estado = 'semRegistro'; continue; }
      const obj = (i.partes || []).flatMap((p) => p.registros).map((r) => estado.objetivos.get(r)).find((x) => x !== undefined);
      if (obj === 0 && i.tipo === 'perdivel') { i.estado = 'perdida'; i.confirmada = true; continue; }
      i.falta = (i.requer || []).filter((r) => !cumprida(r));
      const marcada = temMarcador(i.partes || [], estado) || obj === 1 || obj === 2;
      if (!marcada && (i.falta.length || i.soComMarcador)) { i.estado = 'bloqueada'; continue; }
      i.confirmada = marcada;
      i.espera = esperaDaJanela(i.janela, estado.hora, estado.minuto);
      i.estado = i.espera > 0 ? 'horario' : i.tipo === 'perdivel' && !i.semPrazo && !i.incerta ? 'urgente' : 'livre';
    }
    return { itens, porId, capitulo: cap, alertas: alertar(itens, cap), semSave: !estado };
  }

  // Tudo que ainda falta até a missão abrir, contando os pré-requisitos dos pré-requisitos.
  function faltaAte(porId, id, vistos = new Set()) {
    for (const r of porId.get(id)?.falta || []) { const x = r.split('#')[0]; if (!vistos.has(x)) { vistos.add(x); faltaAte(porId, x, vistos); } }
    return vistos;
  }

  // Perdíveis ainda possíveis (urgentes, aguardando horário ou por liberar) que somem ao começar a missão dada.
  function queSomemCom(itens, missao) {
    return itens.filter((i) => i.tipo === 'perdivel' && !i.semPrazo && !i.incerta && ['urgente', 'horario', 'bloqueada'].includes(i.estado)
      && (i.somem.missao === missao.id || (missao.fechaCapitulo && (i.somem.missao ? i.capitulo === missao.capitulo : i.somem.fimDoCapitulo === missao.capitulo))));
  }

  function alertar(itens, cap) {
    if (cap === null) return [];
    const nome = (i) => i.tituloPt || i.titulo, saida = [];
    for (const m of itens) {
      if (m.tipo !== 'historia' || m.estado !== 'historia') continue;
      const somem = queSomemCom(itens, m).filter((x) => m.fechaCapitulo || !x.semAlerta);
      if (m.fechaCapitulo) {
        const n = somem.length;
        saida.push({
          nivel: 'fim', missao: m.id, somem: somem.map((x) => x.id),
          texto: `⚠️ ATENÇÃO: Iniciar ${nome(m)} encerrará o Capítulo ${m.capitulo}. ` + (n === 0 ? 'Nenhuma missão perdível pendente.'
            : n === 1 ? 'Conclua a 1 missão secundária abaixo antes de ir até ela!' : `Conclua as ${n} missões secundárias abaixo antes de ir até ela!`),
        });
      } else if (somem.length) {
        saida.push({ nivel: 'meio', missao: m.id, somem: somem.map((x) => x.id), texto: `⚠️ ATENÇÃO: Iniciar ${nome(m)} faz sumir: ${somem.map(nome).join(', ')}.` });
      }
    }
    return saida.sort((a, b) => (a.nivel === 'fim' ? 0 : 1) - (b.nivel === 'fim' ? 0 : 1));
  }

  // Anti-spoiler: tudo que lista, mapa e busca mostram passa por aqui.
  function visiveis(itens, { capitulo, antiSpoiler }) {
    if (!antiSpoiler) return itens;
    const teto = capitulo ?? 1;
    return itens.filter((i) => i.capitulo <= teto || i.feita); // o que você já fez não é spoiler
  }

  // Busca sem acento e sem maiúscula, por título, pessoa, lugar e jeito de começar. Todas as palavras precisam aparecer.
  const simples = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function combina(i, busca) {
    const alvo = simples([i.titulo, i.tituloPt, i.pessoa, i.inicio?.nome, i.comoComeca].filter(Boolean).join(' '));
    return simples(busca).split(/\s+/).filter(Boolean).every((p) => alvo.includes(p));
  }

  const PRIORIDADE = ['urgente', 'historia', 'horario', 'livre'];
  const textoEspera = (min) => (min >= 60 ? `${Math.floor(min / 60)}h${String(min % 60).padStart(2, '0')}` : `${min} min`);

  const api = { ESTADOS, PRIORIDADE, avaliar, visiveis, combina, esperaDaJanela, queSomemCom, faltaAte, textoEspera };
  raiz.Regras = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

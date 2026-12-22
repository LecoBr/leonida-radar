/* inspetor.js: aba "Inspetor de Save". Mostra o que foi decodificado e deixa mapear campos à mão. Desenha só o que está aberto. */
(function (raiz) {
  'use strict';
  const P = raiz.SaveParser, PAGINA = 100, LINHAS = 24;
  const el = (tag, props = {}, ...filhos) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === 'texto') e.textContent = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v);
    }
    e.append(...filhos.filter((f) => f !== null && f !== undefined)); return e;
  };
  const nome = (k) => P.SECOES[k] || P.NOMES[k] || '';
  const curto = (v) => (typeof v === 'string' ? JSON.stringify(v) : v && typeof v === 'object' ? (typeof v.$data === 'string' && Object.keys(v).length === 1 ? v.$data : Array.isArray(v) ? `lista com ${v.length}` : `${Object.keys(v).length} campos`) : String(v));
  const abrivel = (v) => v && typeof v === 'object' && !(typeof v.$data === 'string' && Object.keys(v).length === 1);
  const PARTES = { resumo: 'Resumo', chaves: 'Chaves', textos: 'Textos', hex: 'Bytes', mapear: 'Mapeamento' };

  class Inspetor {
    constructor(caixa, { nomes, pegarMapa, salvarMapa }) { Object.assign(this, { caixa, nomes, pegarMapa, salvarMapa, parte: 'resumo', save: null, offset: 0, fonteHex: 'corpo' }); }
    mostrar(save) { this.save = save; if (!this.caixa.hidden) this.desenhar(); }
    desenhar() {
      const botoes = Object.entries(PARTES).map(([k, t]) => el('button', { type: 'button', texto: t, 'aria-pressed': String(this.parte === k), onclick: () => { this.parte = k; this.desenhar(); } }));
      const corpo = el('div', { className: 'insp' });
      this.caixa.replaceChildren(el('div', { className: 'filtros' }, ...botoes), corpo);
      if (!this.save && this.parte !== 'mapear') { corpo.append(el('p', { className: 'vazio', texto: 'Carregue um save para ver o que há dentro dele.' })); return; }
      this[this.parte](corpo);
    }

    resumo(c) {
      const s = this.save, h = s.cabecalho, e = s.estado, linhas = [['Formato', s.formato === 'ASAV' ? 'ASAV, o arquivo gravado pelo jogo' : s.formato], ['Tamanho', `${s.bruto.length.toLocaleString('pt-BR')} bytes`]];
      if (h) linhas.push(['Título', h.titulo + (h.automatico ? ' (automático)' : '')], ['Espaço', h.slot], ['Gravado em', new Date(h.data).toLocaleString('pt-BR')], ['História', `${h.porcentagem.toLocaleString('pt-BR')}%`]);
      if (e) linhas.push(['Capítulo', e.capitulo ?? 'não encontrado'], ['Hora', e.hora === null ? 'não encontrada' : `${String(e.hora).padStart(2, '0')}:${String(e.minuto).padStart(2, '0')}, dia ${e.dia}/${e.mes}`],
        ['Posição no mapa', e.posicao ? `x ${e.posicao.x.toFixed(1)}, y ${e.posicao.y.toFixed(1)}` : 'não encontrada'], ['Registros de missão', e.registros.size], ['Marcadores', e.marcadores.size], ['Objetivos secundários', e.objetivos.size], ['Missões com medalha', e.medalhas.size]);
      if (s.mapeados.length) linhas.push(['Lidos do seu mapeamento', s.mapeados.join(', ')]);
      c.append(el('table', { className: 'dados' }, el('tbody', {}, ...linhas.map(([a, b]) => el('tr', {}, el('th', { scope: 'row', texto: a }), el('td', { texto: b }))))));
      if (!e) { c.append(el('p', { className: 'nota', texto: 'Sem a chave dos saves (em Configurações) só dá para ler o cabeçalho.' })); return; }
      const tipos = { 1: 'história', 2: 'opcional', 3: 'história e opcional' };
      const reg = [...e.registros].map(([id, t]) => [this.nomes(id), '0x' + P.hex8(id), tipos[t] || t]).sort((a, b) => (a[0] ? 0 : 1) - (b[0] ? 0 : 1) || String(a[0]).localeCompare(b[0] || ''));
      const sem = reg.filter((r) => !r[0]).length;
      c.append(el('h3', { texto: 'Registros de missão' }), el('p', { className: 'nota', texto: `${reg.length - sem} com nome conhecido, ${sem} sem nome. São tarefas que o jogo grava só como código.` }),
        el('table', { className: 'dados' }, el('thead', {}, el('tr', {}, ...['Nome', 'Código', 'Conta como'].map((t) => el('th', { scope: 'col', texto: t })))), el('tbody', {}, ...reg.map((r) => el('tr', {}, el('td', { texto: r[0] || 'sem nome', className: r[0] ? '' : 'apagado' }), el('td', { className: 'mono', texto: r[1] }), el('td', { texto: r[2] }))))));
    }

    chaves(c) {
      if (!this.save.estado) { c.append(el('p', { className: 'vazio', texto: 'As chaves só aparecem com o save decifrado.' })); return; }
      const saida = el('div', { className: 'arvore' }), busca = el('input', { type: 'search', placeholder: 'Nome, 0xhash ou valor', 'aria-label': 'Buscar nas chaves', value: this.busca || '' });
      let espera; const rodar = () => { this.busca = busca.value.trim(); saida.replaceChildren(...(this.busca ? this.procurar(this.busca) : Object.entries(this.save.secoes).sort((a, b) => (nome(a[0]) ? 0 : 1) - (nome(b[0]) ? 0 : 1)).map(([k, v]) => this.no(k, v, k)))); };
      busca.addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(rodar, 250); });
      c.append(busca, el('p', { className: 'nota', texto: 'Um nome digitado também é procurado pelo código (joaat) que o jogo usa. Clique num valor numérico para mapear.' }), saida); rodar();
    }
    no(k, v, caminho) {
      const titulo = [el('code', { texto: k }), nome(k) && k !== nome(k) ? el('span', { className: 'conhecido', texto: nome(k) }) : null];
      if (!abrivel(v)) return el('div', { className: 'folha' }, ...titulo, typeof v === 'number' ? el('button', { type: 'button', className: 'valor', texto: curto(v), title: 'Mapear este valor', onclick: () => { this.rascunho = caminho; this.parte = 'mapear'; this.desenhar(); } }) : el('span', { className: 'valor', texto: curto(v) }));
      const d = el('details', {}, el('summary', {}, ...titulo, el('span', { className: 'valor', texto: curto(v) }))); let feito = false;
      d.addEventListener('toggle', () => {
        if (!d.open || feito) return; feito = true;
        const ent = Object.entries(v); let n = 0;
        const mais = el('button', { type: 'button', className: 'mais', onclick: () => por() });
        const por = () => { mais.remove(); d.append(...ent.slice(n, n + PAGINA).map(([a, b]) => this.no(a, b, `${caminho}/${a}`))); n += PAGINA; if (n < ent.length) { mais.textContent = `Mostrar mais (${ent.length - n})`; d.append(mais); } };
        por();
      });
      return d;
    }
    procurar(q) {
      const alvo = q.toLowerCase(), h = '0x' + P.hex8(P.joaat(q)), h2 = '0x' + P.hex8(P.joaat(alvo)), achados = [];
      const bate = (t) => { t = String(t).toLowerCase(); return t.includes(alvo) || t.includes(h) || t.includes(h2); };
      const andar = (v, caminho) => {
        for (const k in v) {
          if (achados.length >= 200) return;
          const f = v[k], p = caminho ? `${caminho}/${k}` : k;
          if (bate(k) || (nome(k) && bate(nome(k))) || (!abrivel(f) && bate(curto(f)))) achados.push([p, k, f]);
          if (abrivel(f)) andar(f, p);
        }
      };
      andar(this.save.secoes, '');
      return achados.length ? [el('p', { className: 'nota', texto: achados.length >= 200 ? 'Primeiros 200 resultados.' : `${achados.length} resultado(s).` }), ...achados.map(([p, k, v]) => el('div', { className: 'achado' }, el('small', { className: 'mono', texto: p }), this.no(k, v, p)))] : [el('p', { className: 'vazio', texto: 'Nada encontrado.' })];
    }

    textos(c) {
      const b = this.save.corpo || this.save.bruto, todos = P.extrairTextos(b, { limite: 20000 }), com = todos.filter((t) => t.prefixo && t.texto.length < 160);
      c.append(el('p', { className: 'nota', texto: `Procura no arquivo por ${P.PREFIXOS.join(', ')}. ${com.length ? com.length + ' trecho(s) encontrado(s).' : 'Nada encontrado: este save guarda os nomes como códigos (joaat), não como texto. Por isso o app lê as chaves por código.'}` }));
      if (com.length) c.append(el('table', { className: 'dados' }, el('tbody', {}, ...com.slice(0, 200).map((t) => el('tr', {}, el('td', {}, el('button', { type: 'button', className: 'mono elo', texto: '0x' + P.hex8(t.offset), onclick: () => { this.offset = t.offset; this.parte = 'hex'; this.desenhar(); } })), el('td', { className: 'mono', texto: t.texto }))))));
    }

    hex(c) {
      const fontes = { corpo: this.save.corpo, bruto: this.save.bruto }; if (!fontes[this.fonteHex]) this.fonteHex = 'bruto';
      const b = fontes[this.fonteHex], tam = LINHAS * 8, tela = el('pre', { className: 'hex', tabIndex: 0 });
      const campo = el('input', { type: 'text', value: '0x' + this.offset.toString(16), 'aria-label': 'Offset' });
      const ir = (o) => {
        this.offset = Math.max(0, Math.min(b.length - 1, o)) & ~7; campo.value = '0x' + this.offset.toString(16); let t = '';
        for (let l = this.offset; l < Math.min(b.length, this.offset + tam); l += 8) {
          const f = [...b.subarray(l, l + 8)];
          t += `${P.hex8(l)}  ${f.map((x) => x.toString(16).padStart(2, '0')).join(' ').padEnd(23)}  ${f.map((x) => (x >= 32 && x < 127 ? String.fromCharCode(x) : '.')).join('')}\n`;
        }
        tela.textContent = t;
      };
      const escolha = el('select', { 'aria-label': 'Origem dos bytes', onchange: (ev) => { this.fonteHex = ev.target.value; this.offset = 0; this.desenhar(); } }, ...(this.save.corpo ? [el('option', { value: 'corpo', texto: 'Corpo decifrado' })] : []), el('option', { value: 'bruto', texto: 'Arquivo como está no disco' }));
      escolha.value = this.fonteHex;
      c.append(el('form', { className: 'linha', onsubmit: (ev) => { ev.preventDefault(); const n = Number(campo.value); if (Number.isFinite(n)) ir(n); } }, escolha, campo, el('button', { type: 'submit', texto: 'Ir' }), el('button', { type: 'button', texto: 'Anterior', onclick: () => ir(this.offset - tam) }), el('button', { type: 'button', texto: 'Próximo', onclick: () => ir(this.offset + tam) })), tela);
      ir(this.offset);
    }

    mapear(c) {
      const atual = this.pegarMapa() || {}, form = el('form', { className: 'mapear' }), campos = {};
      c.append(el('p', { className: 'nota', texto: 'Use se uma atualização do jogo mudar o lugar de um campo. O que estiver aqui vale mais que a leitura padrão. Offsets contam a partir do corpo decifrado.' }));
      for (const [k, t] of [['hora', 'Hora (0–23)'], ['minuto', 'Minuto (0–59)'], ['capitulo', 'Capítulo (1–5)']]) {
        const a = atual[k] || {}, caminho = el('input', { type: 'text', value: a.caminho || '', placeholder: '$0x…/$0x…', 'aria-label': `${t}: caminho` }), offset = el('input', { type: 'text', value: a.offset ?? '', placeholder: 'offset', 'aria-label': `${t}: offset` });
        const tipo = el('select', { 'aria-label': `${t}: tipo` }, ...['u8', 'u16', 'u32', 'i32', 'f32'].map((x) => el('option', { value: x, texto: x }))); tipo.value = a.tipo || 'u8';
        campos[k] = { caminho, offset, tipo };
        form.append(el('fieldset', {}, el('legend', { texto: t }), caminho, this.rascunho ? el('button', { type: 'button', texto: 'Usar o valor clicado', onclick: () => { caminho.value = this.rascunho; } }) : null, el('div', { className: 'linha' }, offset, tipo)));
      }
      const juntar = () => {
        const m = {};
        for (const k in campos) { const { caminho, offset, tipo } = campos[k]; if (caminho.value.trim()) m[k] = { caminho: caminho.value.trim() }; else if (offset.value.trim() && Number.isInteger(Number(offset.value))) m[k] = { offset: Number(offset.value), tipo: tipo.value }; }
        return m;
      };
      const arq = el('input', { type: 'file', accept: '.json', hidden: true, onchange: async () => {
        try { const m = JSON.parse(await arq.files[0].text()), limpo = {}; for (const k of Object.keys(campos)) if (m[k] && typeof m[k] === 'object') limpo[k] = m[k]; this.salvarMapa(limpo); this.desenhar(); } catch { alert('Este arquivo não é um mapeamento válido.'); }
      } });
      form.append(el('div', { className: 'linha' }, el('button', { type: 'submit', className: 'principal', texto: 'Salvar mapeamento' }), el('button', { type: 'button', texto: 'Limpar', onclick: () => { this.salvarMapa({}); this.desenhar(); } }),
        el('button', { type: 'button', texto: 'Exportar', onclick: () => { const u = URL.createObjectURL(new Blob([JSON.stringify(juntar(), null, 2)], { type: 'application/json' })); el('a', { href: u, download: 'mapeamento-radar.json' }).click(); setTimeout(() => URL.revokeObjectURL(u), 1000); } }), el('button', { type: 'button', texto: 'Importar', onclick: () => arq.click() }), arq));
      form.addEventListener('submit', (ev) => { ev.preventDefault(); this.salvarMapa(juntar()); });
      c.append(form);
    }
  }
  raiz.InspetorDeSave = { Inspetor, el };
})(globalThis);

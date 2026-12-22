/* saveParser.js: lê o save do GTA 6 sem alterar nada. Funciona no navegador e no Node.
 * Entradas aceitas (pelo conteúdo, não pela extensão):
 *   ASAV  o arquivo que o jogo grava (AES-256-CTR + LZ4)
 *   JSAV  o corpo já decifrado
 *   JSON  o corpo exportado como texto
 * Campos do save documentados pelo projeto Save Garage (NotHGM, GPL-3.0). */
(function (raiz) {
  'use strict';

  class ErroDeSave extends Error {
    constructor(codigo, mensagem) { super(mensagem); this.name = 'ErroDeSave'; this.codigo = codigo; }
  }

  // ---------- hashes ----------
  function joaat(texto) {
    let h = 0;
    for (const b of new TextEncoder().encode(texto)) {
      h = (h + b) >>> 0; h = (h + (h << 10)) >>> 0; h = (h ^ (h >>> 6)) >>> 0;
    }
    h = (h + (h << 3)) >>> 0; h = (h ^ (h >>> 11)) >>> 0;
    return (h + (h << 15)) >>> 0;
  }
  const hex8 = (n) => (n >>> 0).toString(16).padStart(8, '0');
  const chave = (nome) => '$0x' + hex8(typeof nome === 'number' ? nome : joaat(nome));
  function id(v) {
    if (typeof v === 'number') return v >>> 0;
    if (v && typeof v === 'object' && typeof v.$data === 'string') return parseInt(v.$data, 16) >>> 0;
    return null;
  }

  // ---------- onde cada coisa mora ----------
  const SECOES = {
    '$0x765fb4e3': 'Relógio e variáveis simples', '$0x5399d3f4': 'Persistência', '$0x8496351d': 'Marcas de conteúdo (capítulo)',
    '$0x940e954d': 'Descobertas (marcadores do mapa)', '$0x86572177': 'Objetivos secundários', '$0x5299e475': 'Missões concluídas',
    '$0x0635cbd9': 'Estatísticas', '$0xec2a7ce9': 'Ponto de início (posição)', '$0xd9851844': 'Fluxo da história',
    '$0x557e6aef': 'Redes sociais', '$0x94038a79': 'Notícias', '$0xe528fe31': 'Personagem', '$0x9653b39d': 'Aparência',
    '$0x749dffa7': 'Tempos de espera (encontros)', '$0xc5c89169': 'Conteúdo persistente',
  };
  const INTERNO = '$0x45a134ec';
  const S = {
    relogio: '$0x765fb4e3', tags: '$0x8496351d', mapa: '$0x940e954d', objetivos: '$0x86572177',
    concluidas: '$0x5299e475', stats: '$0x0635cbd9', inicio: '$0xec2a7ce9',
  };
  const K = {
    hora: '$0xc8893d05', minuto: '$0xfb8c5018', segundo: '$0xae65d6cb', dia: '$0xdbcb068b', mes: '$0xbb64a995',
    listaTags: '$0x87fcfc4b', idTag: '$0x964561c1', registros: '$0x7ed0c5af', idRegistro: '$0xea0ddfb4',
    tipo: chave('CompletionType'), flagState: chave('FlagState'), nome: chave('Name'), stateFlags: chave('StateFlags'),
    objetivos: chave('AmbientObjectiveSaveData'), id: chave('Id'), estado: chave('State'),
    dadosInicio: '$0xdee94c27', posicao: '$0x2118c848',
  };
  const NOMES = {
    [K.hora]: 'hora', [K.minuto]: 'minuto', [K.segundo]: 'segundo', [K.dia]: 'dia', [K.mes]: 'mês (de 0)', [K.listaTags]: 'marcas ativas',
    [K.idTag]: 'id da marca', [K.registros]: 'registros', [K.idRegistro]: 'id do registro', [K.tipo]: 'CompletionType',
    [K.flagState]: 'FlagState', [K.nome]: 'Name', [K.stateFlags]: 'StateFlags', [K.objetivos]: 'AmbientObjectiveSaveData',
    [K.id]: 'Id', [K.estado]: 'State', [chave('Flags')]: 'Flags', [K.posicao]: 'posição', [INTERNO]: 'conteúdo do script',
  };
  const CAPITULO = new Map(), CAPITULO_FEITO = new Map();
  for (let n = 0; n <= 5; n++) { CAPITULO.set(joaat('flowchapter' + n), n); CAPITULO_FEITO.set(joaat('flowchapter' + n + 'complete'), n); }

  // Prefixos de texto procurados pelo extrator genérico. Os saves reais usam hashes no lugar deles.
  const PREFIXOS = ['MAIN_', 'CHP_', 'STR_', 'RC_', 'SARC', 'CLOCK', 'HOUR', 'TIME'];

  // ---------- contêiner ----------
  const TAM_CABECALHO = 0x170, TAM_RODAPE = 32;
  const ascii = (b, i, f) => { let s = ''; for (; i < f && b[i]; i++) s += String.fromCharCode(b[i]); return s; };
  const bytesDeHex = (h) => Uint8Array.from(h.match(/../g), (x) => parseInt(x, 16));

  function lerCabecalho(b) {
    if (b.length < TAM_CABECALHO) throw new ErroDeSave('truncado', 'Arquivo curto demais para ser um save.');
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    let fim = 0x28;
    while (fim < 0x128 && v.getUint16(fim, true)) fim += 2;
    const tituloBruto = new TextDecoder('utf-16le').decode(b.subarray(0x28, fim));
    const auto = /^\((?:Salvamento autom[aá]tico|Autosave|Auto ?save)\)\s*/i;
    return {
      titulo: tituloBruto.replace(auto, ''), automatico: auto.test(tituloBruto), slot: ascii(b, 0x128, 0x148),
      numeroSlot: v.getUint32(0x15c, true), data: v.getUint32(0x20, true) * 1000,
      porcentagem: Math.round(v.getFloat32(0x158, true) * 100) / 100, flags: v.getUint32(0x10, true),
      tamanhoLz4: v.getUint32(0x18, true) - TAM_CABECALHO, tamanhoCorpo: v.getUint32(0x1c, true) - TAM_CABECALHO,
      fimLogico: v.getUint32(0x168, true) + v.getUint32(0x16c, true) * 2 ** 32,
    };
  }

  function lz4(ent, tamanho) {
    const sai = new Uint8Array(tamanho); let i = 0, j = 0;
    const ruim = () => { throw new ErroDeSave('corrompido', 'O corpo do save não descompactou. Chave errada ou gravação pela metade.'); };
    while (i < ent.length) {
      const t = ent[i++]; let n = t >> 4, x;
      if (n === 15) do { x = ent[i++]; n += x; } while (x === 255);
      if (i + n > ent.length || j + n > tamanho) ruim();
      sai.set(ent.subarray(i, i + n), j); i += n; j += n;
      if (i >= ent.length) break;
      const volta = ent[i] | (ent[i + 1] << 8); i += 2;
      n = t & 15;
      if (n === 15) do { x = ent[i++]; n += x; } while (x === 255);
      n += 4;
      if (!volta || volta > j || j + n > tamanho) ruim();
      for (let k = 0; k < n; k++, j++) sai[j] = sai[j - volta];
    }
    if (j !== tamanho) ruim();
    return sai;
  }

  async function decifrar(b, cab, segredo) {
    if (cab.fimLogico < TAM_CABECALHO + TAM_RODAPE || b.length < cab.fimLogico) throw new ErroDeSave('truncado', 'O jogo ainda está gravando este arquivo.');
    const k = await raiz.crypto.subtle.importKey('raw', bytesDeHex(segredo.key), 'AES-CTR', false, ['decrypt']);
    const claro = new Uint8Array(await raiz.crypto.subtle.decrypt(
      { name: 'AES-CTR', counter: bytesDeHex(segredo.iv), length: 128 }, k, b.subarray(TAM_CABECALHO, cab.fimLogico - TAM_RODAPE)));
    if (cab.tamanhoLz4 > claro.length || cab.tamanhoCorpo > 64 << 20) throw new ErroDeSave('corrompido', 'Tamanhos do cabeçalho não batem.');
    return lz4(claro.subarray(0, cab.tamanhoLz4), cab.tamanhoCorpo);
  }

  function jsonDoCorpo(b) {
    // Antes do JSON há um índice binário que pode conter o byte de "{" por acaso: procure '{' + espaços + '"'.
    let a = b.indexOf(0x7b);
    for (; a >= 0; a = b.indexOf(0x7b, a + 1)) {
      let i = a + 1; while (b[i] === 32 || (b[i] >= 9 && b[i] <= 13)) i++;
      if (b[i] === 0x22 && b[i + 1] > 32 && b[i + 1] < 127 && b[i + 2] > 32 && b[i + 2] < 127) break;
    }
    const z = b.lastIndexOf(0x7d);
    if (a < 0 || z <= a) throw new ErroDeSave('formato', 'Não achei os dados do save neste arquivo.');
    let j;
    try { j = JSON.parse(new TextDecoder().decode(b.subarray(a, z + 1))); }
    catch { throw new ErroDeSave('corrompido', 'Os dados do save estão incompletos.'); }
    if (!Array.isArray(j.CodeSaveBlocks) && !Array.isArray(j.ScriptSaveBlocks)) throw new ErroDeSave('formato', 'O JSON não tem a estrutura de um save do GTA 6.');
    return j;
  }

  function separarSecoes(j) {
    const sec = {};
    for (const grupo of ['CodeSaveBlocks', 'ScriptSaveBlocks'])
      for (const bloco of j[grupo] || []) for (const inv in bloco) Object.assign(sec, bloco[inv]);
    return sec;
  }

  // ---------- estado do jogo ----------
  const conteudo = (sec, k) => (sec[k] && (sec[k][INTERNO] || sec[k])) || {};
  const lista = (v) => (Array.isArray(v) ? v : v && Array.isArray(v.$data) ? v.$data : []);

  // Medalhas por missão: algumas missões não deixam registro, só estatística.
  function lerMedalhas(sec) {
    const s = sec[S.stats]; const donos = new Set();
    if (!s) return donos;
    const bases = lista(s['$0x50983a95']).map((x) => x >>> 0), donosH = lista(s['$0xe93457ea']).map((x) => x >>> 0);
    const medalha = bases.indexOf(joaat('highestmedal'));
    if (medalha < 0) return donos;
    for (const g in s) {
      const v = s[g]; if (!v || typeof v !== 'object' || !v['$0x92f37a48']) continue;
      const cb = lista(v['$0x92f37a48']), co = lista(v['$0x46be9d78']), cv = lista(v['$0x450ce2f0']);
      if (cb.length !== co.length || cb.length !== cv.length) continue;
      for (let i = 0; i < cb.length; i++) if (cb[i] === medalha && cv[i] > 0) donos.add(donosH[co[i]]);
    }
    return donos;
  }

  // Missões sem registro próprio que deixam rastro em outro lugar do save. Sinais descritos pelo Save Garage (NotHGM).
  function lerProvas(sec, e) {
    const p = new Map(), ids = (v, k) => new Set(lista(v).map((x) => id(x?.[k])));
    const posts = new Map(lista(conteudo(sec, '$0x557e6aef')['$0x480afae2']).map((x) => [id(x['$0x08a36043']), x['$0x56350faf']]));
    const anuncio = posts.get(0x5f5eeb7e);
    if (posts.has(0x7ee3eb93)) p.set('grotti-collab', { valor: 'feita', nota: 'O save tem a postagem que encerra o evento.' });
    else if (anuncio !== undefined && !(anuncio & 0x10001) && e.capitulosFeitos.includes(3)) p.set('grotti-collab', { valor: 'perdida', nota: 'O anúncio do evento nunca foi aberto no celular e o capítulo 3 já acabou.' });

    const tags = ids(conteudo(sec, S.tags)[K.listaTags], K.idTag), fluxo = ids(conteudo(sec, '$0xd9851844')['$0xb1c573d9']?.['$0xe528edb8'], '$0xe30a73b2');
    const noticias = ids(conteudo(sec, '$0x94038a79')['$0xfd98f03c'], '$0x4e58752b');
    const fatos = new Map(lista(conteudo(sec, '$0xc5c89169')['$0x7e28a2a9']).map((x) => [id(x['$0x6098a50e']), x['$0xf4e53011']]));
    const sinalDeMorte = fatos.get(0x170620f5) === true && fatos.get(0x2831d744) === false && fatos.get(0x2cd19999) === true && fatos.get(0xaa20df6a) === true;
    const morto = fluxo.has(0xed699cde) || noticias.has(0xed837404), salvo = fluxo.has(0xd263d73e) || (tags.has(0x289f15b1) && tags.has(0x0308b043));
    if (salvo && !morto) p.set('no-paws-clause', { valor: 'feita', nota: 'O save indica que Chase foi salvo.' + (sinalDeMorte ? ' Um dos sinais diz o contrário; se ele morreu no seu jogo, desmarque.' : '') });
    else if (morto || sinalDeMorte) p.set('no-paws-clause', { valor: 'perdida', nota: 'O save indica que Chase morreu no encontro.' });

    // Pessoas que o jogador já conheceu: Eddie só aparece no bar da piscina, em Pool Day.
    const gente = lista(lista(sec['$0xdbf71c51']?.['$0x1b02caf4']).find((x) => x['$0x53786a88'] === 0)?.['$0x872289a1']).map((x) => x >>> 0);
    if (gente.includes(0x81ce664d)) p.set('pool-day', { valor: 'feita', nota: 'O save não registra a missão, mas mostra que você já conheceu Eddie, que aparece nela.' });

    // O jogo marca cada ponto de meditação; 0x8335543e é o da varanda do Jason: aparece marcado, em dupla, em saves ainda no capítulo 1.
    // O convite reserva do capítulo 2 pode usar a mesma marca (não confirmado).
    const varanda = lerEstatistica(sec, joaat('meditatedatspot'), 0x8335543e, joaat('story000'));
    if (varanda === true) p.set('meditate-with-lucia', { valor: 'feita', nota: 'O save não registra a missão, mas marca a meditação neste ponto.' });
    else if (varanda === false && e.capitulosFeitos.includes(1)) p.set('meditate-with-lucia', { valor: 'perdida', nota: 'O save mostra que este ponto de meditação nunca foi usado, e a casa se perde no fim do capítulo 1. Um guia diz que Lucia chama de novo por mensagem no capítulo 2, em outro lugar.' });

    // Nos lugares roubados, o bit 0x80 do marcador quer dizer “esvaziado”.
    if (e.marcadores.get(0x623f0093) & 0x80) p.set('hit-avery-pawn', { valor: 'feita', nota: 'O save não registra a missão, mas marca a loja como roubada.' });
    if (e.marcadores.get(joaat('compoundkoltbowlingalley')) & 0x80) p.set('hit-kingpin-bowling', { valor: 'feita', nota: 'O save não registra a missão, mas marca o lugar como esvaziado.' });
    return p;
  }

  // Uma estatística com qualificador e dono, por exemplo meditatedatspot.<ponto>/story000. undefined se não existe.
  function lerEstatistica(sec, base, quali, dono) {
    const s = sec[S.stats]; if (!s) return undefined;
    const pos = (k, h) => lista(s[k]).findIndex((x) => (x >>> 0) === h), b = pos('$0x50983a95', base), q = pos('$0x592f1d24', quali), d = pos('$0xe93457ea', dono);
    if (b < 0 || q < 0 || d < 0) return undefined;
    for (const g in s) {
      const v = s[g]; if (!v || typeof v !== 'object' || !v['$0x46be9d78']) continue;
      const cb = lista(v['$0x92f37a48']), cq = lista(v['$0x4d20ff5b']), cd = lista(v['$0x46be9d78']);
      for (let i = 0; i < cb.length; i++) if (cb[i] === b && cq[i] === q && cd[i] === d) return lista(v['$0x450ce2f0'])[i];
    }
    return undefined;
  }

  function paraMapa(p) { return { x: 512.2284 + 0.03129180 * p.$x, y: 511.9986 - 0.03126402 * p.$y }; }

  function lerEstado(sec) {
    const r = conteudo(sec, S.relogio), e = { hora: null, minuto: null, dia: null, mes: null, capitulo: null, capitulosFeitos: [] };
    if (Number.isInteger(r[K.hora])) { e.hora = r[K.hora]; e.minuto = r[K.minuto] || 0; e.dia = r[K.dia]; e.mes = (r[K.mes] ?? 0) + 1; }
    for (const t of lista(conteudo(sec, S.tags)[K.listaTags])) {
      const h = id(t[K.idTag]);
      if (CAPITULO.has(h)) e.capitulo = Math.max(e.capitulo ?? 0, CAPITULO.get(h));
      if (CAPITULO_FEITO.has(h)) e.capitulosFeitos.push(CAPITULO_FEITO.get(h));
    }
    if (e.capitulo === null && e.capitulosFeitos.length) e.capitulo = Math.min(5, Math.max(...e.capitulosFeitos) + 1);
    if (e.capitulo === 0) e.capitulo = 1;
    e.registros = new Map(lista(conteudo(sec, S.concluidas)[K.registros]).map((x) => [id(x[K.idRegistro]), x[K.tipo]]));
    e.marcadores = new Map(lista(conteudo(sec, S.mapa)[K.flagState]).map((x) => [id(x[K.nome]), x[K.stateFlags]]));
    e.objetivos = new Map(lista(conteudo(sec, S.objetivos)[K.objetivos]).map((x) => [id(x[K.id]), x[K.estado]]));
    e.medalhas = lerMedalhas(sec);
    e.provas = lerProvas(sec, e);
    const p = conteudo(sec, S.inicio)[K.dadosInicio]?.[K.posicao];
    e.posicao = p && Number.isFinite(p.$x) && Number.isFinite(p.$y) && (p.$x || p.$y) ? paraMapa(p) : null;
    return e;
  }

  // ---------- mapeamento manual (aba Inspetor) ----------
  // { hora|minuto|capitulo: { caminho: '$0x.../$0x...' } ou { offset: 123, tipo: 'u8|u16|u32|i32|f32' } }
  function valorDoMapeamento(m, sec, corpo) {
    if (!m) return null;
    if (m.caminho) {
      let v = sec; for (const parte of m.caminho.split('/').filter(Boolean)) v = v?.[parte];
      return typeof v === 'number' ? v : null;
    }
    if (!Number.isInteger(m.offset) || m.offset < 0 || !corpo) return null;
    const ler = { u8: ['getUint8', 1], u16: ['getUint16', 2], u32: ['getUint32', 4], i32: ['getInt32', 4], f32: ['getFloat32', 4] }[m.tipo || 'u8'];
    if (!ler || m.offset + ler[1] > corpo.length) return null;
    return new DataView(corpo.buffer, corpo.byteOffset, corpo.byteLength)[ler[0]](m.offset, true);
  }
  const FAIXAS = { hora: [0, 23], minuto: [0, 59], capitulo: [1, 5] };
  function aplicarMapeamento(e, mapa, sec, corpo) {
    const usados = [];
    for (const campo in FAIXAS) {
      const v = valorDoMapeamento(mapa?.[campo], sec, corpo);
      if (v !== null && Math.floor(v) >= FAIXAS[campo][0] && Math.floor(v) <= FAIXAS[campo][1]) { e[campo] = Math.floor(v); usados.push(campo); }
    }
    return usados;
  }

  // ---------- extrator genérico ----------
  function extrairTextos(b, { minimo = 5, limite = 4000, prefixos = PREFIXOS } = {}) {
    const achados = []; let ini = -1;
    for (let i = 0; i <= b.length && achados.length < limite; i++) {
      const ok = i < b.length && b[i] >= 32 && b[i] < 127;
      if (ok && ini < 0) ini = i;
      if (!ok && ini >= 0) {
        if (i - ini >= minimo) {
          const texto = String.fromCharCode(...b.subarray(ini, Math.min(i, ini + 160)));
          achados.push({ offset: ini, texto, prefixo: prefixos.find((p) => texto.toUpperCase().includes(p)) || null });
        }
        ini = -1;
      }
    }
    return achados;
  }

  // ---------- entrada principal ----------
  async function ler(dados, { segredo = raiz.RADAR_CHAVE, mapeamento = null } = {}) {
    const b = dados instanceof Uint8Array ? dados : new Uint8Array(dados);
    if (!b.length) throw new ErroDeSave('truncado', 'O arquivo está vazio.');
    const magia = ascii(b, 0, 4); let cab = null, corpo = b, formato = 'JSON';
    if (magia === 'ASAV') {
      formato = 'ASAV'; cab = lerCabecalho(b);
      if (!/^SARC/.test(cab.slot)) throw new ErroDeSave('outro', 'Este arquivo é do jogo, mas não é um save da história. Escolha um da pasta SARC.');
      if (cab.flags & 0x80) {
        if (!segredo?.key) return { modo: 'cabecalho', formato, cabecalho: cab, estado: null, secoes: {}, corpo: null, bruto: b, mapeados: [] };
        corpo = await decifrar(b, cab, segredo);
      } else corpo = b.subarray(TAM_CABECALHO, cab.fimLogico || undefined);
    } else if (magia === 'JSAV') formato = 'JSAV';
    const secoes = separarSecoes(jsonDoCorpo(corpo));
    const estado = lerEstado(secoes);
    const mapeados = aplicarMapeamento(estado, mapeamento, secoes, corpo);
    return { modo: 'completo', formato, cabecalho: cab, estado, secoes, corpo, bruto: b, mapeados };
  }

  const api = { ler, lerCabecalho, lerEstado, extrairTextos, joaat, hex8, chave, id, ErroDeSave, SECOES, NOMES, S, K, INTERNO, PREFIXOS };
  raiz.SaveParser = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

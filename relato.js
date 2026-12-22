/* relato.js: monta o relato de erro. Nada sai sozinho: quem usa lê o texto e decide se copia ou envia. */
(function (raiz) {
  'use strict';
  const erros = [];
  // Tira caminhos do computador (podem ter o nome da pessoa) e sequências longas, como a chave.
  const limpar = (t) => String(t ?? '').replace(/file:\/\/\/[^\s"'()]*\/([^\s"'()/]+)/gi, '$1').replace(/\b[a-z]:[\\/][^"'<>|\n]*/gi, '(caminho)').replace(/\\\\[^\s"'<>|]+/g, '(caminho)').replace(/\/(?:home|Users)\/[^"'<>|\n]*/g, '(caminho)').replace(/[0-9a-f]{24,}/gi, '(oculto)').slice(0, 400);
  function anotar(onde, erro) {
    const t = limpar(`${onde}: ${erro?.message ?? erro}`), ultimo = erros.at(-1);
    if (ultimo?.t === t) { ultimo.n++; return; }
    erros.push({ t, n: 1 }); if (erros.length > 10) erros.shift();
  }
  // dados: { versao, navegador, origem, save, missao }, tudo já em texto.
  function montar(relato, dados, lista = erros) {
    const linhas = [`Versão: ${dados.versao}`, `Navegador: ${dados.navegador}`, `Aberto por: ${dados.origem}`, ...dados.save, ...(dados.missao || []), lista.length ? 'Últimos erros:' : 'Últimos erros: nenhum', ...lista.map((e) => `- ${e.t}${e.n > 1 ? ` (${e.n} vezes)` : ''}`)];
    return `${relato.trim() || '(sem descrição)'}\n\n--- dados do radar ---\n${linhas.map(limpar).join('\n')}\n`;
  }
  // Endereços de site e de e-mail têm tamanho máximo.
  function caber(texto, maximo) {
    if (encodeURIComponent(texto).length <= maximo) return texto;
    const fim = '\n(cortado: o texto inteiro foi copiado, cole aqui)', c = [...texto]; let n = c.length;
    while (n > 0 && encodeURIComponent(c.slice(0, n).join('') + fim).length > maximo) n -= Math.max(1, Math.ceil(n * 0.04));
    return c.slice(0, n).join('') + fim;
  }
  function lerChave(texto) {
    const p = String(texto).match(/[0-9a-f]+/gi) || [], key = p.find((x) => x.length === 64), iv = p.find((x) => x.length === 32);
    return key && iv ? { key: key.toLowerCase(), iv: iv.toLowerCase() } : null;
  }
  const enderecoGithub = (repo, titulo, corpo) => `https://github.com/${repo}/issues/new?title=${encodeURIComponent(titulo)}&body=${encodeURIComponent(caber(corpo, 6000))}`;
  const enderecoEmail = (email, titulo, corpo) => `mailto:${email}?subject=${encodeURIComponent(titulo)}&body=${encodeURIComponent(caber(corpo, 1600))}`;
  function navegador() {
    const u = navigator.userAgent, m = u.match(/(OPR|Edg|Firefox|Chrome|Version)\/(\d+)/g)?.sort((a, b) => 'OPR Edg Firefox Chrome Version'.indexOf(a.split('/')[0]) - 'OPR Edg Firefox Chrome Version'.indexOf(b.split('/')[0]))[0] || 'desconhecido';
    return `${m.replace('OPR', 'Opera').replace('Edg', 'Edge').replace('Version', 'Safari').replace('/', ' ')}, ${/Android/.test(u) ? 'Android' : /iPhone|iPad/.test(u) ? 'iOS' : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'macOS' : /Linux/.test(u) ? 'Linux' : 'outro sistema'}`;
  }
  if (typeof addEventListener === 'function' && raiz.document) {
    addEventListener('error', (ev) => { if (ev.message) anotar(`${(ev.filename || '').split('/').pop()}:${ev.lineno}`, ev.message); });
    addEventListener('unhandledrejection', (ev) => anotar('promessa', ev.reason));
  }
  const api = { anotar, montar, limpar, caber, lerChave, enderecoGithub, enderecoEmail, navegador };
  raiz.RadarRelato = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

/* vigia.js: acompanha a pasta (ou o arquivo) de saves e avisa quando o jogo grava. Só leitura.
 * O jogo cria uma pasta nova a cada gravação (SARC0015~x\v10\0 vira v11\0), então o normal é vigiar a pasta. */
(function (raiz) {
  'use strict';
  const INTERVALO = 2500, NIVEIS = 6;

  // Acha as pastas SARC* e, em cada uma, a maior versão que tenha o arquivo "0".
  async function acharSlots(pasta, nivel = 0, achados = []) {
    if (/^SARC\d+/i.test(pasta.name || '')) {
      const versoes = [];
      for await (const [nome, h] of pasta.entries()) {
        const m = h.kind === 'directory' && /^v(\d+)$/i.exec(nome);
        if (m) versoes.push([Number(m[1]), h]);
      }
      versoes.sort((a, b) => b[0] - a[0]);
      for (const [versao, h] of versoes) {
        try {
          const arq = await (await h.getFileHandle('0')).getFile();
          achados.push({ slot: pasta.name.split('~')[0].toUpperCase(), pasta: pasta.name, versao, arquivo: arq });
          break;
        } catch { /* esta versão sumiu ou ainda não tem o arquivo; tenta a anterior */ }
      }
      return achados;
    }
    if (nivel >= NIVEIS) return achados;
    for await (const [, h] of pasta.entries()) {
      if (h.kind !== 'directory') continue;
      try { await acharSlots(h, nivel + 1, achados); } catch (e) { if (e.name !== 'NotFoundError') throw e; }
    }
    return achados;
  }

  const assinatura = (s) => [s.pasta, s.versao, s.arquivo.size, s.arquivo.lastModified].join('|');

  class Vigia {
    /** aoLer({arquivo, dados, slots, slot}) pode rejeitar: a leitura é repetida na próxima volta. */
    constructor({ aoLer, aoMudarSituacao = () => {}, intervalo = INTERVALO }) {
      Object.assign(this, { aoLer, aoMudarSituacao, intervalo, alvo: null, fixo: null, ultima: null, ocupado: false, relogio: null, slots: [] });
    }
    ligar(alvo) {
      this.desligar(); this.alvo = alvo; this.ultima = null;
      this.relogio = setInterval(() => this.volta(), this.intervalo);
      return this.volta();
    }
    desligar() { clearInterval(this.relogio); this.relogio = null; this.alvo = null; this.slots = []; }
    fixarSlot(slot) { this.fixo = slot || null; this.ultima = null; return this.volta(); }

    async volta() {
      if (this.ocupado || !this.alvo) return;
      this.ocupado = true;
      const alvo = this.alvo;
      try {
        let escolhido;
        if (alvo.kind === 'directory') {
          this.slots = (await acharSlots(alvo)).sort((a, b) => b.arquivo.lastModified - a.arquivo.lastModified);
          escolhido = (this.fixo && this.slots.find((s) => s.slot === this.fixo)) || this.slots[0];
          if (!escolhido) { this.aoMudarSituacao('vazio'); return; }
        } else {
          const arquivo = await alvo.getFile();
          escolhido = { slot: arquivo.name, pasta: '', versao: 0, arquivo };
        }
        const agora = assinatura(escolhido);
        if (agora !== this.ultima) {
          const dados = new Uint8Array(await escolhido.arquivo.arrayBuffer());
          if (this.alvo !== alvo) return;
          await this.aoLer({ arquivo: escolhido.arquivo, dados, slots: this.slots, slot: escolhido });
          this.ultima = agora;
        }
        this.aoMudarSituacao('vivo');
      } catch (e) {
        // Gravação pela metade ou pasta trocada durante a leitura: mantém o último estado e tenta de novo.
        this.aoMudarSituacao(e.name === 'NotAllowedError' ? 'permissao' : 'tentando', e);
      } finally { this.ocupado = false; }
    }
  }

  // ---------- lembrar da pasta entre uma abertura e outra ----------
  const abrirBanco = () => new Promise((ok, erro) => {
    const p = indexedDB.open('leonida-radar', 1);
    p.onupgradeneeded = () => p.result.createObjectStore('alvos');
    p.onsuccess = () => ok(p.result); p.onerror = () => erro(p.error);
  });
  async function noBanco(modo, acao) {
    const bd = await abrirBanco();
    try {
      return await new Promise((ok, erro) => { const p = acao(bd.transaction('alvos', modo).objectStore('alvos')); p.onsuccess = () => ok(p.result); p.onerror = () => erro(p.error); });
    } finally { bd.close(); }
  }
  const guardarAlvo = (h) => noBanco('readwrite', (s) => s.put(h, 'atual'));
  const lembrarAlvo = () => noBanco('readonly', (s) => s.get('atual'));
  const esquecerAlvo = () => noBanco('readwrite', (s) => s.delete('atual'));

  const api = { Vigia, acharSlots, guardarAlvo, lembrarAlvo, esquecerAlvo };
  raiz.VigiaDeSave = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

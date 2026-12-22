/* mapa.js: Leaflet, pinos das missões e camadas opcionais. Posição do jogo no mapa: [-y, x], num quadrado de 1024. */
(function (raiz) {
  'use strict';
  const TILES = (modo) => `https://gta6.fbritoferreira.com/tiles/${modo}/{z}/{z},{y},{x}.webp`;
  const VAZIO = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  const SVG = 'http://www.w3.org/2000/svg';
  const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Cada estado tem uma forma própria, para não depender só da cor.
  const FORMAS = {
    historia: [['path', { d: 'M12 2 22 12 12 22 2 12Z', class: 'cheio' }]],
    urgente: [['path', { d: 'M12 2.5 22.5 21h-21Z', class: 'cheio' }], ['path', { d: 'M12 9v5.5M12 17.2v.6', class: 'dentro' }]],
    horario: [['circle', { cx: 12, cy: 12, r: 9.5, class: 'cheio' }], ['path', { d: 'M12 6.5V12l3.8 2.4', class: 'dentro' }]],
    livre: [['circle', { cx: 12, cy: 12, r: 7, class: 'cheio' }]],
    concluida: [['circle', { cx: 12, cy: 12, r: 9.5, class: 'cheio' }], ['path', { d: 'm7.5 12.3 3.1 3.1 6-6.6', class: 'dentro' }]],
    bloqueada: [['circle', { cx: 12, cy: 12, r: 7.5, class: 'vazado' }]],
    semRegistro: [['circle', { cx: 12, cy: 12, r: 8, class: 'vazado tracejado' }]],
    perdida: [['circle', { cx: 12, cy: 12, r: 8.5, class: 'vazado' }], ['path', { d: 'm8.5 8.5 7 7m0-7-7 7', class: 'vazado' }]],
    futura: [['circle', { cx: 12, cy: 12, r: 3, class: 'vazado' }]],
  };
  function icone(estado, tamanho = 20) {
    const s = document.createElementNS(SVG, 'svg');
    for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: tamanho, height: tamanho, class: 'icone', 'data-estado': estado, 'aria-hidden': 'true' })) s.setAttribute(k, v);
    for (const [tag, at] of FORMAS[estado] || FORMAS.livre) {
      const f = document.createElementNS(SVG, tag); for (const k in at) f.setAttribute(k, at[k]); s.append(f);
    }
    return s;
  }

  class Mapa {
    constructor(el, { aoEscolher, coberto = () => [0, 0] }) {
      this.aoEscolher = aoEscolher; this.coberto = coberto; this.pinos = new Map(); this.ligadas = new Map();
      this.m = L.map(el, { crs: L.CRS.Simple, minZoom: 0, maxZoom: 7, zoomControl: false, attributionControl: false, maxBounds: [[-1124, -100], [100, 1124]], preferCanvas: false });
      L.control.zoom({ position: 'bottomright', zoomInTitle: 'Aproximar', zoomOutTitle: 'Afastar' }).addTo(this.m);
      this.m.fitBounds([[-750, 270], [-290, 610]]);
      this.tela = L.canvas({ padding: 0.3 });
      this.camadaPinos = L.layerGroup().addTo(this.m);
    }
    fundo(modo) {
      const nova = L.tileLayer(TILES(modo), { tileSize: 256, minZoom: 0, maxZoom: 7, maxNativeZoom: 5, noWrap: true, bounds: [[-1024, 0], [0, 1024]], errorTileUrl: VAZIO, keepBuffer: 3 });
      const velha = this.tiles; nova.addTo(this.m); this.tiles = nova;
      if (velha) setTimeout(() => velha.remove(), 600);
      this.m.getContainer().dataset.modo = modo;
    }
    /** itens: [{ id, nome, estado, x, y, regiao }] */
    mostrarPinos(itens, escolhido) {
      this.camadaPinos.clearLayers(); this.pinos.clear();
      const juntos = new Map();
      for (const i of itens) {
        const perto = [...juntos.keys()].find((k) => Math.hypot(k.x - i.x, k.y - i.y) < 1);
        if (perto) juntos.get(perto).push(i); else juntos.set(i, [i]);
      }
      for (const grupo of juntos.values()) grupo.forEach((i, n) => {
        // Missões no mesmo lugar ficam lado a lado, sem se cobrir.
        const desvio = (n - (grupo.length - 1) / 2) * 27, caixa = document.createElement('div');
        caixa.className = 'pino' + (i.regiao ? ' regiao' : ''); caixa.append(icone(i.estado, 24));
        const mk = L.marker([-i.y, i.x], {
          icon: L.divIcon({ html: caixa, className: 'pino-caixa' + (i.id === escolhido ? ' escolhido' : ''), iconSize: [28, 28], iconAnchor: [14 - desvio, 14] }),
          title: i.nome, alt: i.nome, riseOnHover: true, zIndexOffset: { urgente: 400, historia: 300, horario: 200 }[i.estado] || 0,
        });
        mk.on('click', () => this.aoEscolher(i.id));
        mk.addTo(this.camadaPinos); this.pinos.set(i.id, mk);
      });
    }
    destacar(id) { for (const [k, mk] of this.pinos) mk.getElement()?.classList.toggle('escolhido', k === id); }
    voar(x, y, zoom = 4) {
      const z = Math.max(zoom, Math.min(this.m.getZoom(), 6));
      // O cartão cobre parte do mapa: centraliza o pino no pedaço que fica à vista.
      const [dx, dy] = this.coberto(), alvo = this.m.unproject(this.m.project([-y, x], z).add([dx / 2, dy / 2]), z);
      if (calmo()) this.m.setView(alvo, z, { animate: false }); else this.m.flyTo(alvo, z, { duration: 1.1 });
    }
    jogador(pos) {
      this.voce?.remove(); this.voce = null;
      if (!pos) return;
      const d = document.createElement('div'); d.className = 'voce';
      this.voce = L.marker([-pos.y, pos.x], { icon: L.divIcon({ html: d, className: 'voce-caixa', iconSize: [18, 18] }), title: 'Você salvou aqui', alt: 'Você salvou aqui', zIndexOffset: 500 })
        .bindTooltip('Você salvou aqui', { direction: 'top', offset: [0, -10] }).addTo(this.m);
    }
    /** pontos: [{ x, y, cor, conteudo: () => HTMLElement }] desenhados em canvas. */
    camada(chave, pontos) {
      this.ligadas.get(chave)?.remove(); this.ligadas.delete(chave);
      if (!pontos) return;
      const g = L.layerGroup();
      for (const p of pontos) L.circleMarker([-p.y, p.x], { renderer: this.tela, radius: 5, weight: 1.5, color: '#07151a', fillColor: p.cor, fillOpacity: 0.95 }).bindPopup(p.conteudo, { maxWidth: 280 }).addTo(g);
      g.addTo(this.m); this.ligadas.set(chave, g);
    }
    ajustar() { this.m.invalidateSize({ pan: false }); }
  }
  raiz.MapaRadar = { Mapa, icone };
})(globalThis);

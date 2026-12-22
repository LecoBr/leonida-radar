# Leonida Chapter & Mission Radar

Mapa interativo de GTA 6 que lê o seu save e mostra o que fazer agora: missões por capítulo, o que está perto de sumir, o que já ficou para trás e os colecionáveis. Roda inteiro no navegador. Projeto de fã, sem ligação com a Rockstar Games ou a Take-Two.

Based on Save Garage by NotHGM (https://github.com/NotHGM/save-garage)

Este projeto é uma **versão modificada** e não é o Save Garage oficial. NotHGM não faz, não confere e não dá suporte a ele.

## Como usar

1. Baixe o projeto (Code > Download ZIP) e extraia.
2. Abra `abrir-radar.cmd` no Windows, ou `index.html` no Chrome ou no Edge.
3. Clique em **Vincular pasta de saves** e escolha a pasta que tem `SARC0000`, `SARC0001`…

Para só conhecer, use **Outras formas > Carregar Save de Exemplo**.

**A chave dos saves.** O jogo cifra os saves, e este projeto não distribui a chave. Sem ela, o radar lê só o cabeçalho. Quem tem a chave cola em **Configurações > Chave dos saves**; ela fica guardada só no navegador.

**Onde foi testado.** Saves `SARC` da versão de Xbox, no Chrome. Outras versões do jogo podem não funcionar. Firefox e Safari não acompanham a pasta ao vivo, mas abrem um arquivo.

## Privacidade

O radar só lê o save: não altera e não envia. Pela internet ele busca apenas as imagens do mapa e as listas de locais das fontes abaixo.

## Achou um erro?

Clique em **Algo errado aqui?** no cartão da missão, ou em **Configurações > Relatar um erro**. Você vê o texto inteiro antes de enviar. O save, a chave e os caminhos do seu computador não vão junto.

## Para mexer no código

Não há instalação nem compilação. `saveParser.js` lê o save, `regras.js` decide o estado de cada missão, `vigia.js` acompanha a pasta, e `app.js`, `mapa.js`, `inspetor.js` e `relato.js` são a tela. As missões ficam em `dados/missoes.js`, `dados/perdiveis.js` e `dados/secundarias.js`.

Testes: `node --test testes/`. Os que dependem de saves reais são pulados, porque os saves não estão aqui.

## Licença e créditos

Código sob [GPL-3.0](LICENSE), com os termos adicionais do Save Garage em [NOTICE](NOTICE).

- Campos do save e missões: Save Garage (NotHGM), GPL-3.0. Quem quiser apoiar o original: https://savegarage.dev/support
- Mapa e locais: [Open GTA 6 Map (fbritoferreira)](https://gta6.fbritoferreira.com/), CC BY 4.0, adaptado.
- Marcadores e metas dos 100%: [GTA6Maps](https://gta6maps.io/gta-6/map-data), CC BY 4.0, adaptado.
- Onde as missões começam: consulta a GTABase.com e aos guias citados em cada missão.
- Mapa interativo: Leaflet, BSD-2 (`vendor/LICENSE`).

Grand Theft Auto e os nomes do jogo pertencem à Rockstar Games e à Take-Two Interactive.

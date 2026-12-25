# Código de terceiros

## Anatomy (kit de desenho isométrico)

- Origem: <https://github.com/wheresryan22/anatomy>
- Arquivos daqui que derivam dele: `src/kit/iso.js` (de `kit/iso-kit.mjs`), `src/kit/geometria.js` (de
  `kit/lathe.mjs`), `src/kit/tubos.js` (de `kit/tube.mjs`) e `src/estilo/anatomy.css` (de `kit/iso.css`). O
  `index.html` montado contém esses arquivos e o aviso abaixo.
- Licença: MIT, reproduzida na íntegra:

```
MIT License

Copyright (c) 2026 Ryan

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Overpass e Overpass Mono (letras da apresentação)

- Origem: <https://github.com/RedHatOfficial/Overpass>, baixadas do Google Fonts (só o recorte latino, sem
  alteração): `recursos/letras/Overpass-latin.woff2` e `recursos/letras/OverpassMono-latin.woff2`.
- O `index.html` montado leva as duas dentro do CSS, em base64 (`ferramentas/montar.py`, `@dados`).
- Licença: SIL Open Font License 1.1, texto completo em `recursos/letras/OFL-Overpass.txt` e
  `recursos/letras/OFL-OverpassMono.txt` ("Copyright 2021 The Overpass Project Authors"). **As letras não estão sob
  a MIT do Atlas.**

## teardown e blueprint (ideias, sem código)

A vista **Desmontar** e a **Planta** nasceram de duas skills do Claude Code, as duas sob licença MIT. **Nenhum código delas foi
copiado, instalado ou rodado:** elas usam three.js, e o Atlas refez o método e o visual com o próprio desenho em SVG
(`src/pipeline/desmontagem.js`, `src/interface/desmontar.js`, `src/interface/planta.js` e `src/estilo/planta.css`).

- **teardown**, de elvarofficial, <https://github.com/elvarofficial/teardown>, lida no commit
  `a91262ac1109051e014662d42ecb0b7bc1f113b1` (MIT, © 2026 elvarofficial e whaleyxbt). De lá vieram: um botão por peça,
  os painéis que leem o mesmo estado que move as peças, o tempo de leitura de cada passo e o passeio que devolve o
  controle no primeiro toque.
- **blueprint**, de Neurivex, <https://github.com/Denys01/Blueprint>, lida no commit
  `d7ac6890d2605aee552134838143e538fbddf077` (MIT, © 2026 Neurivex, Nyxera0x e whaleyxbt). De lá vieram: o estúdio azul em
  degradê, as peças escuras e foscas, o azul claro no que é transparente, o âmbar só na peça da vez e o quadro
  próprio de cada peça.

## Documentação aberta no índice de busca (texto, não código)

`src/dados/docs-abertos.js` é gerado por `ferramentas/docs_abertos.py` com trechos destas páginas, em inglês, como
estão no original. A única mudança é tirar a formatação (RST/Markdown) e cortar em trechos; não há tradução. Cada
trecho leva, no índice, a licença e a atribuição dele. **Estes trechos não estão sob a MIT do Atlas.**

- **ArduPilot wiki**, de ArduPilot Dev Team, <https://github.com/ArduPilot/ardupilot_wiki>, no commit
  `eab501c676fd12afd291b9d482d0b1b9d5576d4d`. Licença **CC BY-SA 3.0**
  (<https://creativecommons.org/licenses/by-sa/3.0/>). Os trechos continuam sob CC BY-SA 3.0. Páginas:
  - ESC Calibration;
  - Connect ESCs and Motors;
  - Compass Calibration;
  - Battery Failsafe;
  - Measuring Vibration;
  - Center of Gravity (Plane).
- **PX4 User Guide**, de PX4 Dev Team (Dronecode), <https://github.com/PX4/PX4-Autopilot> (pasta `docs/`), no commit
  `1b9faa6b88c89b7ffd1c85e674d808e8ff0ba113`. Licença **CC BY 4.0** (<https://creativecommons.org/licenses/by/4.0/>).
  Páginas:
  - ESC Calibration;
  - Compass Calibration;
  - Vibration Isolation;
  - Battery Estimation Tuning.

O link de cada página está no próprio trecho (`source_url`).

O resto do projeto (máquinas, modelos de cálculo, desenhos de cada máquina, interface e ferramentas) é próprio.

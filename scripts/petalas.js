// Redesenha o que está na tela com letrinhas, na cor e no formato de cada coisa:
// o texto vira as próprias letras; títulos, imagens e botões são preenchidos com código.
// Cada letrinha é uma "pétala", que depois se solta e cai no buraco negro.

import { CARACTERES, CARACTERES_DE_CODIGO } from "./atlas.js";

const LETRA_GRANDE = 24; // px: a partir daqui a letra é desenhada com letrinhas dentro
const GRADE = {
  titulo: { passo: 4, tamanho: 7 },
  imagem: { passo: 7, tamanho: 10 },
  bloco: { passo: 6, tamanho: 8.5 },
  borda: { passo: 8, tamanho: 8 },
  icone: { passo: 5, tamanho: 7 },
};
const PETALAS_POR_LETRA = 3; // cada letra pequena solta mais algumas, que só aparecem no voo
const OPACO = 128; // 0 a 255
const INDICES = new Map(CARACTERES.map((caractere, indice) => [caractere, indice]));

export const NUMEROS_POR_PETALA = 13;

const pincelDeCores = criarPincel(1, 1);

function criarPincel(largura, altura) {
  const tela = document.createElement("canvas");
  tela.width = Math.max(Math.ceil(largura), 1);
  tela.height = Math.max(Math.ceil(altura), 1);
  return tela.getContext("2d", { willReadFrequently: true });
}

// Aceita qualquer cor do CSS e devolve [r, g, b, a] de 0 a 1
const coresLidas = new Map();
function lerCor(cor) {
  if (!coresLidas.has(cor)) {
    pincelDeCores.clearRect(0, 0, 1, 1);
    pincelDeCores.fillStyle = cor;
    pincelDeCores.fillRect(0, 0, 1, 1);
    coresLidas.set(cor, [...pincelDeCores.getImageData(0, 0, 1, 1).data].map((canal) => canal / 255));
  }
  return coresLidas.get(cor);
}

/** Cores de um elemento no tema atual. */
export function lerCores(elemento) {
  const { color, backgroundColor, borderTopColor, borderTopWidth } = getComputedStyle(elemento);
  return {
    texto: lerCor(color),
    fundo: lerCor(backgroundColor),
    borda: borderTopWidth === "0px" ? [0, 0, 0, 0] : lerCor(borderTopColor),
  };
}

function listarLetras(texto) {
  const intervalo = document.createRange();
  const letras = [];
  for (let posicao = 0; posicao < texto.data.length; posicao++) {
    if (!texto.data[posicao].trim()) continue;
    intervalo.setStart(texto, posicao);
    intervalo.setEnd(texto, posicao + 1);
    letras.push({ caractere: texto.data[posicao], area: intervalo.getBoundingClientRect() });
  }
  return letras;
}

function percorrerGrade({ left, top, width, height }, passo, visitar) {
  for (let y = passo / 2; y < height; y += passo) {
    for (let x = passo / 2; x < width; x += passo) visitar(left + x, top + y, x, y);
  }
}

/**
 * Transforma as peças em pétalas. Cada peça tem `elemento`, `area`, `proximidade`,
 * `textos` (nós de texto) e as cores nos dois temas, em `antes` e `depois`.
 */
export function criarPetalas({ pecas, medirProximidade }) {
  const petalas = [];

  function soltar(peca, { x, y, tamanho, antes, depois = antes, caractere }) {
    if (y < 0 || y > innerHeight || x < 0 || x > innerWidth) return;
    const indice = INDICES.get(caractere) ?? Math.floor(Math.random() * CARACTERES_DE_CODIGO);
    petalas.push(x, y, indice, tamanho, medirProximidade(x, y), Math.random(), peca.proximidade);
    petalas.push(antes[0], antes[1], antes[2], depois[0], depois[1], depois[2]);
  }

  function soltarTexto(peca, { no, antes, depois }) {
    const { fontSize, fontWeight, fontFamily } = getComputedStyle(no.parentElement);
    const tamanho = parseFloat(fontSize);
    const letras = listarLetras(no);
    if (tamanho < LETRA_GRANDE) {
      for (const { caractere, area } of letras) {
        const x = area.left + area.width / 2;
        const y = area.top + area.height / 2;
        soltar(peca, { x, y, tamanho, antes, depois, caractere });
        // Tamanho negativo: escondida enquanto a página está parada
        for (let extra = 0; extra < PETALAS_POR_LETRA; extra++) {
          soltar(peca, { x: x + extra * 2 - 2, y: y + extra * 3 - 3, tamanho: -tamanho * 0.75, antes, depois });
        }
      }
      return;
    }
    const { passo, tamanho: letrinha } = GRADE.titulo;
    for (const { caractere, area } of letras) {
      const pincel = criarPincel(area.width, area.height);
      pincel.font = `${fontWeight} ${fontSize} ${fontFamily}`;
      pincel.fillText(caractere, 0, pincel.measureText(caractere).fontBoundingBoxAscent);
      const { data, width } = pincel.getImageData(0, 0, pincel.canvas.width, pincel.canvas.height);
      percorrerGrade(area, passo, (x, y, dentroX, dentroY) => {
        const opacidade = data[(Math.floor(dentroY) * width + Math.floor(dentroX)) * 4 + 3];
        if (opacidade > OPACO) soltar(peca, { x, y, tamanho: letrinha, antes, depois });
      });
    }
  }

  function soltarImagem(peca, imagem) {
    if (!imagem.complete || !imagem.naturalWidth) return;
    const { passo, tamanho } = GRADE.imagem;
    const area = imagem.getBoundingClientRect();
    const pincel = criarPincel(area.width / passo, area.height / passo); // um pixel por letrinha
    const { width: colunas, height: linhas } = pincel.canvas;
    // Como o object-fit: cover, alinhado ao alto
    const escala = Math.max(colunas / imagem.naturalWidth, linhas / imagem.naturalHeight);
    pincel.drawImage(imagem, 0, 0, imagem.naturalWidth * escala, imagem.naturalHeight * escala);
    const { data } = pincel.getImageData(0, 0, colunas, linhas);
    percorrerGrade(area, passo, (x, y, dentroX, dentroY) => {
      const inicio = (Math.floor(dentroY / passo) * colunas + Math.floor(dentroX / passo)) * 4;
      const cor = [data[inicio] / 255, data[inicio + 1] / 255, data[inicio + 2] / 255];
      soltar(peca, { x, y, tamanho, antes: cor });
    });
  }

  function soltarBorda(peca) {
    const { left, top, width, height } = peca.area;
    const { passo, tamanho } = GRADE.borda;
    const cores = { tamanho, antes: peca.antes.borda, depois: peca.depois.borda };
    for (let x = passo / 2; x < width; x += passo) {
      soltar(peca, { ...cores, x: left + x, y: top });
      soltar(peca, { ...cores, x: left + x, y: top + height });
    }
    for (let y = passo; y < height; y += passo) {
      soltar(peca, { ...cores, x: left, y: top + y });
      soltar(peca, { ...cores, x: left + width, y: top + y });
    }
  }

  function preencher(peca, area, { passo, tamanho }, papel) {
    percorrerGrade(area, passo, (x, y) => {
      soltar(peca, { x, y, tamanho, antes: peca.antes[papel], depois: peca.depois[papel] });
    });
  }

  for (const peca of pecas) {
    const { elemento, area, textos, antes } = peca;
    if (elemento.matches("img")) soltarImagem(peca, elemento);
    if (antes.fundo[3] > 0.9) preencher(peca, area, GRADE.bloco, "fundo");
    if (antes.borda[3] > 0) soltarBorda(peca);
    const icones = elemento.matches("svg") ? [elemento] : elemento.querySelectorAll("svg");
    for (const icone of icones) preencher(peca, icone.getBoundingClientRect(), GRADE.icone, "texto");
    for (const texto of textos) soltarTexto(peca, texto);
  }
  return new Float32Array(petalas);
}

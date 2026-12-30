// Troca de tema: a página se desfaz em código, o buraco negro engole tudo e devolve no
// outro tema. Aqui ficam os tempos e o que acontece com os elementos da página; o buraco
// negro é desenhado em fundo.js e os caracteres em codigo.js.

import { montarPontos, prepararChuvaDeCodigo } from "./codigo.js";

/** Tudo em milissegundos, a partir do clique. "sorteio" é o atraso que varia por caractere. */
export const TEMPOS = {
  decifrar: { inicio: 0, atrasoMaximo: 300, duracao: 120 }, // a página vira código
  queda: { inicio: 300, atrasoMaximo: 450, sorteio: 150, duracao: 800 },
  inchaco: { inicio: 0, duracao: 1400 },
  colapso: { inicio: 1640, duracao: 220 },
  trocaDoTema: 1850, // nada da página está à vista neste momento
  frente: { inicio: 1830, duracao: 750 }, // a nova cor se espalha a partir do buraco negro
  renascimento: { inicio: 1860, duracao: 750 },
  devolucao: { inicio: 1950, atrasoMaximo: 350, sorteio: 120, duracao: 750 },
  recompor: 180, // o código vira página de novo
  total: 3400,
};

const REGIOES = "header, main, footer";
// Pedaços que viram um bloco de código; o resto do texto se desfaz palavra por palavra
const PECAS_INTEIRAS = "img, svg, input, textarea, button, iframe, .cta, .tag, .search, fieldset label";
const QUEBRAS = /(\s+)|(?<=-)/; // também depois do hífen, onde o navegador pode mudar de linha
const TRANSPARENTE = "rgba(0, 0, 0, 0)";

const raiz = document.documentElement;

function estaNaTela({ top, bottom, left, right, width, height }) {
  return width > 0 && height > 0 && bottom > 0 && top < innerHeight && right > 0 && left < innerWidth;
}

function estaVisivel(elemento) {
  return estaNaTela(elemento.getBoundingClientRect()) && getComputedStyle(elemento).visibility === "visible";
}

function buscarNaPagina(seletor) {
  return [...document.querySelectorAll(`:is(${REGIOES}) :is(${seletor})`)];
}

function listarPecasInteiras() {
  return buscarNaPagina(PECAS_INTEIRAS).filter(
    (elemento) => !elemento.parentElement.closest(PECAS_INTEIRAS) && estaVisivel(elemento)
  );
}

function listarTextosSoltos() {
  const textos = [];
  for (const regiao of document.querySelectorAll(REGIOES)) {
    const caminhante = document.createTreeWalker(regiao, NodeFilter.SHOW_TEXT);
    while (caminhante.nextNode()) {
      const texto = caminhante.currentNode;
      const pai = texto.parentElement;
      if (texto.data.trim() && !pai.closest(PECAS_INTEIRAS) && estaVisivel(pai)) textos.push(texto);
    }
  }
  return textos;
}

// Elementos próprios, e não <span>, para não receberem os estilos feitos para os spans da página
function separarEmPalavras(texto) {
  const trecho = document.createElement("trecho-solto");
  const partes = texto.data.split(QUEBRAS).filter(Boolean).map((parte) => {
    if (!parte.trim()) return parte;
    const palavra = document.createElement("palavra-solta");
    palavra.textContent = parte;
    return palavra;
  });
  trecho.append(...partes);
  texto.replaceWith(trecho);
  return { trecho, texto };
}

function listarMolduras() {
  return [...document.querySelectorAll(REGIOES), ...buscarNaPagina("*")].filter((elemento) => {
    if (elemento.closest(PECAS_INTEIRAS) || !estaVisivel(elemento)) return false;
    const { borderTopWidth, borderBottomWidth, backgroundColor } = getComputedStyle(elemento);
    return borderTopWidth !== "0px" || borderBottomWidth !== "0px" || backgroundColor !== TRANSPARENTE;
  });
}

// 0 = colado no buraco negro, 1 = no canto mais distante: quem está perto cai primeiro
function criarMedidorDeProximidade({ x, y }) {
  const alcance = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  return (pontoX, pontoY) => Math.min(Math.hypot(pontoX - x, pontoY - y) / alcance, 1);
}

function medirPeca(elemento, medirProximidade) {
  const area = elemento.getBoundingClientRect();
  const proximidade = medirProximidade(area.left + area.width / 2, area.top + area.height / 2);
  const ehPalavra = elemento.localName === "palavra-solta";
  const letra = ehPalavra ? parseFloat(getComputedStyle(elemento).fontSize) : undefined;
  return { elemento, area, letra, proximidade };
}

// O elemento some enquanto o seu código aparece no mesmo lugar, e o contrário na volta
function esconderPeca({ elemento, proximidade }) {
  const { decifrar, devolucao, recompor, total } = TEMPOS;
  const some = decifrar.inicio + proximidade * decifrar.atrasoMaximo;
  const volta = devolucao.inicio + proximidade * devolucao.atrasoMaximo + devolucao.sorteio + devolucao.duracao;
  const quadros = [
    [0, some],
    [some + decifrar.duracao, volta],
    [volta + recompor, total],
  ].flatMap(([de, ate], fase) => {
    const opacity = fase === 1 ? 0 : 1;
    return [{ opacity, offset: de / total }, { opacity, offset: Math.min(ate / total, 1) }];
  });
  return elemento.animate(quadros, total);
}

function apagarMoldura(moldura) {
  const semMoldura = {
    borderColor: TRANSPARENTE,
    backgroundColor: TRANSPARENTE,
    backdropFilter: "blur(0px)",
  };
  const { queda, devolucao, total } = TEMPOS;
  return moldura.animate(
    [
      { ...semMoldura, offset: queda.inicio / total },
      { ...semMoldura, offset: (devolucao.inicio + devolucao.duracao) / total },
    ],
    total
  );
}

function impedirRolagem(evento) {
  evento.preventDefault();
}

let chuva;

/** Compila os shaders antes do primeiro clique, para ele não engasgar. */
export function prepararVoragem() {
  chuva ??= prepararChuvaDeCodigo();
}

/**
 * Desfaz em código o que está na tela, leva até o buraco negro e traz de volta.
 * `aoEsvaziar` roda quando a página está vazia: é a hora de trocar o tema.
 */
export async function engolirPagina({ verBuraco, inicio, temaDeOrigem, temaDeDestino, aoEsvaziar }) {
  prepararVoragem();
  const linhasDeCodigo = chuva.lerCodigoFonte();
  const molduras = listarMolduras();
  const inteiras = listarPecasInteiras();
  const separados = listarTextosSoltos().map(separarEmPalavras);
  const palavras = separados.flatMap(({ trecho }) => [...trecho.children]);

  // Todas as medidas antes da primeira animação, para o navegador calcular a página uma vez só
  const medirProximidade = criarMedidorDeProximidade(verBuraco());
  const pecas = [...inteiras, ...palavras].map((elemento) => medirPeca(elemento, medirProximidade));
  const pontos = montarPontos({ pecas, linhasDeCodigo, medirProximidade });

  raiz.classList.add("engolindo");
  addEventListener("wheel", impedirRolagem, { passive: false });
  addEventListener("touchmove", impedirRolagem, { passive: false });
  const hora = setTimeout(aoEsvaziar, TEMPOS.trocaDoTema);

  try {
    chuva.chover({ pontos, tempos: TEMPOS, temaDeOrigem, temaDeDestino, inicio, verBuraco });
    const animacoes = [
      ...molduras.map(apagarMoldura),
      ...pecas.map(esconderPeca),
    ];
    // Todas contam a partir de agora, como o buraco negro, mesmo se o navegador demorar a desenhar
    animacoes.forEach((animacao) => {
      animacao.startTime = document.timeline.currentTime;
    });
    // Espera pelo relógio: uma peça removida no meio do caminho nunca terminaria a animação
    await new Promise((resolver) => setTimeout(resolver, TEMPOS.total));
    animacoes.forEach((animacao) => animacao.cancel());
  } catch (erro) {
    clearTimeout(hora);
    aoEsvaziar();
    throw erro;
  } finally {
    separados.forEach(({ trecho, texto }) => trecho.replaceWith(texto));
    removeEventListener("wheel", impedirRolagem);
    removeEventListener("touchmove", impedirRolagem);
    raiz.classList.remove("engolindo");
  }
}

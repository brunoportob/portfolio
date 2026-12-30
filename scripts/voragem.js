// Troca de tema: a página se desfaz em letrinhas, que caem no buraco negro e voltam no
// outro tema. Aqui ficam os tempos e o que acontece com os elementos da página; as letrinhas
// são criadas em petalas.js e voam em voo.js; o buraco negro é desenhado em fundo.js.

import { criarPetalas, lerCores } from "./petalas.js";
import { prepararVoo } from "./voo.js";

/** Tudo em milissegundos, a partir do clique. "sorteio" é o atraso que varia por caractere. */
export const TEMPOS = {
  decifrar: { inicio: 0, atrasoMaximo: 200, duracao: 120 }, // a página vira letrinhas
  queda: { inicio: 220, atrasoMaximo: 550, sorteio: 350, duracao: 950 },
  inchaco: { inicio: 0, duracao: 1500 },
  colapso: { inicio: 2040, duracao: 220 },
  trocaDoTema: 2250, // nada da página está à vista neste momento
  frente: { inicio: 2230, duracao: 750 }, // a nova cor se espalha a partir do buraco negro
  renascimento: { inicio: 2260, duracao: 750 },
  devolucao: { inicio: 2340, atrasoMaximo: 300, sorteio: 200, duracao: 750 },
  recompor: 180, // as letrinhas viram página de novo
  total: 3800,
};

const REGIOES = "header, main, footer";
// Peças que aparecem e somem inteiras; as outras são os elementos que têm texto
const PECAS_INTEIRAS = "img, svg, input, textarea, button, iframe, .cta, .tag, .search, fieldset label";
// Listas que rolam para o lado: o que passa das bordas delas não aparece
const JANELAS = ".slides, .marquee";
const TRANSPARENTE = "rgba(0, 0, 0, 0)";

const raiz = document.documentElement;

function estaNaTela({ top, bottom, left, right, width, height }) {
  return width > 0 && height > 0 && bottom > 0 && top < innerHeight && right > 0 && left < innerWidth;
}

function estaRecortado(elemento, { left, right }) {
  const janela = elemento.closest(JANELAS)?.getBoundingClientRect();
  return Boolean(janela) && (right <= janela.left || left >= janela.right);
}

function estaVisivel(elemento) {
  const area = elemento.getBoundingClientRect();
  return estaNaTela(area) && !estaRecortado(elemento, area) && getComputedStyle(elemento).visibility === "visible";
}

function buscarNaPagina(seletor) {
  return [...document.querySelectorAll(`:is(${REGIOES}) :is(${seletor})`)];
}

function listarTextos() {
  const textos = [];
  for (const regiao of document.querySelectorAll(REGIOES)) {
    const caminhante = document.createTreeWalker(regiao, NodeFilter.SHOW_TEXT);
    while (caminhante.nextNode()) {
      const no = caminhante.currentNode;
      if (no.data.trim() && estaVisivel(no.parentElement)) textos.push(no);
    }
  }
  return textos;
}

// Cada texto fica na peça mais externa que o contém, para ela sumir uma vez só
function listarPecas() {
  const inteiras = buscarNaPagina(PECAS_INTEIRAS).filter(estaVisivel);
  const textos = listarTextos();
  const candidatos = new Set([...inteiras, ...textos.map((no) => no.parentElement)]);
  const pecas = new Map();
  function acharPeca(elemento) {
    let externo = elemento;
    for (let atual = elemento; atual; atual = atual.parentElement) if (candidatos.has(atual)) externo = atual;
    if (!pecas.has(externo)) pecas.set(externo, { elemento: externo, textos: [] });
    return pecas.get(externo);
  }
  inteiras.forEach(acharPeca);
  textos.forEach((no) => acharPeca(no.parentElement).textos.push({ no }));
  return [...pecas.values()];
}

function lerCoresDasPecas(pecas, momento) {
  for (const peca of pecas) {
    peca[momento] = lerCores(peca.elemento);
    for (const texto of peca.textos) texto[momento] = lerCores(texto.no.parentElement).texto;
  }
}

// Veste o outro tema só para ler as cores, e volta antes de o navegador desenhar
function lerCoresNosDoisTemas(pecas, temaDeOrigem, temaDeDestino) {
  raiz.classList.add("sem-transicao");
  lerCoresDasPecas(pecas, "antes");
  raiz.dataset.theme = temaDeDestino;
  lerCoresDasPecas(pecas, "depois");
  raiz.dataset.theme = temaDeOrigem;
  void getComputedStyle(raiz).color;
  raiz.classList.remove("sem-transicao");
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

function medirPeca(peca, medirProximidade) {
  const area = peca.elemento.getBoundingClientRect();
  const proximidade = medirProximidade(area.left + area.width / 2, area.top + area.height / 2);
  return Object.assign(peca, { area, proximidade });
}

// O elemento some enquanto as suas letrinhas aparecem no mesmo lugar, e o contrário na volta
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

let voar;

/** Compila os shaders antes do primeiro clique, para ele não engasgar. */
export function prepararVoragem() {
  voar ??= prepararVoo();
}

/**
 * Desfaz em letrinhas o que está na tela, leva até o buraco negro e traz de volta.
 * `aoEsvaziar` roda quando a página está vazia: é a hora de trocar o tema.
 */
export async function engolirPagina({ verBuraco, inicio, temaDeOrigem, temaDeDestino, aoEsvaziar }) {
  prepararVoragem();
  const molduras = listarMolduras();
  const pecas = listarPecas();
  const medirProximidade = criarMedidorDeProximidade(verBuraco());
  pecas.forEach((peca) => medirPeca(peca, medirProximidade));
  lerCoresNosDoisTemas(pecas, temaDeOrigem, temaDeDestino);
  const petalas = criarPetalas({ pecas, medirProximidade });

  raiz.classList.add("engolindo");
  addEventListener("wheel", impedirRolagem, { passive: false });
  addEventListener("touchmove", impedirRolagem, { passive: false });
  const hora = setTimeout(aoEsvaziar, TEMPOS.trocaDoTema);

  try {
    voar({ petalas, tempos: TEMPOS, temaDeOrigem, temaDeDestino, inicio, verBuraco });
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
    removeEventListener("wheel", impedirRolagem);
    removeEventListener("touchmove", impedirRolagem);
    raiz.classList.remove("engolindo");
  }
}

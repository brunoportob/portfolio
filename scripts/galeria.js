// Imagens das páginas de projeto: carrossel de telas e visor em tela cheia, com zoom.
// Sem JavaScript, a lista continua rolável para o lado e cada imagem abre pelo próprio link.

import { traduzir } from "./idioma.js";

const PREFERE_MENOS_MOVIMENTO = matchMedia("(prefers-reduced-motion: reduce)");
const SETA_ANTERIOR = "m15 18-6-6 6-6";
const SETA_PROXIMA = "m9 18 6-6-6-6";
const FECHAR = "M18 6 6 18M6 6l12 12";
const AMPLIAR = "M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7";

function criarBotao(nome, desenho) {
  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = "over-image";
  botao.dataset.nome = nome;
  botao.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${desenho}"/></svg>`;
  return botao;
}

function nomearBotoes(elemento) {
  elemento.querySelectorAll("button[data-nome]").forEach((botao) => {
    botao.setAttribute("aria-label", traduzir(botao.dataset.nome));
  });
}

/** Põe setas e posição ("2 de 4") por cima de uma lista que rola para o lado. */
function criarCarrossel(elemento) {
  const lista = elemento.querySelector(".slides");
  const total = lista.children.length;
  const controles = document.createElement("div");
  const posicao = document.createElement("span");
  const anterior = criarBotao("Imagem anterior", SETA_ANTERIOR);
  const proxima = criarBotao("Próxima imagem", SETA_PROXIMA);
  let atual = 0;

  controles.className = "carousel-controls";
  controles.hidden = total < 2;
  anterior.classList.add("carousel-previous");
  proxima.classList.add("carousel-next");
  posicao.className = "over-image carousel-position";
  posicao.setAttribute("aria-live", "polite");
  controles.append(posicao, anterior, proxima);
  elemento.append(controles);

  function atualizar() {
    posicao.textContent = `${atual + 1} ${traduzir("de")} ${total}`;
    anterior.disabled = atual === 0;
    proxima.disabled = atual === total - 1;
    nomearBotoes(elemento);
  }

  function irPara(indice, { suave = true } = {}) {
    atual = Math.max(0, Math.min(indice, total - 1));
    const behavior = suave && !PREFERE_MENOS_MOVIMENTO.matches ? "smooth" : "instant";
    lista.scrollTo({ left: lista.children[atual].offsetLeft - lista.children[0].offsetLeft, behavior });
    atualizar();
  }

  function acompanharRolagem() {
    const passo = total > 1 ? lista.children[1].offsetLeft - lista.children[0].offsetLeft : 1;
    const visivel = Math.round(lista.scrollLeft / passo);
    if (visivel === atual || passo === 0) return;
    atual = visivel;
    atualizar();
  }

  anterior.addEventListener("click", () => irPara(atual - 1));
  proxima.addEventListener("click", () => irPara(atual + 1));
  lista.addEventListener("scrollend", acompanharRolagem);
  document.addEventListener("idioma", atualizar);
  atualizar();

  return { irPara, avancar: (passos) => irPara(atual + passos), verAtual: () => atual };
}

// O ponto clicado continua embaixo do cursor depois do zoom
function alternarZoom({ currentTarget: imagem, clientX, clientY }) {
  const quadro = imagem.parentElement;
  const antes = imagem.getBoundingClientRect();
  const [x, y] = [(clientX - antes.left) / antes.width, (clientY - antes.top) / antes.height];
  const ampliada = quadro.classList.toggle("ampliado");
  if (!ampliada) return;
  const area = quadro.getBoundingClientRect();
  quadro.scrollTo({
    left: x * imagem.offsetWidth - (clientX - area.left),
    top: y * imagem.offsetHeight - (clientY - area.top),
    behavior: "instant",
  });
}

function criarVisor(carrosselDaPagina, slides) {
  const visor = document.createElement("dialog");
  const lista = document.createElement("ul");
  const fechar = criarBotao("Fechar", FECHAR);

  visor.className = "viewer";
  lista.className = "slides";
  fechar.classList.add("viewer-close");
  lista.append(...slides.map((slide) => {
    const item = document.createElement("li");
    const quadro = document.createElement("div");
    const imagem = slide.querySelector("img").cloneNode();
    const legenda = document.createElement("p");
    quadro.className = "viewer-frame";
    imagem.loading = "lazy";
    imagem.addEventListener("click", alternarZoom);
    quadro.append(imagem);
    item.append(quadro, legenda);
    return item;
  }));
  visor.append(lista, fechar);
  document.body.append(visor);
  const carrossel = criarCarrossel(visor);

  const tirarZoom = () => visor.querySelectorAll(".ampliado").forEach((quadro) => quadro.classList.remove("ampliado"));

  function copiarLegendas() {
    slides.forEach((slide, indice) => {
      const legenda = slide.querySelector("figcaption").textContent;
      lista.children[indice].querySelector("img").alt = legenda;
      lista.children[indice].querySelector("p").textContent = legenda;
    });
  }

  function aoTeclar(evento) {
    const passos = { ArrowLeft: -1, ArrowRight: 1 }[evento.key];
    if (!passos) return;
    evento.preventDefault();
    tirarZoom();
    carrossel.avancar(passos);
  }

  visor.addEventListener("keydown", aoTeclar);
  visor.addEventListener("click", ({ target }) => {
    if (target.matches(".viewer-frame, .viewer li")) visor.close(); // fora da imagem
  });
  visor.querySelector(".carousel-controls").addEventListener("click", tirarZoom);
  fechar.addEventListener("click", () => visor.close());
  // Ao fechar, a página fica na mesma imagem que estava aberta
  visor.addEventListener("close", () => {
    tirarZoom();
    document.documentElement.classList.remove("com-visor");
    carrosselDaPagina.irPara(carrossel.verAtual(), { suave: false });
  });

  return function abrir(indice) {
    copiarLegendas();
    nomearBotoes(visor);
    document.documentElement.classList.add("com-visor");
    visor.showModal();
    carrossel.irPara(indice, { suave: false });
  };
}

function criarBotaoDeAmpliar() {
  const botao = criarBotao("Ampliar imagem", AMPLIAR);
  const texto = document.createElement("span");
  texto.textContent = "Ampliar"; // traduzido pelo idioma.js, como o resto da página
  botao.classList.add("carousel-expand");
  botao.append(texto);
  return botao;
}

export function iniciarGaleria(elemento) {
  const slides = [...elemento.querySelectorAll(".slides > li")];
  const carrossel = criarCarrossel(elemento);
  const abrir = criarVisor(carrossel, slides);
  const ampliar = criarBotaoDeAmpliar();
  ampliar.addEventListener("click", () => abrir(carrossel.verAtual()));
  elemento.append(ampliar);
  nomearBotoes(elemento);
  slides.forEach((slide, indice) => {
    slide.querySelector("a").addEventListener("click", (evento) => {
      if (evento.ctrlKey || evento.metaKey || evento.shiftKey) return; // abre em outra aba
      evento.preventDefault();
      abrir(indice);
    });
  });
}

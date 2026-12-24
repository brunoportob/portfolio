// Destaques, pesquisa e troca entre lista e grade. Os projetos ficam no index.html:
// este arquivo só lê o que já está na página, que continua completa sem JavaScript.

import { textoNosDoisIdiomas, traduzir } from "./idioma.js";

const CHAVE_DA_VISUALIZACAO = "visualizacao";
const TELA_LARGA = matchMedia("(min-width: 720px)");
const DESTAQUES_POR_PAGINA = { larga: 3, estreita: 1 };

const semAcentos = (texto) => texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
const contar = (quantidade) => `${quantidade} ${traduzir(quantidade === 1 ? "projeto" : "projetos")}`;

function iniciarDestaques(projetos) {
  const secao = document.getElementById("destaques");
  const lista = secao.querySelector(".featured");
  const posicao = secao.querySelector(".featured-position");
  const [anterior, proximo] = secao.querySelectorAll(".pager button");

  const cartoes = projetos
    .filter((projeto) => projeto.dataset.destaque)
    .sort((a, b) => a.dataset.destaque - b.dataset.destaque)
    .map((projeto) => projeto.cloneNode(true));
  let primeiro = 0;

  const porPagina = () => (TELA_LARGA.matches ? DESTAQUES_POR_PAGINA.larga : DESTAQUES_POR_PAGINA.estreita);

  function mostrar() {
    const inicio = primeiro - (primeiro % porPagina());
    const fim = Math.min(inicio + porPagina(), cartoes.length);
    const intervalo = fim - inicio > 1 ? `${inicio + 1}–${fim}` : `${fim}`;
    // Todos ficam na mesma linha da grade, sobrepostos: a altura é sempre a do maior cartão
    cartoes.forEach((cartao, indice) => {
      cartao.style.gridArea = `1 / ${(indice % porPagina()) + 1}`;
      cartao.classList.toggle("is-offstage", indice < inicio || indice >= fim);
    });
    posicao.textContent = `${intervalo} ${traduzir("de")} ${cartoes.length}`;
    primeiro = inicio;
  }

  // Depois da última página, volta para a primeira
  function avancar(paginas) {
    const total = Math.ceil(cartoes.length / porPagina());
    const pagina = primeiro / porPagina();
    primeiro = ((pagina + paginas + total) % total) * porPagina();
    mostrar();
  }

  lista.append(...cartoes);
  anterior.addEventListener("click", () => avancar(-1));
  proximo.addEventListener("click", () => avancar(1));
  TELA_LARGA.addEventListener("change", mostrar);
  document.addEventListener("idioma", mostrar);
  mostrar();
}

function iniciarPesquisa(projetos) {
  const campo = document.getElementById("pesquisa");
  const secao = document.getElementById("projetos");
  const destaques = document.getElementById("destaques");
  const aviso = document.querySelector(".no-results");
  const resultado = document.querySelector(".search-status");
  const anos = [...document.querySelectorAll(".year")];
  const indice = new Map(projetos.map((projeto) => [projeto, semAcentos(textoNosDoisIdiomas(projeto))]));

  function filtrar() {
    const termos = semAcentos(campo.value).split(/\s+/).filter(Boolean);
    projetos.forEach((projeto) => {
      projeto.hidden = !termos.every((termo) => indice.get(projeto).includes(termo));
    });

    anos.forEach((ano) => {
      const visiveis = ano.querySelectorAll(".project:not([hidden])").length;
      ano.hidden = visiveis === 0;
      ano.querySelector(".year-count").textContent = contar(visiveis);
    });

    const encontrados = projetos.filter((projeto) => !projeto.hidden).length;
    aviso.hidden = encontrados > 0;
    destaques.hidden = termos.length > 0; // o resultado aparece logo no começo da seção
    resultado.textContent = termos.length > 0 ? `${contar(encontrados)} ${traduzir("na pesquisa")}` : "";
  }

  function pesquisar(texto) {
    campo.value = texto;
    filtrar();
    if (texto) secao.scrollIntoView();
  }

  function limparPesquisa() {
    pesquisar("");
    campo.focus();
  }

  // Sem focar o campo: no celular, o foco abriria o teclado por cima do resultado
  function pesquisarPelaTag({ target }) {
    const tag = target.closest(".tag");
    if (tag) pesquisar(tag.textContent);
  }

  function aoUsarAtalho(evento) {
    const estaDigitando = evento.target.matches("input, textarea");
    if (evento.key !== "/" || estaDigitando) return;
    evento.preventDefault();
    campo.focus();
  }

  campo.addEventListener("input", () => pesquisar(campo.value));
  campo.addEventListener("keydown", ({ key }) => {
    if (key === "Escape") limparPesquisa();
    if (key === "Enter") campo.blur(); // no celular, fecha o teclado e mostra o resultado
  });
  aviso.querySelector("button").addEventListener("click", limparPesquisa);
  document.addEventListener("keydown", aoUsarAtalho);
  document.addEventListener("idioma", filtrar);
  secao.addEventListener("click", pesquisarPelaTag);
  filtrar();
}

function iniciarVisualizacao() {
  const lista = document.querySelector(".projects");
  const botoes = [...document.querySelectorAll(".view-toggle button")];

  function mostrarComo(visualizacao) {
    lista.dataset.view = visualizacao;
    botoes.forEach((botao) => {
      botao.setAttribute("aria-pressed", String(botao.dataset.view === visualizacao));
    });
  }

  botoes.forEach((botao) =>
    botao.addEventListener("click", () => {
      mostrarComo(botao.dataset.view);
      localStorage.setItem(CHAVE_DA_VISUALIZACAO, botao.dataset.view);
    })
  );
  mostrarComo(localStorage.getItem(CHAVE_DA_VISUALIZACAO) === "grade" ? "grade" : "lista");
}

export function iniciarProjetos() {
  const projetos = [...document.querySelectorAll(".projects .project")];
  iniciarDestaques(projetos);
  iniciarPesquisa(projetos);
  iniciarVisualizacao();
  document.querySelector(".project-tools").hidden = false;
}

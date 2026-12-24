// Português e inglês. A página é escrita em português; aqui os textos que têm
// tradução em ingles.js são trocados no lugar e voltam ao original depois.

import { INGLES } from "./ingles.js";

const CHAVE_DO_IDIOMA = "idioma"; // a mesma usada pelo script inline no <head>
const PORTUGUES = "pt-br";
const EM_INGLES = "en";
const ATRIBUTOS_COM_TEXTO = ["aria-label", "placeholder", "content", "href", "alt"];

const raiz = document.documentElement;
const semEspacosExtras = (texto) => texto.replace(/\s+/g, " ").trim();

export function traduzir(texto) {
  return raiz.lang === EM_INGLES ? INGLES.get(texto) ?? texto : texto;
}

export function textosDe(elemento) {
  const nos = [];
  const percurso = document.createTreeWalker(elemento, NodeFilter.SHOW_TEXT);
  while (percurso.nextNode()) nos.push(percurso.currentNode);
  return nos;
}

// O texto nos dois idiomas, para a pesquisa achar um projeto por qualquer um deles
export function textoNosDoisIdiomas(elemento) {
  return textosDe(elemento)
    .map((no) => semEspacosExtras(no.data))
    .map((texto) => `${texto} ${INGLES.get(texto) ?? ""}`)
    .join(" ");
}

function trocaDeTexto(no) {
  const original = no.data;
  const traducao = INGLES.get(semEspacosExtras(original));
  if (!traducao) return null;

  // Mantém o espaço entre o texto e o elemento vizinho, menos antes de pontuação
  const antes = /^\s/.test(original) && !/^[.,;:]/.test(traducao) ? " " : "";
  const depois = /\s$/.test(original) ? " " : "";
  return () => {
    no.data = raiz.lang === EM_INGLES ? antes + traducao + depois : original;
  };
}

function trocasDeAtributos(elemento) {
  return ATRIBUTOS_COM_TEXTO.filter((nome) => INGLES.has(elemento.getAttribute(nome))).map((nome) => {
    const original = elemento.getAttribute(nome);
    return () => elemento.setAttribute(nome, traduzir(original));
  });
}

// O endereço com ?lang=en pode ser enviado a quem fala inglês
function atualizarEndereco(idioma) {
  const endereco = new URL(location.href);
  endereco.searchParams.delete("lang");
  if (idioma === EM_INGLES) endereco.searchParams.set("lang", EM_INGLES);
  history.replaceState(history.state, "", endereco);
}

export function iniciarIdioma() {
  const trocas = [
    ...textosDe(raiz).map(trocaDeTexto).filter(Boolean),
    ...[...document.querySelectorAll("*")].flatMap(trocasDeAtributos),
  ];
  const botoes = [...document.querySelectorAll(".lang-toggle button")];

  function aplicar(idioma) {
    raiz.lang = idioma;
    trocas.forEach((trocar) => trocar());
    botoes.forEach((botao) => botao.setAttribute("aria-pressed", String(botao.lang === idioma)));
    document.dispatchEvent(new Event("idioma"));
  }

  botoes.forEach((botao) =>
    botao.addEventListener("click", () => {
      localStorage.setItem(CHAVE_DO_IDIOMA, botao.lang);
      atualizarEndereco(botao.lang);
      aplicar(botao.lang);
    })
  );
  // Quem chega por um link com ?lang= continua no mesmo idioma nas outras páginas
  if (new URLSearchParams(location.search).has("lang")) localStorage.setItem(CHAVE_DO_IDIOMA, raiz.lang);
  aplicar(raiz.lang === EM_INGLES ? EM_INGLES : PORTUGUES);
  raiz.classList.add("traduzido");
}

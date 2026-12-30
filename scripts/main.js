import { iniciarBarra } from "./barra.js";
import { iniciarContato } from "./contato.js";
import { iniciarComentarios } from "./comentarios.js";
import { iniciarFaixa } from "./faixa.js";
import { iniciarFundo } from "./fundo.js";
import { iniciarGaleria } from "./galeria.js";
import { iniciarIdioma } from "./idioma.js";
import { iniciarProjetos } from "./projetos.js";
import { engolirPagina, prepararVoragem } from "./voragem.js";

const CHAVE_DO_TEMA = "tema"; // a mesma usada pelo script inline no <head>

const raiz = document.documentElement;
const prefereMenosMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;
let trocaEmAndamento = false;

const fundo = iniciarFundo({
  canvas: document.getElementById("fundo"),
  coluna: document.querySelector("main.wrap"),
  temaInicial: raiz.dataset.theme,
  animado: !prefereMenosMovimento,
});

function preencherAnoDoRodape() {
  document.getElementById("ano").textContent = new Date().getFullYear();
}

function temaOposto() {
  return raiz.dataset.theme === "dark" ? "light" : "dark";
}

function aplicarTema(tema) {
  raiz.dataset.theme = tema;
  localStorage.setItem(CHAVE_DO_TEMA, tema);
}

function trocarTemaSemAnimacao(novoTema) {
  fundo.trocarTema(novoTema);
  aplicarTema(novoTema);
}

// O buraco negro engole a página e a devolve no outro tema
async function trocarTemaComAnimacao(novoTema) {
  trocaEmAndamento = true;
  try {
    const temaDeOrigem = raiz.dataset.theme;
    const inicio = fundo.engolir(novoTema);
    await engolirPagina({
      verBuraco: fundo.verBuraco,
      inicio,
      temaDeOrigem,
      temaDeDestino: novoTema,
      aoEsvaziar: () => aplicarTema(novoTema),
    });
  } finally {
    trocaEmAndamento = false;
  }
}

function aoClicarNoBotaoDeTema() {
  if (trocaEmAndamento) return;

  const novoTema = temaOposto();
  if (prefereMenosMovimento) {
    trocarTemaSemAnimacao(novoTema);
  } else {
    trocarTemaComAnimacao(novoTema);
  }
}

// Quem chega de outra página por um link como /#projetos: os destaques mudam a altura
// da página depois que o navegador já rolou, então a rolagem é refeita aqui
function irParaASecaoDoEndereco() {
  const [navegacao] = performance.getEntriesByType("navigation");
  if (navegacao?.type !== "navigate") return; // ao recarregar ou voltar, o navegador lembra a posição
  document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
}

preencherAnoDoRodape();
iniciarBarra();
if (document.getElementById("projetos")) iniciarProjetos();
if (document.getElementById("formulario")) iniciarContato();
document.querySelectorAll(".carousel").forEach(iniciarGaleria);
iniciarIdioma(); // depois dos projetos, para traduzir também os destaques
iniciarComentarios();
if (!prefereMenosMovimento) document.querySelectorAll(".marquee").forEach(iniciarFaixa);
irParaASecaoDoEndereco();
if (!prefereMenosMovimento) prepararVoragem();
document.querySelector(".theme-toggle").addEventListener("click", aoClicarNoBotaoDeTema);

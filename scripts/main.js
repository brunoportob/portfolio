import { iniciarBarra } from "./barra.js";
import { iniciarContato } from "./contato.js";
import { iniciarComentarios } from "./comentarios.js";
import { iniciarFundo } from "./fundo.js";
import { iniciarIdioma } from "./idioma.js";
import { iniciarProjetos } from "./projetos.js";

const CHAVE_DO_TEMA = "tema"; // a mesma usada pelo script inline no <head>
const DURACAO_DA_TROCA_MS = 1400; // "dissolver" do fundo
const MOMENTO_DE_TROCAR_O_TEXTO_MS = 650; // o texto troca de cor enquanto está escondido
const TROCA_INSTANTANEA_MS = 1;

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

// Cada bloco volta com um pequeno atraso, de cima para baixo
function prepararCascataDoTexto() {
  document.querySelectorAll(".nav-inner, .intro, .shot, .block, .footer-inner").forEach((bloco, posicao) => {
    bloco.classList.add("fade");
    bloco.style.setProperty("--i", posicao);
  });
}

function temaOposto() {
  return raiz.dataset.theme === "dark" ? "light" : "dark";
}

function aplicarTema(tema) {
  raiz.dataset.theme = tema;
  localStorage.setItem(CHAVE_DO_TEMA, tema);
}

function trocarTemaSemAnimacao(novoTema) {
  fundo.trocarTema(novoTema, TROCA_INSTANTANEA_MS);
  aplicarTema(novoTema);
}

function trocarTemaComAnimacao(novoTema) {
  trocaEmAndamento = true;
  fundo.trocarTema(novoTema, DURACAO_DA_TROCA_MS);
  document.body.classList.add("trocando");

  setTimeout(() => {
    aplicarTema(novoTema);
    document.body.classList.remove("trocando");
  }, MOMENTO_DE_TROCAR_O_TEXTO_MS);

  setTimeout(() => {
    trocaEmAndamento = false;
  }, DURACAO_DA_TROCA_MS);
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
prepararCascataDoTexto();
iniciarBarra();
if (document.getElementById("projetos")) iniciarProjetos();
if (document.getElementById("formulario")) iniciarContato();
iniciarIdioma(); // depois dos projetos, para traduzir também os destaques
iniciarComentarios();
irParaASecaoDoEndereco();
document.querySelector(".theme-toggle").addEventListener("click", aoClicarNoBotaoDeTema);

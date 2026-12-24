import { MAXIMO_DE_ONDAS } from "./shaders.js";

const MS_POR_SEGUNDO = 1000;
const DURACAO_DA_ONDA_S = 3;
const RAPIDEZ_DA_CAMERA = 2.5; // menor = movimento mais pesado
const SEM_ONDA = [0, 0, -1];

// Aproxima o valor do alvo no mesmo ritmo em qualquer taxa de quadros
function aproximar(valor, alvo, rapidez, segundos) {
  return valor + (alvo - valor) * (1 - Math.exp(-rapidez * segundos));
}

function progressoDaRolagem() {
  const alturaRolavel = document.documentElement.scrollHeight - innerHeight;
  return alturaRolavel > 0 ? scrollY / alturaRolavel : 0;
}

/** Acompanha mouse, cliques e rolagem, e devolve valores suavizados a cada quadro. */
export function criarInteracao() {
  const mouse = { x: innerWidth / 2, y: innerHeight / 2 };
  const camera = { horizontal: 0, vertical: 0, rolagem: progressoDaRolagem() };
  let ondas = [];

  addEventListener("pointermove", ({ clientX, clientY, pointerType }) => {
    if (pointerType === "touch") return;
    Object.assign(mouse, { x: clientX, y: clientY });
  });

  function soltarOnda({ x, y }) {
    ondas = [...ondas, { x, y, inicio: performance.now() }].slice(-MAXIMO_DE_ONDAS);
  }

  addEventListener("pointerdown", ({ clientX, clientY }) => soltarOnda({ x: clientX, y: clientY }));

  function atualizar(segundos) {
    // De -1 a 1, a partir do centro da tela
    const horizontal = (mouse.x / innerWidth) * 2 - 1;
    const vertical = (mouse.y / innerHeight) * 2 - 1;
    camera.horizontal = aproximar(camera.horizontal, horizontal, RAPIDEZ_DA_CAMERA, segundos);
    camera.vertical = aproximar(camera.vertical, vertical, RAPIDEZ_DA_CAMERA, segundos);
    camera.rolagem = aproximar(camera.rolagem, progressoDaRolagem(), RAPIDEZ_DA_CAMERA, segundos);
  }

  // Lista de tamanho fixo [x, y, idade, x, y, idade, ...], como o shader espera
  function ondasParaOShader(agora) {
    const ativas = ondas
      .map(({ x, y, inicio }) => [x, innerHeight - y, (agora - inicio) / MS_POR_SEGUNDO])
      .filter(([, , idade]) => idade < DURACAO_DA_ONDA_S);
    const vazias = Array(MAXIMO_DE_ONDAS - ativas.length).fill(SEM_ONDA);
    return [...ativas, ...vazias].flat();
  }

  return { camera, atualizar, ondasParaOShader };
}

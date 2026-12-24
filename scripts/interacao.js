import { MAXIMO_DE_ONDAS } from "./shaders.js";

const MS_POR_SEGUNDO = 1000;
const DURACAO_DA_ONDA_S = 3;
const RAPIDEZ_DA_NAVE = 5; // maior = segue o mouse mais de perto
const RAPIDEZ_DA_PRESENCA = 6;
const RAPIDEZ_DA_CAMERA = 2.5; // menor = movimento mais pesado

// Pose da nave, em radianos: parada, ela já aparece de lado; em movimento, tomba para onde vai
const POSE_DA_NAVE = { horizontal: -0.45, vertical: 0.5 };
const TOMBO_DA_NAVE = { porPixel: 0.004, maximo: 0.55 };

const SEM_ONDA = [0, 0, -1];

// Aproxima o valor do alvo no mesmo ritmo em qualquer taxa de quadros
function aproximar(valor, alvo, rapidez, segundos) {
  return valor + (alvo - valor) * (1 - Math.exp(-rapidez * segundos));
}

function tombo(distanciaAteOMouse) {
  const { porPixel, maximo } = TOMBO_DA_NAVE;
  return Math.max(-maximo, Math.min(maximo, distanciaAteOMouse * porPixel));
}

function progressoDaRolagem() {
  const alturaRolavel = document.documentElement.scrollHeight - innerHeight;
  return alturaRolavel > 0 ? scrollY / alturaRolavel : 0;
}

/** Acompanha mouse, cliques e rolagem, e devolve valores suavizados a cada quadro. */
export function criarInteracao() {
  const alvo = { x: innerWidth / 2, y: innerHeight / 2, presenca: 0 };
  const cursor = { ...alvo };
  const camera = { horizontal: 0, vertical: 0, rolagem: progressoDaRolagem() };
  let ondas = [];

  addEventListener("pointermove", ({ clientX, clientY, pointerType }) => {
    if (pointerType === "touch") return;
    const acabouDeEntrar = alvo.presenca === 0;
    Object.assign(alvo, { x: clientX, y: clientY, presenca: 1 });
    if (acabouDeEntrar) Object.assign(cursor, { x: clientX, y: clientY });
  });

  document.documentElement.addEventListener("pointerleave", () => {
    alvo.presenca = 0;
  });

  addEventListener("pointerdown", ({ clientX, clientY }) => {
    const nova = { x: clientX, y: clientY, inicio: performance.now() };
    ondas = [...ondas, nova].slice(-MAXIMO_DE_ONDAS);
  });

  function atualizar(segundos) {
    cursor.x = aproximar(cursor.x, alvo.x, RAPIDEZ_DA_NAVE, segundos);
    cursor.y = aproximar(cursor.y, alvo.y, RAPIDEZ_DA_NAVE, segundos);
    cursor.presenca = aproximar(cursor.presenca, alvo.presenca, RAPIDEZ_DA_PRESENCA, segundos);

    // De -1 a 1, a partir do centro da tela
    const horizontal = (alvo.x / innerWidth) * 2 - 1;
    const vertical = (alvo.y / innerHeight) * 2 - 1;
    camera.horizontal = aproximar(camera.horizontal, horizontal, RAPIDEZ_DA_CAMERA, segundos);
    camera.vertical = aproximar(camera.vertical, vertical, RAPIDEZ_DA_CAMERA, segundos);
    camera.rolagem = aproximar(camera.rolagem, progressoDaRolagem(), RAPIDEZ_DA_CAMERA, segundos);
  }

  function inclinacaoDaNave() {
    return [
      POSE_DA_NAVE.horizontal + tombo(alvo.x - cursor.x),
      POSE_DA_NAVE.vertical + tombo(alvo.y - cursor.y),
    ];
  }

  // Lista de tamanho fixo [x, y, idade, x, y, idade, ...], como o shader espera
  function ondasParaOShader(agora) {
    const ativas = ondas
      .map(({ x, y, inicio }) => [x, innerHeight - y, (agora - inicio) / MS_POR_SEGUNDO])
      .filter(([, , idade]) => idade < DURACAO_DA_ONDA_S);
    const vazias = Array(MAXIMO_DE_ONDAS - ativas.length).fill(SEM_ONDA);
    return [...ativas, ...vazias].flat();
  }

  return { cursor, camera, atualizar, inclinacaoDaNave, ondasParaOShader };
}

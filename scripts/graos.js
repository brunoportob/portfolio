// Os grãos que formam a nave. Presos, eles não aparecem: quem desenha a nave
// inteira é o shader. Soltos, cada um entra em órbita do buraco negro e desce no
// seu próprio ritmo, formando um anel; na volta, todos se juntam para remontar a nave.
// Posições em px, com o y para baixo.

import { entrarEmOrbita, orbitar, sumiuNoHorizonte } from "./orbita.js";
import { RAIO_DA_NAVE } from "./shaders.js";

const QUANTIDADE = 16000;
const PARTE_GRAUDA = 0.85; // dos grãos: têm 2 px em vez de 1
const RITMO = { minimo: 0.8, maximo: 1.25 }; // da descida até o horizonte
const PRESO = 0;
const EM_ORBITA = 1;
const VOLTANDO = 2;

const ATRASO_MAXIMO_NA_VOLTA = 0.24; // fração da volta
const FAIXA_FRAGIL = 0.3; // do desgaste: os próximos a se soltar já largam poeira
const POEIRA_NA_VOLTA = 80; // px de espalhamento no começo

const entre = (minimo, maximo) => minimo + Math.random() * (maximo - minimo);

const umDosLados = () => (Math.random() < 0.5 ? -1 : 1);

// Um ponto qualquer dentro de uma caixa
const naCaixa = (x, y, z) => ({ x: entre(...x), y: entre(...y), z: entre(...z) });

// Um ponto qualquer dentro de um círculo
function noCirculo(raio) {
  const angulo = entre(0, 2 * Math.PI);
  const distancia = raio * Math.sqrt(Math.random());
  return { x: Math.cos(angulo) * distancia, y: Math.sin(angulo) * distancia };
}

// Cada braço aponta para um lado, a um terço de volta do anterior
function noBraco(numero, { x, y, z }) {
  const angulo = (numero * 2 * Math.PI) / 3;
  return {
    x: Math.cos(angulo) * x - Math.sin(angulo) * y,
    y: Math.sin(angulo) * x + Math.cos(angulo) * y,
    z,
  };
}

const naMoradia = () => noBraco(0, naCaixa([0.83, 1.17], [-0.42, 0.42], [-0.13, 0.13]));

function naEstufa() {
  const { x, y } = noCirculo(0.3);
  return noBraco(1, { x: 1.16 - Math.abs(x), y, z: entre(-0.15, 0.15) });
}

function nosTanques() {
  const { x, y } = noCirculo(0.15);
  return noBraco(2, { x: 1 + umDosLados() * 0.155 + x, y: umDosLados() * 0.155 + y, z: entre(-0.1, 0.1) });
}

const naTrelica = () => noBraco(Math.floor(Math.random() * 3), naCaixa([0.1, 0.9], [-0.08, 0.08], [-0.03, 0.03]));
const noEixo = () => ({ ...noCirculo(0.13), z: entre(-0.78, 0.8) });

// As partes da nave e que fração dos grãos fica em cada uma. As medidas são as do shader.
const PARTES = [
  { fracao: 0.27, sortear: naMoradia },
  { fracao: 0.2, sortear: naEstufa },
  { fracao: 0.23, sortear: nosTanques },
  { fracao: 0.15, sortear: naTrelica },
  { fracao: 0.15, sortear: noEixo },
];

// Um ponto qualquer da nave, em comprimentos do braço
function sortearPonto() {
  let sorteio = Math.random();
  const parte = PARTES.find(({ fracao }) => (sorteio -= fracao) < 0) ?? PARTES[0];
  return parte.sortear();
}

function criarGrao() {
  return {
    ponto: sortearPonto(),
    sorteio: Math.random(),
    poeira: entre(-0.5, 0.5),
    ritmo: entre(RITMO.minimo, RITMO.maximo),
    tamanho: Math.random() < PARTE_GRAUDA ? 2 : 1,
    estado: PRESO,
    x: 0,
    y: 0,
    luz: 1,
  };
}

// Prepara a conta de onde cada ponto da nave aparece na tela: o caminho inverso do
// que o shader faz. Senos e cossenos são calculados uma vez só, não a cada grão.
function criarProjecao({ giro, escala }, [inclinacaoX, inclinacaoY]) {
  const [senoG, cossenoG] = [Math.sin(giro), Math.cos(giro)];
  const [senoX, cossenoX] = [Math.sin(inclinacaoX), Math.cos(inclinacaoX)];
  const [senoY, cossenoY] = [Math.sin(inclinacaoY), Math.cos(inclinacaoY)];
  const tamanho = RAIO_DA_NAVE * escala;

  return function posicionar(grao, pose) {
    const { ponto } = grao;
    const { direcao, quanto } = pose.esticamento;
    const xGirado = cossenoG * ponto.x - senoG * ponto.y;
    const yGirado = cossenoG * ponto.y + senoG * ponto.x;
    const x = cossenoX * xGirado - senoX * ponto.z;
    const z = cossenoX * ponto.z + senoX * xGirado;
    const y = -(cossenoY * yGirado - senoY * z);

    const aoLongo = (x * direcao.x + y * direcao.y) * quanto * tamanho;
    const atravessado = ((y * direcao.x - x * direcao.y) / Math.sqrt(quanto)) * tamanho;
    grao.x = pose.x + direcao.x * aoLongo - direcao.y * atravessado;
    grao.y = pose.y + direcao.y * aoLongo + direcao.x * atravessado;
  };
}

// Em que momento do desgaste o grão se solta: primeiro as duas pontas
// na direção do buraco negro. A mesma conta está no shader, que apaga a nave no mesmo ritmo.
function momentoDeSoltar({ ponto, sorteio }, { lado }) {
  const temLado = Math.hypot(lado.x, lado.y);
  const variacao = 1 - 0.7 * temLado;
  return 0.5 - 0.56 * Math.abs(ponto.x * lado.x + ponto.y * lado.y) + 0.28 * temLado + variacao * (sorteio - 0.5);
}

export function criarGraos() {
  const graos = Array.from({ length: QUANTIDADE }, criarGrao);
  const vertices = new Float32Array(QUANTIDADE * 4);

  function soltar(grao, nave, posicionar, lente) {
    posicionar(grao, nave);
    entrarEmOrbita(grao, lente);
    grao.estado = EM_ORBITA;
  }

  return {
    /** Solta grãos da parte da nave que está se despedaçando; quanto mais desgaste, mais grãos. */
    soltarPoeira(quantidade, nave, inclinacao, lente) {
      const posicionar = criarProjecao(nave, inclinacao);
      const inteiros = Math.floor(quantidade + Math.random());
      for (let vez = 0; vez < inteiros; vez++) {
        const grao = graos[Math.floor(Math.random() * QUANTIDADE)];
        const estaFragil = momentoDeSoltar(grao, nave.desgaste) < nave.desgaste.quanto + FAIXA_FRAGIL;
        if (grao.estado === PRESO && estaFragil) soltar(grao, nave, posicionar, lente);
      }
    },

    /** Solta os grãos cujo momento ficou entre o desgaste anterior e o atual. */
    soltarDesgastados(anterior, nave, inclinacao, lente) {
      const posicionar = criarProjecao(nave, inclinacao);
      graos.forEach((grao) => {
        if (grao.estado !== PRESO) return;
        const momento = momentoDeSoltar(grao, nave.desgaste);
        if (momento > anterior && momento <= nave.desgaste.quanto) soltar(grao, nave, posicionar, lente);
      });
    },

    orbitar(segundos, lente) {
      graos.forEach((grao) => {
        if (grao.estado !== EM_ORBITA) return;
        orbitar(grao, segundos, grao.ritmo);
        if (sumiuNoHorizonte(grao)) grao.estado = PRESO;
        else lente.levarATela(grao);
      });
    },

    parteEmOrbita: () => graos.filter(({ estado }) => estado === EM_ORBITA).length / QUANTIDADE,

    /** Leva os grãos até a nave; `poseEm(progresso)` diz onde e quão esticada ela está. */
    remontar(progresso, nave, inclinacao, poseEm) {
      const posicionar = criarProjecao(nave, inclinacao);
      graos.forEach((grao) => {
        const atraso = (grao.ritmo - RITMO.minimo) / (RITMO.maximo - RITMO.minimo);
        const doGrao = progresso - atraso * ATRASO_MAXIMO_NA_VOLTA;
        const jaFazParteDaNave = momentoDeSoltar(grao, nave.desgaste) > nave.desgaste.quanto;
        grao.estado = doGrao < 0 || jaFazParteDaNave ? PRESO : VOLTANDO;
        if (grao.estado === PRESO) return;

        posicionar(grao, poseEm(doGrao));
        grao.luz = 1;
        grao.y += grao.poeira * POEIRA_NA_VOLTA * Math.max(1 - doGrao * 2.5, 0) ** 3;
      });
    },

    /** Os grãos soltos em sequência [x, y, tamanho, luz, x, y, tamanho, luz, ...]. */
    soltos() {
      let usados = 0;
      graos.forEach(({ estado, x, y, tamanho, luz }) => {
        if (estado === PRESO) return;
        vertices[usados++] = x;
        vertices[usados++] = y;
        vertices[usados++] = tamanho;
        vertices[usados++] = luz;
      });
      return vertices.subarray(0, usados);
    },
  };
}

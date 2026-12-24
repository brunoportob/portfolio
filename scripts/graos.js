// Os grãos que formam a nave. Presos, eles não aparecem: quem desenha a nave
// inteira é o shader. Soltos, cada um escorre em espiral para o buraco negro no
// seu próprio ritmo; na volta, todos se juntam para remontar a nave.
// Posições em px, com o y para baixo.

import { RAIO_DA_NAVE } from "./shaders.js";

const QUANTIDADE = 12000;
const MODULOS = 12;
const PARTE_NO_CENTRO = 0.16; // dos grãos: cabine e corredor
const PARTE_GRAUDA = 0.18; // dos grãos: têm 2 px em vez de 1
const PRESO = 0;
const CAINDO = 1;
const VOLTANDO = 2;

// Velocidades na borda da sombra; `raio` é a distância do centro até ela
const CORRENTEZA = {
  giro: 2.3, // radianos por segundo; aumenta perto do centro
  queda: 0.42, // raios por segundo
  aceleracao: 0.45,
  pressa: 0.55, // raios por segundo a mais para cada raio de distância fora da sombra
  arranque: 0.7, // segundos até o grão pegar a velocidade da correnteza
};
const ATRASO_MAXIMO_NA_VOLTA = 0.24; // fração da volta
const FAIXA_FRAGIL = 0.3; // do desgaste: os próximos a se soltar já largam poeira
const POEIRA_NA_VOLTA = 80; // px de espalhamento no começo

const entre = (minimo, maximo) => minimo + Math.random() * (maximo - minimo);

// Um ponto qualquer da nave, em raios do anel (as medidas são as do shader)
function sortearPonto() {
  if (Math.random() < PARTE_NO_CENTRO) {
    const naCabine = Math.random() < 0.6;
    return naCabine
      ? { x: entre(-0.27, 0.27), y: entre(-0.3, 0.3), z: entre(-0.1, 0.1) }
      : { x: entre(-1, 1), y: entre(-0.04, 0.04), z: 0 };
  }
  const angulo = (Math.floor(Math.random() * MODULOS) / MODULOS) * 2 * Math.PI;
  const distancia = 1 + entre(-0.15, 0.15);
  const lateral = entre(-0.17, 0.17);
  return {
    x: Math.cos(angulo) * distancia - Math.sin(angulo) * lateral,
    y: Math.sin(angulo) * distancia + Math.cos(angulo) * lateral,
    z: entre(-0.18, 0.18),
  };
}

function criarGrao() {
  return {
    ponto: sortearPonto(),
    sorteio: Math.random(),
    poeira: entre(-0.5, 0.5),
    ritmo: entre(0.7, 1.35),
    tamanho: Math.random() < PARTE_GRAUDA ? 2 : 1,
    estado: PRESO,
    idade: 0,
    x: 0,
    y: 0,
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

// Em que momento do desgaste o grão se solta: primeiro o lado voltado para o
// buraco negro. A mesma conta está no shader, que apaga a nave no mesmo ritmo.
function momentoDeSoltar({ ponto, sorteio }, { lado }) {
  const temLado = Math.hypot(lado.x, lado.y);
  const variacao = 1 - 0.7 * temLado;
  return 0.5 - 0.35 * (ponto.x * lado.x + ponto.y * lado.y) + variacao * (sorteio - 0.5);
}

export function criarGraos() {
  const graos = Array.from({ length: QUANTIDADE }, criarGrao);
  const vertices = new Float32Array(QUANTIDADE * 3);

  function soltar(grao, nave, posicionar) {
    posicionar(grao, nave);
    grao.estado = CAINDO;
    grao.idade = 0;
  }

  function escorrer(grao, segundos, centro, raio) {
    const x = grao.x - centro.x;
    const y = grao.y - centro.y;
    const distancia = Math.hypot(x, y);
    const proximidade = Math.max(1 - distancia / raio, 0);
    grao.idade += segundos;

    const embalo = Math.min(grao.idade / CORRENTEZA.arranque, 1) * grao.ritmo;
    const giro = CORRENTEZA.giro * Math.min(raio / distancia, 6) * embalo;
    const foraDaSombra = Math.max(distancia / raio - 1, 0);
    const queda =
      (CORRENTEZA.queda + CORRENTEZA.aceleracao * proximidade + CORRENTEZA.pressa * foraDaSombra) * raio * embalo;
    const angulo = Math.atan2(y, x) - giro * segundos;
    const novaDistancia = distancia - queda * segundos;

    const foiEngolido = novaDistancia < raio * 0.06 || (proximidade > 0.7 && Math.random() < 1.5 * segundos);
    if (foiEngolido) {
      grao.estado = PRESO;
      return;
    }
    grao.x = centro.x + Math.cos(angulo) * novaDistancia;
    grao.y = centro.y + Math.sin(angulo) * novaDistancia;
  }

  return {
    /** Solta grãos da parte da nave que está se despedaçando; quanto mais desgaste, mais grãos. */
    soltarPoeira(quantidade, nave, inclinacao) {
      const posicionar = criarProjecao(nave, inclinacao);
      const inteiros = Math.floor(quantidade + Math.random());
      for (let vez = 0; vez < inteiros; vez++) {
        const grao = graos[Math.floor(Math.random() * QUANTIDADE)];
        const estaFragil = momentoDeSoltar(grao, nave.desgaste) < nave.desgaste.quanto + FAIXA_FRAGIL;
        if (grao.estado === PRESO && estaFragil) soltar(grao, nave, posicionar);
      }
    },

    /** Solta os grãos cujo momento ficou entre o desgaste anterior e o atual. */
    soltarDesgastados(anterior, nave, inclinacao) {
      const posicionar = criarProjecao(nave, inclinacao);
      graos.forEach((grao) => {
        if (grao.estado !== PRESO) return;
        const momento = momentoDeSoltar(grao, nave.desgaste);
        if (momento > anterior && momento <= nave.desgaste.quanto) soltar(grao, nave, posicionar);
      });
    },

    cair(segundos, centro, raio) {
      graos.forEach((grao) => {
        if (grao.estado === CAINDO) escorrer(grao, segundos, centro, raio);
      });
    },

    parteCaindo: () => graos.filter(({ estado }) => estado === CAINDO).length / QUANTIDADE,

    /** Leva os grãos até a nave; `poseEm(progresso)` diz onde e quão esticada ela está. */
    remontar(progresso, nave, inclinacao, poseEm) {
      const posicionar = criarProjecao(nave, inclinacao);
      graos.forEach((grao) => {
        const doGrao = progresso - (grao.ritmo - 0.7) * (ATRASO_MAXIMO_NA_VOLTA / 0.65);
        const jaFazParteDaNave = momentoDeSoltar(grao, nave.desgaste) > nave.desgaste.quanto;
        grao.estado = doGrao < 0 || jaFazParteDaNave ? PRESO : VOLTANDO;
        if (grao.estado === PRESO) return;

        posicionar(grao, poseEm(doGrao));
        grao.y += grao.poeira * POEIRA_NA_VOLTA * Math.max(1 - doGrao * 2.5, 0) ** 3;
      });
    },

    /** Os grãos soltos em sequência [x, y, tamanho, x, y, tamanho, ...]. */
    soltos() {
      let usados = 0;
      graos.forEach(({ estado, x, y, tamanho }) => {
        if (estado === PRESO) return;
        vertices[usados++] = x;
        vertices[usados++] = y;
        vertices[usados++] = tamanho;
      });
      return vertices.subarray(0, usados);
    },
  };
}

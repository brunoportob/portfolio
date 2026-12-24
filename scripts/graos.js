// Os grãos que formam a nave. Presos, eles não aparecem: quem desenha a nave
// inteira é o shader. Soltos, cada um entra em órbita do buraco negro e desce no
// seu próprio ritmo, formando um anel; na volta, todos se juntam para remontar a nave.
// Posições em px, com o y para baixo.

import { entrarEmOrbita, orbitar, sumiuNoHorizonte } from "./orbita.js";
import { RAIO_DA_NAVE } from "./shaders.js";

const QUANTIDADE = 16000;
const PARTE_GRAUDA = 0.85; // dos grãos: têm 2 px em vez de 1
const RITMO = { minimo: 0.65, maximo: 1.5 }; // da descida até o horizonte
const DESVIO_DA_ORBITA = 0.45; // radianos, para mais ou para menos
const ARRANQUE_NA_QUEDA_S = { perto: 0.45, longe: 1.7 }; // a ponta mais perto do buraco negro escorre primeiro
const RASTRO = { rapidez: 13, maximo: 60 }; // o quanto o fim do risco persegue o grão; px
const BRILHO_NO_FIO = { inicial: 0.55, minimo: 0.15, maximo: 0.8 }; // cada grão tem o seu, para o fio ter textura
const BRILHO_DO_RASTRO = 0.4; // em relação ao do grão
const TEMPO_ATE_AFINAR_S = 0.9; // em órbita, o grão solto vira poeira fina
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
    desvio: entre(-DESVIO_DA_ORBITA, DESVIO_DA_ORBITA),
    x: 0,
    y: 0,
    luz: 1,
    rastroX: 0, // onde termina o risco que o grão deixa
    rastroY: 0,
  };
}

// Todos começam iguais, no tom médio da nave, e ganham o brilho próprio conforme escorrem
function brilhoNoFio({ luz, sorteio, tempoEmOrbita }) {
  const { inicial, minimo, maximo } = BRILHO_NO_FIO;
  const proprio = minimo + (maximo - minimo) * sorteio ** 2;
  return luz * (inicial + (proprio - inicial) * Math.min(tempoEmOrbita / TEMPO_ATE_AFINAR_S, 1));
}

function arrastarRastro(grao, segundos) {
  const quanto = 1 - Math.exp(-RASTRO.rapidez * segundos);
  grao.rastroX += (grao.x - grao.rastroX) * quanto;
  grao.rastroY += (grao.y - grao.rastroY) * quanto;
  // Ao passar por trás do buraco negro a imagem salta de lado: ali não há risco
  const saltou = Math.hypot(grao.x - grao.rastroX, grao.y - grao.rastroY) > RASTRO.maximo;
  if (saltou) Object.assign(grao, { rastroX: grao.x, rastroY: grao.y });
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
  const verticesDosRastros = new Float32Array(QUANTIDADE * 8);

  // Espera o grão já estar no lugar dele na tela
  function soltar(grao, lente, arranque) {
    entrarEmOrbita(grao, lente, { arranque, desvio: grao.desvio });
    Object.assign(grao, { estado: EM_ORBITA, rastroX: grao.x, rastroY: grao.y });
  }

  return {
    /** Solta grãos da parte da nave que está se despedaçando; quanto mais desgaste, mais grãos. */
    soltarPoeira(quantidade, nave, inclinacao, lente) {
      const posicionar = criarProjecao(nave, inclinacao);
      const inteiros = Math.floor(quantidade + Math.random());
      for (let vez = 0; vez < inteiros; vez++) {
        const grao = graos[Math.floor(Math.random() * QUANTIDADE)];
        const estaFragil = momentoDeSoltar(grao, nave.desgaste) < nave.desgaste.quanto + FAIXA_FRAGIL;
        if (grao.estado !== PRESO || !estaFragil) continue;
        posicionar(grao, nave);
        soltar(grao, lente);
      }
    },

    /**
     * Transforma em grãos tudo o que resta da nave. Cada um cai por conta própria: os de
     * perto do buraco negro logo disparam e os de longe demoram, e a nave escorre num fio.
     */
    derreter(nave, inclinacao, lente, buracoNegro) {
      const posicionar = criarProjecao(nave, inclinacao);
      const restantes = graos.filter(
        (grao) => grao.estado === PRESO && momentoDeSoltar(grao, nave.desgaste) > nave.desgaste.quanto
      );
      restantes.forEach((grao) => posicionar(grao, nave));

      const distancias = restantes.map(({ x, y }) => Math.hypot(x - buracoNegro.x, y - buracoNegro.y));
      const maisPerto = distancias.reduce((menor, distancia) => Math.min(menor, distancia), Infinity);
      const maisLonge = distancias.reduce((maior, distancia) => Math.max(maior, distancia), 0);
      const { perto, longe } = ARRANQUE_NA_QUEDA_S;
      restantes.forEach((grao, indice) => {
        const afastamento = (distancias[indice] - maisPerto) / Math.max(maisLonge - maisPerto, 1);
        soltar(grao, lente, perto + (longe - perto) * afastamento);
      });
    },

    orbitar(segundos, lente) {
      graos.forEach((grao) => {
        if (grao.estado !== EM_ORBITA) return;
        orbitar(grao, segundos, grao.ritmo);
        if (sumiuNoHorizonte(grao)) {
          grao.estado = PRESO;
          return;
        }
        lente.levarATela(grao);
        arrastarRastro(grao, segundos);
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
      graos.forEach((grao) => {
        if (grao.estado === PRESO) return;
        const escorrendo = grao.estado === EM_ORBITA;
        const afinou = escorrendo && grao.tempoEmOrbita > TEMPO_ATE_AFINAR_S * grao.sorteio;
        vertices[usados++] = grao.x;
        vertices[usados++] = grao.y;
        vertices[usados++] = afinou ? 1 : grao.tamanho;
        vertices[usados++] = escorrendo ? brilhoNoFio(grao) : grao.luz;
      });
      return vertices.subarray(0, usados);
    },

    /** Os riscos dos grãos em órbita, no mesmo formato: o fim apagado e a ponta acesa de cada um. */
    rastros() {
      let usados = 0;
      graos.forEach((grao) => {
        if (grao.estado !== EM_ORBITA) return;
        const { x, y, rastroX, rastroY } = grao;
        verticesDosRastros.set([rastroX, rastroY, 1, 0, x, y, 1, brilhoNoFio(grao) * BRILHO_DO_RASTRO], usados);
        usados += 8;
      });
      return verticesDosRastros.subarray(0, usados);
    },
  };
}

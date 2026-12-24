// Como a matéria se move em volta do buraco negro e onde ela aparece na tela.
// Distâncias em raios do horizonte de eventos, com o disco no plano y = 0 e a
// câmera do lado z positivo, como no shader da cena.

import { DISTANCIA_DA_CAMERA, DISTANCIA_FOCAL, GIRO_DO_GAS } from "./shaders.js";

export const RAPIDEZ_DO_DISCO = 4; // segundos do disco a cada segundo real

// Dali para dentro não existe órbita estável: tudo mergulha
const ULTIMA_ORBITA_ESTAVEL = 3;
const QUEDA = { noDisco: 0.4, noMergulho: 2.4 }; // raios por segundo
const ALINHAMENTO_COM_O_DISCO = 0.7; // por segundo: as órbitas tombadas se deitam no disco
const ARRANQUE_S = 0.6; // até o corpo pegar a velocidade da órbita, se ninguém disser outro tempo
const LUZ_MINIMA = 0.06;
const DOPPLER = 0.1; // bem menor que o real, para os destroços não sumirem no gás

// Vista de longe, a matéria parece frear e se apagar ao se aproximar do horizonte:
// 1 até a última órbita estável, 0 no horizonte
const lentidaoPerto = (raio) => Math.min((1 - 1 / raio) / (1 - 1 / ULTIMA_ORBITA_ESTAVEL), 1);

/**
 * Converte entre a tela e o espaço em volta do buraco negro.
 * `x`, `y` e `tamanho` em px; `inclinacao` e `giro` são os da câmera, em radianos.
 */
export function criarLente({ x: centroX, y: centroY, tamanho, inclinacao, giro }) {
  const pxPorUnidade = tamanho * DISTANCIA_FOCAL;
  const [senoI, cossenoI] = [Math.sin(inclinacao), Math.cos(inclinacao)];
  const [senoG, cossenoG] = [Math.sin(giro), Math.cos(giro)];

  return {
    /** Põe o corpo no espaço, na mesma distância da câmera que o buraco negro. */
    levarAoEspaco(corpo) {
      const x = corpo.x - centroX;
      const y = centroY - corpo.y;
      const naTelaX = cossenoG * x + senoG * y;
      const naTelaY = cossenoG * y - senoG * x;
      const afastamento = Math.max(Math.hypot(naTelaX, naTelaY), 1);
      const senoDaVista = Math.sin(Math.atan(afastamento / pxPorUnidade));

      // A luz se curva: o corpo está um pouco mais perto do que parece
      const parametroDeImpacto = DISTANCIA_DA_CAMERA * senoDaVista;
      let raio = parametroDeImpacto;
      for (let vez = 0; vez < 4; vez++) {
        const folga = 1 - 1 / Math.max(raio, 1.5);
        const cosseno = 1 - (1 + senoDaVista) * folga;
        raio = (parametroDeImpacto * Math.sqrt(folga)) / Math.sqrt(1 - cosseno * cosseno);
      }

      const horizontal = naTelaX / afastamento;
      const vertical = naTelaY / afastamento;
      corpo.raio = Math.max(raio, 1.5);
      corpo.direcaoX = horizontal;
      corpo.direcaoY = vertical * cossenoI;
      corpo.direcaoZ = -vertical * senoI;
    },

    /** Atualiza `x`, `y` e `luz` do corpo com a imagem dele, curvada pela gravidade. */
    levarATela(corpo) {
      const { raio, direcaoX, direcaoY, direcaoZ } = corpo;
      const paraACamera = direcaoY * senoI + direcaoZ * cossenoI;
      const paraCima = direcaoY * cossenoI - direcaoZ * senoI;
      const lateral = Math.max(Math.hypot(direcaoX, paraCima), 1e-4);

      // Aproximação de Beloborodov (2002) para o desvio da luz, em volta de um buraco
      // negro sem rotação. Repete porque a câmera não está infinitamente longe.
      const folga = 1 - 1 / raio;
      let senoDaVista = 0;
      for (let vez = 0; vez < 4; vez++) {
        const cossenoDaVista = Math.sqrt(1 - senoDaVista * senoDaVista);
        const cosseno = 1 - (1 - (paraACamera * cossenoDaVista - lateral * senoDaVista)) * folga;
        const parametroDeImpacto = (raio * Math.sqrt(Math.max(1 - cosseno * cosseno, 0))) / Math.sqrt(folga);
        senoDaVista = Math.min(parametroDeImpacto / DISTANCIA_DA_CAMERA, 0.9);
      }

      const afastamento = (pxPorUnidade * senoDaVista) / Math.sqrt(1 - senoDaVista * senoDaVista);
      const naTelaX = (direcaoX / lateral) * afastamento;
      const naTelaY = (paraCima / lateral) * afastamento;
      corpo.x = centroX + cossenoG * naTelaX - senoG * naTelaY;
      corpo.y = centroY - (senoG * naTelaX + cossenoG * naTelaY);

      // O lado que vem na nossa direção brilha mais (efeito Doppler)
      const aproximando = -direcaoX * corpo.eixoY + direcaoY * corpo.eixoX;
      corpo.luz = Math.min(lentidaoPerto(raio) ** 2 * (1 - DOPPLER + DOPPLER * aproximando), 1);
    },
  };
}

/**
 * Começa a órbita a partir de onde o corpo está na tela, no sentido em que o disco gira.
 * `desvio`, em radianos, tomba a órbita sem tirar o corpo do lugar: é o que faz corpos
 * vizinhos se separarem aos poucos, em vez de andarem juntos como uma folha.
 */
export function entrarEmOrbita(corpo, lente, { arranque = ARRANQUE_S, desvio = 0 } = {}) {
  lente.levarAoEspaco(corpo);
  const { direcaoX, direcaoY, direcaoZ } = corpo;

  // O eixo mais próximo do eixo do disco, entre os perpendiculares à direção do corpo
  const tamanho = Math.max(Math.sqrt(1 - direcaoY * direcaoY), 1e-4);
  const eixoX = (-direcaoY * direcaoX) / tamanho;
  const eixoY = (1 - direcaoY * direcaoY) / tamanho;
  const eixoZ = (-direcaoY * direcaoZ) / tamanho;
  const [seno, cosseno] = [Math.sin(desvio), Math.cos(desvio)];
  corpo.eixoX = eixoX * cosseno + (direcaoY * eixoZ - direcaoZ * eixoY) * seno;
  corpo.eixoY = eixoY * cosseno + (direcaoZ * eixoX - direcaoX * eixoZ) * seno;
  corpo.eixoZ = eixoZ * cosseno + (direcaoX * eixoY - direcaoY * eixoX) * seno;
  corpo.arranque = arranque;
  corpo.tempoEmOrbita = 0;
  corpo.luz = 1;
}

/** Avança a órbita: quanto mais perto do centro, mais rápida, sempre descendo aos poucos. */
export function orbitar(corpo, segundos, ritmo) {
  corpo.tempoEmOrbita += segundos;
  const embalo = Math.min(corpo.tempoEmOrbita / corpo.arranque, 1) ** 2;
  const lentidao = lentidaoPerto(corpo.raio);
  const volta = ((GIRO_DO_GAS * RAPIDEZ_DO_DISCO) / corpo.raio ** 1.5) * lentidao * embalo * segundos;
  const mergulho = Math.max(ULTIMA_ORBITA_ESTAVEL - corpo.raio, 0);
  const descida = (QUEDA.noDisco * ritmo + QUEDA.noMergulho * mergulho) * lentidao * embalo * segundos;
  corpo.raio = Math.max(corpo.raio - descida, 1.02);

  const { direcaoX: x, direcaoY: y, direcaoZ: z, eixoX, eixoY, eixoZ } = corpo;
  let novoX = x + (eixoY * z - eixoZ * y) * volta;
  let novoY = y + (eixoZ * x - eixoX * z) * volta;
  let novoZ = z + (eixoX * y - eixoY * x) * volta;

  const deitar = Math.min(ALINHAMENTO_COM_O_DISCO * segundos, 1);
  const novoEixoX = eixoX * (1 - deitar);
  const novoEixoY = eixoY + (1 - eixoY) * deitar;
  const novoEixoZ = eixoZ * (1 - deitar);
  const tamanhoDoEixo = Math.sqrt(novoEixoX ** 2 + novoEixoY ** 2 + novoEixoZ ** 2);
  corpo.eixoX = novoEixoX / tamanhoDoEixo;
  corpo.eixoY = novoEixoY / tamanhoDoEixo;
  corpo.eixoZ = novoEixoZ / tamanhoDoEixo;

  // Mantém o corpo no plano da própria órbita
  const foraDoPlano = novoX * corpo.eixoX + novoY * corpo.eixoY + novoZ * corpo.eixoZ;
  novoX -= foraDoPlano * corpo.eixoX;
  novoY -= foraDoPlano * corpo.eixoY;
  novoZ -= foraDoPlano * corpo.eixoZ;
  const tamanho = Math.sqrt(novoX ** 2 + novoY ** 2 + novoZ ** 2);
  corpo.direcaoX = novoX / tamanho;
  corpo.direcaoY = novoY / tamanho;
  corpo.direcaoZ = novoZ / tamanho;
}

/** Já se apagou, na beira do horizonte de eventos. */
export const sumiuNoHorizonte = ({ raio }) => lentidaoPerto(raio) ** 2 < LUZ_MINIMA;

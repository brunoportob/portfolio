// A nave que segue o mouse. Perto demais do buraco negro ela é puxada e se
// desmancha em grãos, que escorrem para dentro dele. Depois os grãos saem à
// esquerda do texto, esticados, e remontam a nave. Posições em px, com o y para baixo.

import { criarGraos } from "./graos.js";

const RAPIDEZ = { seguir: 5, presenca: 6, tombo: 6 }; // maior = responde mais depressa
const GIRO = 0.45; // radianos por segundo

// Pose em radianos: parada, a nave já aparece de lado; em movimento, tomba para onde vai
const POSE = { horizontal: -0.45, vertical: 0.5 };
const TOMBO = { porPixel: 0.004, maximo: 0.55 };

// Distâncias até o centro do buraco negro, em relação ao tamanho dele na tela
const GRAVIDADE = { alcance: 0.42, captura: 0.2, puxao: 0.45, esticamento: 0.35 };

const POEIRA_POR_SEGUNDO = 260; // grãos que a nave perde na borda da sombra, antes de cair

const SOBRA_DE_GRAOS = 0.05; // os últimos, mais lentos, não seguram a volta

const DURACAO_S = { desgaste: 1.5, sumico: 0.3, volta: 2.4 };
const QUEDA = { giro: 1.1, aproximacao: 0.22, esticamento: 1.9 }; // giro em radianos por segundo
const VOLTA = { esticamento: 5.5, distancia: 260, oscilacoes: 0.9, remontagem: { inicio: 0.3, fim: 0.75 } };

const SEM_ESTICAMENTO = { direcao: { x: 1, y: 0 }, quanto: 1 };
const INTEIRA = { lado: { x: 0, y: 0 }, quanto: 0 };

const limitar = (valor, minimo, maximo) => Math.max(minimo, Math.min(maximo, valor));
const misturar = (inicio, fim, quanto) => inicio + (fim - inicio) * quanto;

function transicaoSuave(inicio, fim, valor) {
  const progresso = limitar((valor - inicio) / (fim - inicio), 0, 1);
  return progresso * progresso * (3 - 2 * progresso);
}

// Aproxima o valor do alvo no mesmo ritmo em qualquer taxa de quadros
export function aproximar(valor, alvo, rapidez, segundos) {
  return valor + (alvo - valor) * (1 - Math.exp(-rapidez * segundos));
}

const calcularTombo = (distancia) => limitar(distancia * TOMBO.porPixel, -TOMBO.maximo, TOMBO.maximo);

// De onde o ponto está, visto do centro do buraco negro
function emRelacaoAoCentro(ponto, centro) {
  const x = ponto.x - centro.x;
  const y = ponto.y - centro.y;
  return { distancia: Math.hypot(x, y), angulo: Math.atan2(y, x) };
}

/** `aoAtravessar({ x, y })` é chamada quando a nave some no buraco negro e quando reaparece. */
export function criarNave({ aoAtravessar }) {
  const nave = {
    x: 0,
    y: 0,
    presenca: 0,
    escala: 1,
    giro: 0,
    desgaste: INTEIRA, // quanto: 0 inteira, 1 desmanchada; lado: por onde começa
    tombo: { horizontal: 0, vertical: 0 },
    esticamento: SEM_ESTICAMENTO,
  };
  const graos = criarGraos();
  const inclinacao = () => [POSE.horizontal + nave.tombo.horizontal, POSE.vertical + nave.tombo.vertical];
  let etapa = voar;
  let tempoNaEtapa = 0;
  let inicioDaQueda;

  function mudarPara(novaEtapa) {
    etapa = novaEtapa;
    tempoNaEtapa = 0;
  }

  function tombarPara(horizontal, vertical, segundos) {
    nave.tombo.horizontal = aproximar(nave.tombo.horizontal, horizontal, RAPIDEZ.tombo, segundos);
    nave.tombo.vertical = aproximar(nave.tombo.vertical, vertical, RAPIDEZ.tombo, segundos);
  }

  function irAte(destino, segundos) {
    nave.x = aproximar(nave.x, destino.x, RAPIDEZ.seguir, segundos);
    nave.y = aproximar(nave.y, destino.y, RAPIDEZ.seguir, segundos);
    tombarPara(calcularTombo(destino.x - nave.x), calcularTombo(destino.y - nave.y), segundos);
  }

  // Quanto a gravidade age numa distância: 0 fora do alcance, 1 na borda da sombra
  function forcaDaGravidade(distancia, { tamanho }) {
    return 1 - transicaoSuave(GRAVIDADE.captura * tamanho, GRAVIDADE.alcance * tamanho, distancia);
  }

  function voar(segundos, { mouse, buracoNegro }) {
    const estavaEscondida = nave.presenca < 0.01;
    if (estavaEscondida && mouse.presente) Object.assign(nave, { x: mouse.x, y: mouse.y });
    nave.presenca = aproximar(nave.presenca, mouse.presente ? 1 : 0, RAPIDEZ.presenca, segundos);
    nave.giro += GIRO * segundos;

    if (!buracoNegro.aoLadoDoTexto) {
      nave.esticamento = SEM_ESTICAMENTO;
      irAte(mouse, segundos);
      return;
    }

    const puxao = GRAVIDADE.puxao * forcaDaGravidade(emRelacaoAoCentro(mouse, buracoNegro).distancia, buracoNegro);
    irAte(
      { x: misturar(mouse.x, buracoNegro.x, puxao), y: misturar(mouse.y, buracoNegro.y, puxao) },
      segundos
    );

    const { distancia, angulo } = emRelacaoAoCentro(nave, buracoNegro);
    const forca = forcaDaGravidade(distancia, buracoNegro);
    const paraFora = { x: Math.cos(angulo), y: Math.sin(angulo) };
    nave.esticamento = { direcao: paraFora, quanto: 1 + GRAVIDADE.esticamento * forca };
    if (!mouse.presente) return;

    graos.soltarPoeira(POEIRA_POR_SEGUNDO * forca * segundos, nave, inclinacao());
    if (distancia < GRAVIDADE.captura * buracoNegro.tamanho) {
      inicioDaQueda = { distancia, angulo, esticamento: nave.esticamento.quanto };
      nave.desgaste = { lado: ladoVoltadoPara(paraFora), quanto: 0 };
      mudarPara(desmanchar);
    }
  }

  // O lado da nave voltado para o buraco negro, medido no eixo dela (y para cima)
  function ladoVoltadoPara(paraFora) {
    const angulo = Math.atan2(paraFora.y, -paraFora.x) - nave.giro;
    return { x: Math.cos(angulo), y: Math.sin(angulo) };
  }

  function desmanchar(segundos, { buracoNegro }) {
    const progresso = Math.min(tempoNaEtapa / DURACAO_S.desgaste, 1);
    const angulo = inicioDaQueda.angulo - QUEDA.giro * tempoNaEtapa * progresso;
    const distancia = inicioDaQueda.distancia * (1 - QUEDA.aproximacao * progresso);
    const direcao = { x: Math.cos(angulo), y: Math.sin(angulo) };
    const desgasteAnterior = nave.desgaste.quanto;

    nave.x = buracoNegro.x + direcao.x * distancia;
    nave.y = buracoNegro.y + direcao.y * distancia;
    nave.esticamento = {
      direcao,
      quanto: misturar(inicioDaQueda.esticamento, QUEDA.esticamento, progresso),
    };
    nave.desgaste = { ...nave.desgaste, quanto: progresso };
    nave.presenca = 1;
    nave.giro += GIRO * segundos;
    tombarPara(0, 0, segundos);
    graos.soltarDesgastados(desgasteAnterior, nave, inclinacao());

    if (progresso === 1) mudarPara(escorrer);
  }

  // A nave já não existe: espera quase todos os grãos serem engolidos
  function escorrer(segundos, { buracoNegro }) {
    nave.presenca = 0;
    if (graos.parteCaindo() > SOBRA_DE_GRAOS) return;
    aoAtravessar(buracoNegro);
    mudarPara(sumir);
  }

  function sumir(segundos, { saida }) {
    if (tempoNaEtapa < DURACAO_S.sumico) return;
    aoAtravessar(saida);
    mudarPara(voltar);
  }

  // Um risco horizontal que encolhe feito mola até a forma normal
  function poseNaVolta(progresso, saida) {
    const mola = Math.exp(-3.5 * progresso) * Math.cos(VOLTA.oscilacoes * 2 * Math.PI * progresso) * (1 - progresso);
    return {
      x: saida.x - VOLTA.distancia * (1 - progresso) ** 4,
      y: saida.y,
      esticamento: { ...SEM_ESTICAMENTO, quanto: Math.max(1 + VOLTA.esticamento * mola, 0.7) },
    };
  }

  function voltar(segundos, { saida }) {
    const progresso = Math.min(tempoNaEtapa / DURACAO_S.volta, 1);
    const { inicio, fim } = VOLTA.remontagem;

    Object.assign(nave, poseNaVolta(progresso, saida), { presenca: 1 });
    nave.desgaste = { ...INTEIRA, quanto: 1 - transicaoSuave(inicio, fim, progresso) };
    nave.giro += GIRO * segundos;
    graos.remontar(progresso, nave, inclinacao(), (doGrao) => poseNaVolta(doGrao, saida));

    if (progresso === 1) {
      Object.assign(nave, { desgaste: INTEIRA, esticamento: SEM_ESTICAMENTO });
      mudarPara(esperar);
    }
  }

  // Fica à esquerda até o mouse se afastar do buraco negro; senão, cairia de novo sem parar
  function esperar(segundos, { mouse, buracoNegro, saida }) {
    nave.giro += GIRO * segundos;
    irAte(saida, segundos);
    const { distancia } = emRelacaoAoCentro(mouse, buracoNegro);
    if (!mouse.presente || distancia > GRAVIDADE.alcance * buracoNegro.tamanho) mudarPara(voar);
  }

  return {
    estado: nave,
    inclinacao,
    graosSoltos: graos.soltos,
    atualizar(segundos, ambiente) {
      tempoNaEtapa += segundos;
      etapa(segundos, ambiente);
      const { buracoNegro } = ambiente;
      graos.cair(segundos, buracoNegro, GRAVIDADE.captura * buracoNegro.tamanho);
    },
  };
}

// O Cata-vento, a nave que segue o mouse. Quanto mais perto do buraco negro, mais a maré a estica e
// arranca grãos dela, que entram em órbita. Perto demais, ela mesma entra em órbita e
// se desmancha num anel, que se apaga no horizonte. Depois os grãos saem à
// esquerda do texto, esticados, e remontam a nave. Posições em px, com o y para baixo.

import { criarGraos } from "./graos.js";
import { criarLente, entrarEmOrbita, orbitar } from "./orbita.js";

const RAPIDEZ = { seguir: 5, presenca: 6, tombo: 6, desgaste: 4 }; // maior = responde mais depressa
const GIRO = 0.4; // radianos por segundo

// Pose em radianos: parada, a nave já aparece de lado; em movimento, tomba para onde vai
const POSE = { horizontal: -0.45, vertical: 0.5 };
const TOMBO = { porPixel: 0.004, maximo: 0.55 };

// Distâncias até o centro do buraco negro, em relação ao tamanho dele na tela
// (`soltura`: o quanto o mouse se afasta para a nave voltar a segui-lo)
const GRAVIDADE = { alcance: 0.68, soltura: 0.5, captura: 0.36, puxao: 0.22, esticamento: 0.6 };

// No máximo, antes de cair
const POEIRA_POR_SEGUNDO = 3200; // grãos
const DESGASTE_ANTES_DA_QUEDA = 0.55; // 0 inteira, 1 desmanchada

const SOBRA_DE_GRAOS = 0.08; // os últimos, mais lentos, não seguram a volta

const DURACAO_S = { desgaste: 1.8, sumico: 0.3, volta: 2.4 };
const ESTICAMENTO_NA_QUEDA = 3.2;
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

/** `aoReaparecer({ x, y })` é chamada quando a nave começa a voltar, à esquerda. */
export function criarNave({ aoReaparecer }) {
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

  // Quanto a gravidade age numa distância: 0 fora do alcance, 1 onde a nave é capturada
  function forcaDaGravidade(distancia, { tamanho }) {
    return 1 - transicaoSuave(GRAVIDADE.captura * tamanho, GRAVIDADE.alcance * tamanho, distancia);
  }

  function voar(segundos, { mouse, buracoNegro, lente }) {
    const estavaEscondida = nave.presenca < 0.01;
    if (estavaEscondida && mouse.presente) Object.assign(nave, { x: mouse.x, y: mouse.y });
    nave.presenca = aproximar(nave.presenca, mouse.presente ? 1 : 0, RAPIDEZ.presenca, segundos);

    if (!buracoNegro.aoLadoDoTexto) {
      Object.assign(nave, { esticamento: SEM_ESTICAMENTO, desgaste: INTEIRA });
      irAte(mouse, segundos);
      return;
    }

    const puxao = GRAVIDADE.puxao * forcaDaGravidade(emRelacaoAoCentro(mouse, buracoNegro).distancia, buracoNegro);
    irAte(
      { x: misturar(mouse.x, buracoNegro.x, puxao), y: misturar(mouse.y, buracoNegro.y, puxao) },
      segundos
    );

    const { distancia, angulo } = emRelacaoAoCentro(nave, buracoNegro);
    const forca = mouse.presente ? forcaDaGravidade(distancia, buracoNegro) : 0;
    const paraFora = { x: Math.cos(angulo), y: Math.sin(angulo) };
    nave.esticamento = { direcao: paraFora, quanto: 1 + GRAVIDADE.esticamento * forca };
    nave.desgaste = {
      lado: ladoVoltadoPara(paraFora),
      quanto: aproximar(nave.desgaste.quanto, DESGASTE_ANTES_DA_QUEDA * forca, RAPIDEZ.desgaste, segundos),
    };
    graos.soltarPoeira(POEIRA_POR_SEGUNDO * Math.sqrt(forca) * segundos, nave, inclinacao(), lente);
    if (!mouse.presente) return;

    if (distancia < GRAVIDADE.captura * buracoNegro.tamanho) {
      inicioDaQueda = { esticamento: nave.esticamento.quanto, desgaste: nave.desgaste.quanto };
      entrarEmOrbita(nave, lente);
      mudarPara(desmanchar);
    }
  }

  // A direção do buraco negro, medida no eixo dela (y para cima)
  function ladoVoltadoPara(paraFora) {
    const angulo = Math.atan2(paraFora.y, -paraFora.x) - nave.giro;
    return { x: Math.cos(angulo), y: Math.sin(angulo) };
  }

  function desmanchar(segundos, { buracoNegro, lente }) {
    const progresso = Math.min(tempoNaEtapa / DURACAO_S.desgaste, 1);
    const desgasteAnterior = nave.desgaste.quanto;
    orbitar(nave, segundos, 1);
    lente.levarATela(nave);

    const { angulo } = emRelacaoAoCentro(nave, buracoNegro);
    const direcao = { x: Math.cos(angulo), y: Math.sin(angulo) };
    nave.esticamento = {
      direcao,
      quanto: misturar(inicioDaQueda.esticamento, ESTICAMENTO_NA_QUEDA, progresso),
    };
    nave.desgaste = {
      lado: ladoVoltadoPara(direcao),
      quanto: misturar(inicioDaQueda.desgaste, 1, progresso),
    };
    nave.presenca = 1;
    tombarPara(0, 0, segundos);
    graos.soltarDesgastados(desgasteAnterior, nave, inclinacao(), lente);

    if (progresso === 1) mudarPara(escorrer);
  }

  // A nave já não existe: espera quase todos os grãos se apagarem no horizonte
  function escorrer() {
    nave.presenca = 0;
    if (graos.parteEmOrbita() > SOBRA_DE_GRAOS) return;
    mudarPara(sumir);
  }

  function sumir(segundos, { saida }) {
    if (tempoNaEtapa < DURACAO_S.sumico) return;
    aoReaparecer(saida);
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
    graos.remontar(progresso, nave, inclinacao(), (doGrao) => poseNaVolta(doGrao, saida));

    if (progresso === 1) {
      Object.assign(nave, { desgaste: INTEIRA, esticamento: SEM_ESTICAMENTO });
      mudarPara(esperar);
    }
  }

  // Fica à esquerda até o mouse se afastar do buraco negro; senão, cairia de novo sem parar
  function esperar(segundos, { mouse, buracoNegro, saida }) {
    irAte(saida, segundos);
    const { distancia } = emRelacaoAoCentro(mouse, buracoNegro);
    if (!mouse.presente || distancia > GRAVIDADE.soltura * buracoNegro.tamanho) mudarPara(voar);
  }

  return {
    estado: nave,
    inclinacao,
    graosSoltos: graos.soltos,
    atualizar(segundos, ambiente) {
      tempoNaEtapa += segundos;
      nave.giro += GIRO * segundos;
      const lente = criarLente(ambiente.buracoNegro);
      graos.orbitar(segundos, lente);
      etapa(segundos, { ...ambiente, lente });
    },
  };
}

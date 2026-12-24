// A nave que segue o mouse. Perto demais do buraco negro ela é puxada, cai em
// espiral, some lá dentro e reaparece à esquerda do texto, esticada, até voltar
// à forma normal. As posições são em px, com o y para baixo.

const RAPIDEZ = { seguir: 5, presenca: 6, tombo: 6 }; // maior = responde mais depressa
const GIRO = { normal: 0.45, naQueda: 5 }; // radianos por segundo

// Pose em radianos: parada, a nave já aparece de lado; em movimento, tomba para onde vai
const POSE = { horizontal: -0.45, vertical: 0.5 };
const TOMBO = { porPixel: 0.004, maximo: 0.55 };

// Distâncias até o centro do buraco negro, em relação ao tamanho dele na tela
const GRAVIDADE = { alcance: 0.42, captura: 0.2, puxao: 0.45, esticamento: 0.35 };

const DURACAO_S = { queda: 1.9, sumico: 0.45, volta: 2.1 };
const QUEDA = { voltas: 0.8, escalaFinal: 0.12, esticamento: 3.6 };
const VOLTA = { esticamento: 5.5, distancia: 260, oscilacoes: 0.9 };

const SEM_ESTICAMENTO = { x: 1, y: 0, quanto: 1 };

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
    tombo: { horizontal: 0, vertical: 0 },
    esticamento: SEM_ESTICAMENTO,
  };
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
    nave.giro += GIRO.normal * segundos;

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
    nave.esticamento = {
      x: Math.cos(angulo),
      y: Math.sin(angulo),
      quanto: 1 + GRAVIDADE.esticamento * forcaDaGravidade(distancia, buracoNegro),
    };

    if (mouse.presente && distancia < GRAVIDADE.captura * buracoNegro.tamanho) {
      inicioDaQueda = { distancia, angulo, esticamento: nave.esticamento.quanto };
      mudarPara(cair);
    }
  }

  function cair(segundos, { buracoNegro }) {
    const progresso = Math.min(tempoNaEtapa / DURACAO_S.queda, 1);
    const angulo = inicioDaQueda.angulo - QUEDA.voltas * 2 * Math.PI * progresso ** 1.6;
    const distancia = inicioDaQueda.distancia * (1 - progresso ** 2.2);

    nave.x = buracoNegro.x + Math.cos(angulo) * distancia;
    nave.y = buracoNegro.y + Math.sin(angulo) * distancia;
    nave.escala = misturar(1, QUEDA.escalaFinal, progresso ** 2.6);
    nave.esticamento = {
      x: Math.cos(angulo),
      y: Math.sin(angulo),
      quanto: misturar(inicioDaQueda.esticamento, QUEDA.esticamento, progresso),
    };
    nave.presenca = 1 - transicaoSuave(0.8, 1, progresso);
    nave.giro += misturar(GIRO.normal, GIRO.naQueda, progresso) * segundos;
    tombarPara(0, 0, segundos);

    if (progresso === 1) {
      aoAtravessar(buracoNegro);
      mudarPara(sumir);
    }
  }

  function sumir(segundos, { saida }) {
    nave.presenca = 0;
    if (tempoNaEtapa < DURACAO_S.sumico) return;
    aoAtravessar(saida);
    mudarPara(voltar);
  }

  // Sai como um risco horizontal e encolhe feito mola até a forma normal
  function voltar(segundos, { saida }) {
    const progresso = Math.min(tempoNaEtapa / DURACAO_S.volta, 1);
    const mola = Math.exp(-3.5 * progresso) * Math.cos(VOLTA.oscilacoes * 2 * Math.PI * progresso) * (1 - progresso);

    nave.x = saida.x - VOLTA.distancia * (1 - progresso) ** 4;
    nave.y = saida.y;
    nave.escala = misturar(QUEDA.escalaFinal, 1, transicaoSuave(-0.08, 0.16, progresso));
    nave.esticamento = { x: 1, y: 0, quanto: Math.max(1 + VOLTA.esticamento * mola, 0.7) };
    nave.presenca = transicaoSuave(0, 0.12, progresso);
    nave.giro += misturar(GIRO.naQueda, GIRO.normal, progresso) * segundos;

    if (progresso === 1) {
      Object.assign(nave, { escala: 1, esticamento: SEM_ESTICAMENTO });
      mudarPara(esperar);
    }
  }

  // Fica à esquerda até o mouse se afastar do buraco negro; senão, cairia de novo sem parar
  function esperar(segundos, { mouse, buracoNegro, saida }) {
    nave.giro += GIRO.normal * segundos;
    irAte(saida, segundos);
    const { distancia } = emRelacaoAoCentro(mouse, buracoNegro);
    if (!mouse.presente || distancia > GRAVIDADE.alcance * buracoNegro.tamanho) mudarPara(voar);
  }

  return {
    estado: nave,
    inclinacao: () => [POSE.horizontal + nave.tombo.horizontal, POSE.vertical + nave.tombo.vertical],
    atualizar(segundos, ambiente) {
      tempoNaEtapa += segundos;
      etapa(segundos, ambiente);
    },
  };
}

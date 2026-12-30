// Fundo animado em WebGL: um buraco negro granulado que reage ao mouse, aos
// cliques e à rolagem. Na troca de tema, ele incha, some num ponto e renasce,
// espalhando a nova cor pela tela.

import { desenharAtlas } from "./atlas.js";
import { criarInteracao } from "./interacao.js";
import { DISTANCIA_DA_CAMERA, DISTANCIA_FOCAL, SHADER_DA_CENA, SHADER_DE_VERTICE, SHADER_DO_GRAO } from "./shaders.js";
import { TEMPOS } from "./voragem.js";
import { criarPrograma } from "./webgl.js";

const TEMA_ESCURO = 0;
const TEMA_CLARO = 1;
const MS_POR_SEGUNDO = 1000;
const RAPIDEZ_DO_DISCO = 4; // segundos do disco a cada segundo real
const TEMPO_INICIAL_DO_DISCO = 20; // segundos: posição do gás no começo e quando não há animação
const INTERVALO_MAXIMO_S = 0.1; // evita saltos ao voltar para a aba

// Posição da câmera, em radianos
const INCLINACAO = { base: 0.14, mouse: 0.07, rolagem: 0.3, minima: 0.05 };
const GIRO = { base: 0.3, mouse: 0.1, rolagem: -0.45 };
const DESLOCAMENTO_COM_O_MOUSE = 18; // px

// A cena é desenhada menor que a tela; se o computador não acompanhar, menor ainda
const REDUCAO_DA_CENA = { inicial: 2.5, maxima: 6, passo: 1.4 };
const QUADROS_POR_MEDICAO = 45;
const QUADRO_LENTO_S = 0.04; // 30 quadros por segundo ainda é aceitável: há telas e baterias que limitam nisso

const LETRA_DO_DISCO = 16; // px de cada caractere no atlas

const LARGURA_LATERAL_MINIMA = 220; // px livres ao lado do texto para o buraco negro caber ali

const INCHACO = 0.55; // quanto o buraco negro cresce enquanto engole a página
const TAMANHO_MINIMO = 0.01; // no colapso, vira um ponto
const ACELERACAO_DO_DISCO = 3;
const ABERTURA_DO_DISCO = 0.2; // radianos: a câmera sobe e mostra mais o disco enquanto ele puxa
const ALCANCE_DA_ESCURIDAO = 3.4; // raios da sombra: no tema claro, o espaço em volta escurece
// Raio da sombra na imagem: a luz que passa a menos de 2,6 raios do horizonte não escapa
const RAIO_DA_SOMBRA = (2.6 * DISTANCIA_FOCAL) / DISTANCIA_DA_CAMERA;

const limitar = (valor) => Math.min(Math.max(valor, 0), 1);
const suavizar = (progresso) => 0.5 - 0.5 * Math.cos(Math.PI * progresso);
const desacelerar = (progresso) => 1 - (1 - progresso) ** 3;
const valorDoTema = (tema) => (tema === "light" ? TEMA_CLARO : TEMA_ESCURO);

function criarProgramaDeTelaCheia(gl, fragmento) {
  return criarPrograma(gl, { vertice: SHADER_DE_VERTICE, fragmento, atributos: ["aPosicao"] });
}

// Um único triângulo que cobre a tela inteira, usado pelas duas passadas
function criarTrianguloDeTelaCheia(gl) {
  const vertices = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
}

function criarTelaDaCena(gl) {
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return gl.createFramebuffer();
}

// O disco é escrito com estes caracteres enquanto engole a página
function enviarAtlasDoDisco(gl, { programa, uniforms }) {
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, desenharAtlas(LETRA_DO_DISCO));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.activeTexture(gl.TEXTURE0);
  gl.useProgram(programa);
  gl.uniform1i(uniforms.uAtlas, 1);
}

function redimensionarTelaDaCena(gl, telaDaCena, { largura, altura }) {
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, largura, altura, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const textura = gl.getParameter(gl.TEXTURE_BINDING_2D);
  gl.bindFramebuffer(gl.FRAMEBUFFER, telaDaCena);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, textura, 0);
}

function medirColuna(coluna) {
  const { left, width } = coluna.getBoundingClientRect();
  return { centro: left + width / 2, metade: width / 2, fim: left + width };
}

// Em telas largas, o buraco negro fica no espaço à direita do texto.
// Em telas estreitas, aparece no alto, atrás do conteúdo.
function enquadrar(coluna) {
  const larguraLateral = innerWidth - coluna.fim;
  if (larguraLateral >= LARGURA_LATERAL_MINIMA) {
    return {
      x: coluna.fim + larguraLateral * 0.54,
      y: innerHeight * 0.44,
      escala: Math.min(innerHeight, Math.max(larguraLateral * 1.7, 620)),
    };
  }
  return {
    x: innerWidth * 0.76,
    y: innerHeight * 0.3,
    escala: Math.max(innerWidth * 0.8, 520),
  };
}

function posicionarCamera({ horizontal, vertical, rolagem }) {
  const inclinacao = INCLINACAO.base + vertical * INCLINACAO.mouse + rolagem * INCLINACAO.rolagem;
  return {
    inclinacao: Math.max(inclinacao, INCLINACAO.minima),
    giro: GIRO.base + horizontal * GIRO.mouse + rolagem * GIRO.rolagem,
  };
}

/** Estado do buraco negro a cada instante da troca de tema (ms desde o clique). */
function calcularVoragem(ms) {
  const progresso = ({ inicio, duracao }) => limitar((ms - inicio) / duracao);
  const inchaco = suavizar(progresso(TEMPOS.inchaco));
  const colapso = progresso(TEMPOS.colapso) ** 2;
  const renascimento = desacelerar(progresso(TEMPOS.renascimento));
  const tamanho = ms < TEMPOS.renascimento.inicio ? (1 + INCHACO * inchaco) * (1 - colapso) : renascimento;
  return {
    tamanho: Math.max(tamanho, TAMANHO_MINIMO),
    forca: inchaco * (1 - colapso),
    frente: progresso(TEMPOS.frente),
  };
}

const SEM_VORAGEM = { tamanho: 1, forca: 0, frente: 1 };

function criarFundo({ gl, canvas, elementoDaColuna, temaInicial, animado }) {
  const cena = criarProgramaDeTelaCheia(gl, SHADER_DA_CENA);
  const grao = criarProgramaDeTelaCheia(gl, SHADER_DO_GRAO);
  criarTrianguloDeTelaCheia(gl);
  const telaDaCena = criarTelaDaCena(gl);
  enviarAtlasDoDisco(gl, grao);
  const interacao = criarInteracao();

  const troca = {
    origem: valorDoTema(temaInicial),
    destino: valorDoTema(temaInicial),
    inicio: 0,
    emAndamento: false,
  };
  let voragem = SEM_VORAGEM;
  let tempoDoDisco = TEMPO_INICIAL_DO_DISCO;
  const medicao = { quadros: 0, segundos: 0 };
  let reducao = REDUCAO_DA_CENA.inicial;
  let tamanhoDaCena;
  let coluna;
  let enquadramento;
  let quadroAnterior = performance.now();

  // Desenha em pixels de CSS (1:1) para o grão ficar visível e nítido
  function ajustarAoTamanhoDaTela() {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    coluna = medirColuna(elementoDaColuna);
    enquadramento = enquadrar(coluna);
    tamanhoDaCena = {
      largura: Math.ceil(innerWidth / reducao),
      altura: Math.ceil(innerHeight / reducao),
    };
    redimensionarTelaDaCena(gl, telaDaCena, tamanhoDaCena);
  }

  function reduzirCenaSeEstiverLento(segundos) {
    medicao.quadros += 1;
    medicao.segundos += segundos;
    if (medicao.quadros < QUADROS_POR_MEDICAO) return;

    const estaLento = medicao.segundos / medicao.quadros > QUADRO_LENTO_S;
    Object.assign(medicao, { quadros: 0, segundos: 0 });
    if (estaLento && reducao < REDUCAO_DA_CENA.maxima) {
      reducao = Math.min(reducao * REDUCAO_DA_CENA.passo, REDUCAO_DA_CENA.maxima);
      ajustarAoTamanhoDaTela();
    }
  }

  function atualizarVoragem(agora) {
    if (!troca.emAndamento) return;

    const ms = Math.max(agora - troca.inicio, 0);
    if (ms < TEMPOS.total) {
      voragem = calcularVoragem(ms);
      return;
    }
    Object.assign(troca, { origem: troca.destino, emAndamento: false });
    voragem = SEM_VORAGEM;
  }

  // O buraco negro se desloca um pouco no sentido contrário ao do mouse
  function verBuracoNegro() {
    const { inclinacao, giro } = posicionarCamera(interacao.camera);
    const tamanho = enquadramento.escala * voragem.tamanho;
    return {
      x: enquadramento.x - interacao.camera.horizontal * DESLOCAMENTO_COM_O_MOUSE,
      y: enquadramento.y - interacao.camera.vertical * DESLOCAMENTO_COM_O_MOUSE,
      tamanho,
      raio: tamanho * RAIO_DA_SOMBRA,
      escuridao: tamanho * RAIO_DA_SOMBRA * ALCANCE_DA_ESCURIDAO * voragem.forca,
      inclinacao: inclinacao + ABERTURA_DO_DISCO * voragem.forca,
      giro,
    };
  }

  function desenharCena() {
    const { programa, uniforms } = cena;
    const { x, y, tamanho, inclinacao, giro } = verBuracoNegro();

    gl.bindFramebuffer(gl.FRAMEBUFFER, telaDaCena);
    gl.viewport(0, 0, tamanhoDaCena.largura, tamanhoDaCena.altura);
    gl.useProgram(programa);
    gl.uniform2f(uniforms.uCentro, x / reducao, (innerHeight - y) / reducao);
    gl.uniform1f(uniforms.uEscala, tamanho / reducao);
    gl.uniform1f(uniforms.uTempo, tempoDoDisco);
    gl.uniform1f(uniforms.uInclinacao, inclinacao);
    gl.uniform1f(uniforms.uGiro, giro);
    gl.uniform1f(uniforms.uForca, voragem.forca);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function desenharGrao(agora) {
    const { programa, uniforms } = grao;
    const { x, y, raio, escuridao } = verBuracoNegro();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(programa);
    gl.uniform2f(uniforms.uResolucao, canvas.width, canvas.height);
    gl.uniform2f(uniforms.uTamanhoDaCena, tamanhoDaCena.largura, tamanhoDaCena.altura);
    gl.uniform2f(uniforms.uColuna, coluna.centro, coluna.metade);
    gl.uniform3fv(uniforms.uOndas, interacao.ondasParaOShader(agora));
    gl.uniform2f(uniforms.uBuraco, x, innerHeight - y);
    gl.uniform1f(uniforms.uSombra, raio);
    gl.uniform1f(uniforms.uEscuridao, escuridao);
    gl.uniform1f(uniforms.uVoragem, voragem.forca);
    gl.uniform1f(uniforms.uTempo, tempoDoDisco);
    gl.uniform1f(uniforms.uProgresso, voragem.frente);
    gl.uniform1f(uniforms.uTemaDeOrigem, troca.origem);
    gl.uniform1f(uniforms.uTemaDeDestino, troca.destino);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function desenhar(agora) {
    desenharCena();
    desenharGrao(agora);
  }

  function animar(agora) {
    const segundos = Math.min(Math.max(agora - quadroAnterior, 0) / MS_POR_SEGUNDO, INTERVALO_MAXIMO_S);
    quadroAnterior = agora;
    interacao.atualizar(segundos);
    atualizarVoragem(agora);
    tempoDoDisco += segundos * RAPIDEZ_DO_DISCO * (1 + ACELERACAO_DO_DISCO * voragem.forca);
    reduzirCenaSeEstiverLento(segundos);
    desenhar(agora);
    requestAnimationFrame(animar);
  }

  addEventListener("resize", () => {
    ajustarAoTamanhoDaTela();
    desenhar(performance.now());
  });

  ajustarAoTamanhoDaTela();
  requestAnimationFrame(animado ? animar : desenhar); // com "reduzir movimento", o fundo fica parado

  return {
    trocarTema(novoTema) {
      const tema = valorDoTema(novoTema);
      Object.assign(troca, { origem: tema, destino: tema });
      if (!animado) requestAnimationFrame(desenhar);
    },
    /** Começa a troca de tema animada e devolve o instante do início. */
    engolir(novoTema) {
      Object.assign(troca, {
        origem: troca.destino,
        destino: valorDoTema(novoTema),
        inicio: performance.now(),
        emAndamento: true,
      });
      return troca.inicio;
    },
    verBuraco: verBuracoNegro,
  };
}

/**
 * Liga o fundo animado no canvas.
 * Se o WebGL faltar ou falhar, remove o canvas e o fundo fica liso, na cor do tema
 * definida no CSS. O resto da página continua funcionando.
 */
export function iniciarFundo({ canvas, coluna, temaInicial, animado = true }) {
  const fundoLiso = {
    trocarTema() {},
    engolir: () => performance.now(),
    // sem buraco negro, a página some no centro
    verBuraco: () => ({ x: innerWidth / 2, y: innerHeight / 2, raio: 40, escuridao: 0, giro: 0, inclinacao: 0.3 }),
  };
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false });
  if (!gl) {
    canvas.remove();
    return fundoLiso;
  }

  try {
    return criarFundo({ gl, canvas, elementoDaColuna: coluna, temaInicial, animado });
  } catch (erro) {
    console.error("Fundo animado desligado:", erro);
    canvas.remove();
    return fundoLiso;
  }
}

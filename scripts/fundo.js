// Fundo animado em WebGL: um buraco negro granulado que reage ao mouse, aos
// cliques e à rolagem, com a nave Cata-vento, que segue o mouse. Na troca de tema, a
// nova cor se espalha pela tela num "dissolver" granulado.

import { criarInteracao } from "./interacao.js";
import { criarNave } from "./nave.js";
import { RAPIDEZ_DO_DISCO } from "./orbita.js";
import { SHADER_DA_CENA, SHADER_DE_VERTICE, SHADER_DO_GRAO, SHADERS_DOS_SOLTOS } from "./shaders.js";

const TEMA_ESCURO = 0;
const TEMA_CLARO = 1;
const MS_POR_SEGUNDO = 1000;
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

const LARGURA_LATERAL_MINIMA = 220; // px livres ao lado do texto para o buraco negro caber ali

const suavizar = (progresso) => 0.5 - 0.5 * Math.cos(Math.PI * progresso);
const valorDoTema = (tema) => (tema === "light" ? TEMA_CLARO : TEMA_ESCURO);

function compilarShader(gl, tipo, codigo) {
  const shader = gl.createShader(tipo);
  gl.shaderSource(shader, codigo);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(`Shader não compilou: ${gl.getShaderInfoLog(shader)}`);
  }
  return shader;
}

function localizarUniforms(gl, programa) {
  const quantidade = gl.getProgramParameter(programa, gl.ACTIVE_UNIFORMS);
  const nomes = Array.from({ length: quantidade }, (_, indice) =>
    gl.getActiveUniform(programa, indice).name.replace("[0]", "")
  );
  return Object.fromEntries(nomes.map((nome) => [nome, gl.getUniformLocation(programa, nome)]));
}

function criarPrograma(gl, shaderDeFragmento, shaderDeVertice = SHADER_DE_VERTICE) {
  const programa = gl.createProgram();
  gl.attachShader(programa, compilarShader(gl, gl.VERTEX_SHADER, shaderDeVertice));
  gl.attachShader(programa, compilarShader(gl, gl.FRAGMENT_SHADER, shaderDeFragmento));
  gl.bindAttribLocation(programa, 0, "aPosicao");
  gl.bindAttribLocation(programa, 1, "aTamanhoELuz");
  gl.linkProgram(programa);
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) {
    throw new Error(`Programa WebGL não ligou: ${gl.getProgramInfoLog(programa)}`);
  }
  return { programa, uniforms: localizarUniforms(gl, programa) };
}

// Um único triângulo que cobre a tela inteira, usado pelas duas passadas
function criarTrianguloDeTelaCheia(gl) {
  const vertices = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  return vertices;
}

function usarVertices(gl, vertices) {
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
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

function redimensionarTelaDaCena(gl, telaDaCena, { largura, altura }) {
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, largura, altura, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const textura = gl.getParameter(gl.TEXTURE_BINDING_2D);
  gl.bindFramebuffer(gl.FRAMEBUFFER, telaDaCena);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, textura, 0);
}

function medirColuna(coluna) {
  const { left, width } = coluna.getBoundingClientRect();
  return { inicio: left, centro: left + width / 2, metade: width / 2, fim: left + width };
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
      aoLadoDoTexto: true,
    };
  }
  return {
    x: innerWidth * 0.76,
    y: innerHeight * 0.3,
    escala: Math.max(innerWidth * 0.8, 520),
    aoLadoDoTexto: false,
  };
}

function posicionarCamera({ horizontal, vertical, rolagem }) {
  const inclinacao = INCLINACAO.base + vertical * INCLINACAO.mouse + rolagem * INCLINACAO.rolagem;
  return {
    inclinacao: Math.max(inclinacao, INCLINACAO.minima),
    giro: GIRO.base + horizontal * GIRO.mouse + rolagem * GIRO.rolagem,
  };
}

function criarFundo({ gl, canvas, elementoDaColuna, temaInicial, animado }) {
  const cena = criarPrograma(gl, SHADER_DA_CENA);
  const grao = criarPrograma(gl, SHADER_DO_GRAO);
  const soltos = criarPrograma(gl, SHADERS_DOS_SOLTOS.fragmento, SHADERS_DOS_SOLTOS.vertice);
  const triangulo = criarTrianguloDeTelaCheia(gl);
  const verticesDosSoltos = gl.createBuffer();
  const telaDaCena = criarTelaDaCena(gl);
  const interacao = criarInteracao();
  const nave = criarNave({ aoReaparecer: interacao.soltarOnda });


  const troca = {
    origem: valorDoTema(temaInicial),
    destino: valorDoTema(temaInicial),
    inicio: 0,
    duracao: 1,
    emAndamento: false,
  };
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

  function progressoDaTroca(agora) {
    if (!troca.emAndamento) return 1;

    const progresso = Math.min((agora - troca.inicio) / troca.duracao, 1);
    if (progresso === 1) {
      troca.emAndamento = false;
      troca.origem = troca.destino;
    }
    return suavizar(progresso);
  }

  // O buraco negro se desloca um pouco no sentido contrário ao do mouse
  function verBuracoNegro() {
    return {
      x: enquadramento.x - interacao.camera.horizontal * DESLOCAMENTO_COM_O_MOUSE,
      y: enquadramento.y - interacao.camera.vertical * DESLOCAMENTO_COM_O_MOUSE,
      tamanho: enquadramento.escala,
      aoLadoDoTexto: enquadramento.aoLadoDoTexto,
      ...posicionarCamera(interacao.camera),
    };
  }

  function moverNave(segundos) {
    nave.atualizar(segundos, {
      mouse: interacao.mouse,
      buracoNegro: verBuracoNegro(),
      saida: { x: coluna.inicio / 2, y: innerHeight / 2 },
    });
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
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function desenharGrao(agora) {
    const { programa, uniforms } = grao;
    const { x, y, presenca, escala, giro, esticamento, desgaste } = nave.estado;
    const buracoNegro = verBuracoNegro();

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(programa);
    gl.uniform2f(uniforms.uResolucao, canvas.width, canvas.height);
    gl.uniform2f(uniforms.uColuna, coluna.centro, coluna.metade);
    gl.uniform2f(uniforms.uNave, x, innerHeight - y);
    gl.uniform1f(uniforms.uPresencaDaNave, presenca);
    gl.uniform1f(uniforms.uEscalaDaNave, escala);
    gl.uniform1f(uniforms.uGiroDaNave, giro);
    gl.uniform3f(uniforms.uEsticamento, esticamento.direcao.x, -esticamento.direcao.y, esticamento.quanto);
    gl.uniform3f(uniforms.uDesgaste, desgaste.lado.x, desgaste.lado.y, desgaste.quanto);
    gl.uniform2f(uniforms.uInclinacaoDaNave, ...nave.inclinacao());
    gl.uniform2f(uniforms.uBuracoNegro, buracoNegro.x, innerHeight - buracoNegro.y);
    gl.uniform3fv(uniforms.uOndas, interacao.ondasParaOShader(agora));
    gl.uniform1f(uniforms.uProgresso, progressoDaTroca(agora));
    gl.uniform1f(uniforms.uTemaDeOrigem, troca.origem);
    gl.uniform1f(uniforms.uTemaDeDestino, troca.destino);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // Cada vértice: x, y, tamanho e luz
  function desenharVerticesSoltos(vertices, forma) {
    if (vertices.length === 0) return;
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.DYNAMIC_DRAW);
    gl.drawArrays(forma, 0, vertices.length / 4);
  }

  function desenharGraosSoltos() {
    const bytesPorVertice = 4 * Float32Array.BYTES_PER_ELEMENT;
    gl.bindBuffer(gl.ARRAY_BUFFER, verticesDosSoltos);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, bytesPorVertice, 0);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, bytesPorVertice, 2 * Float32Array.BYTES_PER_ELEMENT);
    gl.enableVertexAttribArray(1);
    gl.useProgram(soltos.programa);
    gl.uniform2f(soltos.uniforms.uResolucao, canvas.width, canvas.height);
    gl.uniform1f(soltos.uniforms.uTema, troca.destino);
    gl.uniform2f(soltos.uniforms.uColuna, coluna.centro, coluna.metade);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    desenharVerticesSoltos(nave.rastros(), gl.LINES);
    desenharVerticesSoltos(nave.graosSoltos(), gl.POINTS);
    gl.disable(gl.BLEND);
    gl.disableVertexAttribArray(1);
  }

  function desenhar(agora) {
    usarVertices(gl, triangulo);
    desenharCena();
    desenharGrao(agora);
    desenharGraosSoltos();
  }

  function animar(agora) {
    const segundos = Math.min(Math.max(agora - quadroAnterior, 0) / MS_POR_SEGUNDO, INTERVALO_MAXIMO_S);
    quadroAnterior = agora;
    interacao.atualizar(segundos);
    tempoDoDisco += segundos * RAPIDEZ_DO_DISCO;
    moverNave(segundos);
    reduzirCenaSeEstiverLento(segundos);
    desenhar(agora);
    requestAnimationFrame(animar);
  }

  // Com "reduzir movimento", o fundo fica parado e só acompanha a troca de tema
  function desenharTrocaDeTema(agora) {
    desenhar(agora);
    if (troca.emAndamento) requestAnimationFrame(desenharTrocaDeTema);
  }

  addEventListener("resize", () => {
    ajustarAoTamanhoDaTela();
    desenhar(performance.now());
  });

  ajustarAoTamanhoDaTela();
  requestAnimationFrame(animado ? animar : desenharTrocaDeTema);

  return {
    trocarTema(novoTema, duracaoMs) {
      Object.assign(troca, {
        origem: troca.destino,
        destino: valorDoTema(novoTema),
        inicio: performance.now(),
        duracao: duracaoMs,
        emAndamento: true,
      });
      if (!animado) requestAnimationFrame(desenharTrocaDeTema);
    },
  };
}

/**
 * Liga o fundo animado no canvas.
 * Se o WebGL faltar ou falhar, remove o canvas e o fundo fica liso, na cor do tema
 * definida no CSS. O resto da página continua funcionando.
 */
export function iniciarFundo({ canvas, coluna, temaInicial, animado = true }) {
  const fundoLiso = { trocarTema() {} };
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

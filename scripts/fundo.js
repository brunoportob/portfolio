// Fundo animado em WebGL: uma esfera de pontos granulados que flutua devagar,
// com nuvens de ruído em volta. Na troca de tema, a nova cor se espalha pela
// tela num "dissolver" granulado.

const TEMA_ESCURO = 0;
const TEMA_CLARO = 1;
const MS_POR_SEGUNDO = 1000;
const TEMPO_DO_QUADRO_PARADO = 20; // segundos: posição da esfera quando não há animação
const METADE_DA_COLUNA_PADRAO = 340; // px, metade de --max no CSS

const SHADER_DE_VERTICE = `
  attribute vec2 aPosicao;
  void main() { gl_Position = vec4(aPosicao, 0.0, 1.0); }
`;

const SHADER_DE_FRAGMENTO = `
  precision highp float;

  uniform vec2  uResolucao;
  uniform float uTempo;
  uniform float uTemaDeOrigem;   // 0 escuro, 1 claro
  uniform float uTemaDeDestino;
  uniform float uProgresso;      // 0 a 1 durante a troca de tema
  uniform float uMetadeDaColuna; // px: metade da largura da coluna de texto

  float hash(vec2 ponto) {
    ponto = fract(ponto * vec2(123.34, 456.21));
    ponto += dot(ponto, ponto + 45.32);
    return fract(ponto.x * ponto.y);
  }

  float ruido(vec2 ponto) {
    vec2 celula = floor(ponto);
    vec2 fracao = fract(ponto);
    vec2 curva = fracao * fracao * (3.0 - 2.0 * fracao);
    return mix(
      mix(hash(celula), hash(celula + vec2(1.0, 0.0)), curva.x),
      mix(hash(celula + vec2(0.0, 1.0)), hash(celula + vec2(1.0, 1.0)), curva.x),
      curva.y
    );
  }

  // Soma de camadas de ruído (fractal Brownian motion)
  float fbm(vec2 ponto) {
    float soma = 0.0;
    float amplitude = 0.5;
    for (int camada = 0; camada < 5; camada++) {
      soma += amplitude * ruido(ponto);
      ponto = ponto * 2.03 + vec2(1.7, 9.2);
      amplitude *= 0.5;
    }
    return soma;
  }

  const float RAIO_DA_ESFERA = 0.78;

  vec2 centroDaEsfera(float tempo) {
    return vec2(-0.42 + 0.06 * sin(tempo * 2.0), 0.22 + 0.05 * cos(tempo * 1.6));
  }

  // 1 dentro da esfera, 0 fora, com a borda suave
  float presencaDaEsfera(vec2 posicao, float tempo) {
    float distancia = length(posicao - centroDaEsfera(tempo)) / RAIO_DA_ESFERA;
    return smoothstep(1.03, 0.94, distancia);
  }

  // Mais pontos no lado iluminado (alto, à direita), menos no centro
  float densidadeDaEsfera(vec2 posicao, float tempo) {
    vec2 centro = centroDaEsfera(tempo);
    float distancia = length(posicao - centro) / RAIO_DA_ESFERA;
    vec2 direcao = normalize(posicao - centro + 0.0001);
    float luz = clamp(dot(direcao, normalize(vec2(0.55, 0.6))) * 0.5 + 0.5, 0.0, 1.0);
    return presencaDaEsfera(posicao, tempo) * (0.12 + 0.88 * luz * luz) * (1.0 - distancia * 0.35);
  }

  float densidadeDasNuvens(vec2 posicao, float tempo) {
    float foraDaEsfera = 1.0 - presencaDaEsfera(posicao, tempo);
    return smoothstep(0.5, 0.9, fbm(posicao * 1.8 - tempo * 1.5)) * 0.45 * foraDaEsfera;
  }

  // Atrás da coluna de texto quase não há grão, para o texto ficar legível
  float atenuacaoDaColuna() {
    float distanciaDoCentro = abs(gl_FragCoord.x - 0.5 * uResolucao.x);
    float foraDaColuna = smoothstep(uMetadeDaColuna, uMetadeDaColuna + 140.0, distanciaDoCentro);
    return mix(0.12, 1.0, foraDaColuna);
  }

  void main() {
    vec2 pixel = floor(gl_FragCoord.xy);
    vec2 posicao = (gl_FragCoord.xy - 0.5 * uResolucao) / min(uResolucao.x, uResolucao.y);
    float tempo = uTempo * 0.04;

    // Distorce o espaço com ruído para a forma "respirar"
    vec2 distorcao = vec2(fbm(posicao * 1.1 + tempo), fbm(posicao * 1.1 - tempo + 4.3));
    vec2 posicaoDistorcida = posicao + (distorcao - 0.5) * 0.45;

    float esfera = densidadeDaEsfera(posicaoDistorcida, tempo);
    float nuvens = densidadeDasNuvens(posicaoDistorcida, tempo);
    float densidade = pow(clamp(esfera + nuvens, 0.0, 1.0), 1.6) * 0.3 * atenuacaoDaColuna();

    // Grão: cada pixel acende ou não, conforme a densidade
    float pontoAceso = step(hash(pixel), densidade);

    // Troca de tema: a nova cor avança por manchas de ruído, com uma borda de grão
    float limiar = fbm(posicao * 2.6 + 11.0) * 0.8 + hash(pixel + 7.0) * 0.2;
    float avanco = mix(-0.02, 1.02, uProgresso);
    float jaTrocou = step(limiar, avanco);
    float emTroca = step(0.001, uProgresso) * step(uProgresso, 0.999);
    float borda = smoothstep(0.07, 0.0, abs(limiar - avanco)) * emTroca;
    pontoAceso = max(pontoAceso, step(hash(pixel + 3.0), borda * 0.7));

    float tema = mix(uTemaDeOrigem, uTemaDeDestino, jaTrocou);
    vec3 corDeFundo = mix(vec3(0.039), vec3(0.965), tema);
    vec3 corDoPonto = mix(vec3(0.32), vec3(0.72), tema); // pouco contraste: textura, não compete com o texto

    gl_FragColor = vec4(mix(corDeFundo, corDoPonto, pontoAceso), 1.0);
  }
`;

const NOMES_DOS_UNIFORMS = [
  "uResolucao",
  "uTempo",
  "uTemaDeOrigem",
  "uTemaDeDestino",
  "uProgresso",
  "uMetadeDaColuna",
];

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

function criarPrograma(gl) {
  const programa = gl.createProgram();
  gl.attachShader(programa, compilarShader(gl, gl.VERTEX_SHADER, SHADER_DE_VERTICE));
  gl.attachShader(programa, compilarShader(gl, gl.FRAGMENT_SHADER, SHADER_DE_FRAGMENTO));
  gl.linkProgram(programa);
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) {
    throw new Error(`Programa WebGL não ligou: ${gl.getProgramInfoLog(programa)}`);
  }
  gl.useProgram(programa);
  return programa;
}

// Um único triângulo que cobre a tela inteira
function criarTrianguloDeTelaCheia(gl, programa) {
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const atributo = gl.getAttribLocation(programa, "aPosicao");
  gl.enableVertexAttribArray(atributo);
  gl.vertexAttribPointer(atributo, 2, gl.FLOAT, false, 0, 0);
}

function localizarUniforms(gl, programa) {
  return Object.fromEntries(
    NOMES_DOS_UNIFORMS.map((nome) => [nome, gl.getUniformLocation(programa, nome)])
  );
}

const fundoSemEfeito = { trocarTema() {} };

/**
 * Liga o fundo animado no canvas.
 * Sem WebGL, remove o canvas e o fundo fica liso, na cor do tema definida no CSS.
 */
export function iniciarFundo({ canvas, coluna, temaInicial, animado = true }) {
  const gl = canvas?.getContext("webgl", { antialias: false, alpha: false });
  if (!gl) {
    canvas?.remove();
    return fundoSemEfeito;
  }

  const programa = criarPrograma(gl);
  criarTrianguloDeTelaCheia(gl, programa);
  const uniforms = localizarUniforms(gl, programa);

  const troca = {
    origem: valorDoTema(temaInicial),
    destino: valorDoTema(temaInicial),
    inicio: 0,
    duracao: 1,
    emAndamento: false,
  };

  // Desenha em pixels de CSS (1:1) para o grão ficar visível e nítido
  function ajustarAoTamanhoDaTela() {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uniforms.uResolucao, canvas.width, canvas.height);

    const metadeDaColuna = coluna ? coluna.getBoundingClientRect().width / 2 : METADE_DA_COLUNA_PADRAO;
    gl.uniform1f(uniforms.uMetadeDaColuna, metadeDaColuna);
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

  function desenhar(agora) {
    gl.uniform1f(uniforms.uTempo, animado ? agora / MS_POR_SEGUNDO : TEMPO_DO_QUADRO_PARADO);
    gl.uniform1f(uniforms.uProgresso, progressoDaTroca(agora));
    gl.uniform1f(uniforms.uTemaDeOrigem, troca.origem);
    gl.uniform1f(uniforms.uTemaDeDestino, troca.destino);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // Parado (menos movimento), só desenha enquanto houver troca de tema
  function proximoQuadro(agora) {
    desenhar(agora);
    if (animado || troca.emAndamento) requestAnimationFrame(proximoQuadro);
  }

  addEventListener("resize", () => {
    ajustarAoTamanhoDaTela();
    desenhar(performance.now());
  });

  ajustarAoTamanhoDaTela();
  requestAnimationFrame(proximoQuadro);

  return {
    trocarTema(novoTema, duracaoMs) {
      const estavaParado = !troca.emAndamento;
      troca.origem = estavaParado ? troca.origem : troca.destino;
      troca.destino = valorDoTema(novoTema);
      troca.inicio = performance.now();
      troca.duracao = duracaoMs;
      troca.emAndamento = true;
      if (!animado && estavaParado) requestAnimationFrame(proximoQuadro);
    },
  };
}

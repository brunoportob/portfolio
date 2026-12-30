// Chuva de código: a página se desfaz nos caracteres do próprio código-fonte, que
// caem em espiral no disco do buraco negro e voltam para o lugar no outro tema.
// Cada caractere é um ponto do WebGL; todo o movimento é calculado no shader.

import { criarPrograma } from "./webgl.js";

const ASCII = Array.from({ length: 94 }, (_, indice) => String.fromCharCode(33 + indice));
const KATAKANA = Array.from({ length: 56 }, (_, indice) => String.fromCharCode(0xff66 + indice));
const CARACTERES = [...ASCII, ...KATAKANA];
const COLUNAS_DO_ATLAS = 16;
const CELULA_DO_ATLAS = 48; // px
const NITIDEZ_MAXIMA = 1.5; // pixels da tela por pixel de CSS

const LARGURA_DA_LETRA = 0.6; // em relação ao tamanho, na fonte de código
const LETRA_DAS_PECAS = 13; // px: botões, imagens e campos viram um bloco de código
const LINHA_DAS_PECAS = 16;
const FUNDO = { letra: 12, linha: 22, brilho: 0.4 }; // código que aparece nos espaços vazios
const RASTROS_MS = [0, 28, 60, 98, 142, 192]; // cópias atrasadas de cada caractere, cada vez mais apagadas
const NUMEROS_POR_PONTO = 7;

const SHADER_DE_VERTICE = `
  precision highp float;

  attribute vec2 aOrigem;   // px de CSS, a partir do alto da tela
  attribute vec4 aDados;    // caractere, tamanho, proximidade do buraco negro (0 a 1), sorteio (0 a 1)
  attribute float aBrilho;  // 1 = pedaço da página; menos = código do fundo

  uniform vec2  uTela;
  uniform float uNitidez;
  uniform float uTempo;     // ms desde o clique
  uniform float uRastro;    // ms de atraso desta cópia
  uniform float uOpacidade;
  uniform vec3  uDecifrar;  // início, atraso máximo, duração
  uniform vec4  uQueda;     // início, atraso máximo, sorteio, duração
  uniform vec4  uDevolucao;
  uniform float uTroca;
  uniform float uRecompor;  // ms para o código virar página de novo
  uniform float uTema;      // 0 escuro, 1 claro
  uniform vec3  uBuraco;    // x, y e raio da sombra
  uniform float uEscuridao; // px: até onde o buraco negro escurece o espaço em volta
  uniform vec2  uDisco;     // giro na tela e achatamento

  varying mat2  vInversa;
  varying float vCaractere;
  varying vec4  vCor;

  const float QUANTIDADE = ${CARACTERES.length.toFixed(1)};

  float acaso(float semente) { return fract(sin(semente * 91.345) * 47453.5453); }
  mat2 rotacao(float angulo) {
    float c = cos(angulo);
    float s = sin(angulo);
    return mat2(c, s, -s, c);
  }

  float andamento(float tempo, vec4 fase) {
    float inicio = fase.x + aDados.z * fase.y + aDados.w * fase.z;
    return clamp((tempo - inicio) / fase.w, 0.0, 1.0);
  }

  void main() {
    float tempo = uTempo - uRastro;
    bool voltando = uTempo > uTroca;
    // 0 = no lugar, 1 = engolido
    float queda = voltando
      ? pow(1.0 - andamento(tempo, uDevolucao), 2.6)
      : pow(andamento(tempo, uQueda), 2.3);

    vec2 afastamento = aOrigem - uBuraco.xy;
    float raioInicial = max(length(afastamento), 1.0);
    float anguloInicial = atan(afastamento.y, afastamento.x);
    float raio = raioInicial * (1.0 - queda);

    // Quanto mais perto, mais rápido orbita, no mesmo sentido do disco
    float orbita = 1.1 * queda * queda + 4.2 * pow(queda, 6.0);
    float angulo = anguloInicial + (voltando ? orbita : -orbita);

    // A matéria sai do plano da página e se deita no plano do disco
    vec2 lugar = vec2(cos(angulo), sin(angulo)) * raio;
    float deitar = smoothstep(0.25, 0.9, queda);
    lugar = rotacao(-uDisco.x) * lugar;
    lugar.y *= mix(1.0, uDisco.y, deitar);
    lugar = rotacao(uDisco.x) * lugar;

    vec2 naTela = (uBuraco.xy + lugar) / uTela * 2.0 - 1.0;
    gl_Position = vec4(naTela.x, -naTela.y, 0.0, 1.0);

    // Espaguetificação: estica na direção do buraco negro e afina na outra
    float alongar = 1.0 + 1.8 * sin(3.14159 * min(queda * 1.1, 1.0));
    float tamanho = aDados.y * mix(1.0, 0.45, queda);
    gl_PointSize = tamanho * alongar * 1.5 * uNitidez;
    vInversa = rotacao(anguloInicial)
      * mat2(1.0 / alongar, 0.0, 0.0, sqrt(alongar))
      * rotacao(-angulo) * alongar * 1.5;

    // De tempos em tempos o caractere troca por outro, cada vez mais durante a queda
    float instante = floor(uTempo / 70.0 + aDados.w * 20.0);
    float sorte = acaso(instante + aDados.w * 517.0);
    float trocar = step(sorte, mix(0.14, 0.6, min(queda * 3.0, 1.0)));
    vCaractere = mix(aDados.x, floor(acaso(sorte * 13.0 + aDados.w) * QUANTIDADE), trocar);

    float inicioDaLeitura = uDecifrar.x + aDados.z * uDecifrar.y;
    float chegada = uDevolucao.x + aDados.z * uDevolucao.y + uDevolucao.z + uDevolucao.w;
    float opacidade = voltando
      ? 1.0 - smoothstep(chegada, chegada + uRecompor, uTempo)
      : smoothstep(inicioDaLeitura, inicioDaLeitura + uDecifrar.z, uTempo);
    if (voltando && aBrilho < 1.0) opacidade *= smoothstep(0.01, 0.3, queda);
    if (uRastro > 0.0) opacidade *= smoothstep(0.0, 0.04, queda);
    float foraDaSombra = smoothstep(0.75, 1.15, length(lugar) / uBuraco.z);
    opacidade *= mix(1.0, foraDaSombra, smoothstep(0.0, 0.3, queda));

    // Verde de terminal; alguns caracteres, e tudo que chega perto do disco, ficam em brasa
    float claro = uTema * smoothstep(0.75, 1.1, length(lugar) / max(uEscuridao, 1.0));
    vec3 verde = mix(vec3(0.0, 1.0, 0.42), vec3(0.0, 0.43, 0.19), claro);
    vec3 destaque = mix(vec3(0.86, 1.0, 0.92), vec3(0.0, 0.16, 0.07), claro);
    float perto = smoothstep(3.2, 1.6, raio / uBuraco.z) * smoothstep(0.1, 0.5, queda);
    vec3 cor = mix(verde, destaque, step(0.88, aDados.w) * step(uRastro, 0.0));
    cor = mix(cor, voltando ? destaque : vec3(0.86, 1.0, 0.92), perto);
    vCor = vec4(cor, opacidade * uOpacidade * aBrilho);
  }
`;

const SHADER_DE_FRAGMENTO = `
  precision highp float;

  uniform sampler2D uAtlas;
  varying mat2  vInversa;
  varying float vCaractere;
  varying vec4  vCor;

  const float COLUNAS = ${COLUNAS_DO_ATLAS.toFixed(1)};

  void main() {
    vec2 ponto = vInversa * (gl_PointCoord - 0.5) + 0.5;
    if (vCor.a < 0.01 || any(lessThan(ponto, vec2(0.02))) || any(greaterThan(ponto, vec2(0.98)))) discard;
    float caractere = floor(vCaractere + 0.5);
    vec2 celula = vec2(mod(caractere, COLUNAS), floor(caractere / COLUNAS));
    float tinta = texture2D(uAtlas, (celula + ponto) / COLUNAS).a * vCor.a;
    gl_FragColor = vec4(vCor.rgb * tinta, tinta);
  }
`;

function desenharAtlas() {
  const atlas = document.createElement("canvas");
  atlas.width = atlas.height = COLUNAS_DO_ATLAS * CELULA_DO_ATLAS;
  const pincel = atlas.getContext("2d");
  pincel.font = `600 ${CELULA_DO_ATLAS * 0.8}px "JetBrains Mono", Consolas, monospace`;
  pincel.textAlign = "center";
  pincel.textBaseline = "middle";
  CARACTERES.forEach((caractere, indice) => {
    const coluna = indice % COLUNAS_DO_ATLAS;
    const linha = Math.floor(indice / COLUNAS_DO_ATLAS);
    pincel.fillText(caractere, (coluna + 0.5) * CELULA_DO_ATLAS, (linha + 0.52) * CELULA_DO_ATLAS);
  });
  return atlas;
}

function lerCodigoFonte() {
  const semAcentos = document.body.innerHTML.normalize("NFD").replace(/[^\x20-\x7e\n]/g, "");
  return semAcentos.split("\n").filter((linha) => linha.trim());
}

/** Transforma as peças medidas ({ elemento, area, letra, proximidade }) em pontos. */
export function montarPontos({ pecas, linhasDeCodigo, medirProximidade }) {
  const pontos = [];
  const codigo = linhasDeCodigo.join("").replace(/\s+/g, "");
  const ocupado = new Set(); // quadrados da tela que já têm um pedaço da página
  let lidos = 0;

  const quadrado = (x, y) => `${Math.floor(x / FUNDO.linha)},${Math.floor(y / FUNDO.linha)}`;
  function adicionar(caractere, x, y, tamanho, proximidade, brilho) {
    const indice = Math.max(ASCII.indexOf(caractere), 0);
    pontos.push(x, y, indice, tamanho, proximidade, Math.random(), brilho);
  }

  for (const { area, letra, proximidade } of pecas) {
    const tamanho = letra ?? LETRA_DAS_PECAS;
    const colunas = Math.max(Math.round(area.width / (tamanho * LARGURA_DA_LETRA)), 1);
    const linhas = letra ? 1 : Math.max(Math.floor(area.height / LINHA_DAS_PECAS), 1);
    for (let linha = 0; linha < linhas; linha++) {
      const y = area.top + ((linha + 0.5) / linhas) * area.height;
      for (let coluna = 0; coluna < colunas; coluna++) {
        const x = area.left + ((coluna + 0.5) / colunas) * area.width;
        adicionar(codigo[lidos++ % codigo.length], x, y, tamanho, proximidade, 1);
        ocupado.add(quadrado(x, y));
      }
    }
  }

  // O trecho do código acompanha a altura em que a página está rolada
  const primeiraLinha = Math.floor((scrollY / document.body.scrollHeight) * linhasDeCodigo.length);
  const passo = FUNDO.letra * LARGURA_DA_LETRA;
  for (let y = FUNDO.linha / 2, linha = primeiraLinha; y < innerHeight; y += FUNDO.linha, linha++) {
    const texto = linhasDeCodigo[linha % linhasDeCodigo.length];
    for (let coluna = 0; coluna < texto.length && coluna * passo < innerWidth; coluna++) {
      const x = (coluna + 0.5) * passo;
      if (texto[coluna] === " " || ocupado.has(quadrado(x, y))) continue;
      adicionar(texto[coluna], x, y, FUNDO.letra, medirProximidade(x, y), FUNDO.brilho);
    }
  }
  return new Float32Array(pontos);
}

function criarChuva(canvas, gl) {
  const { programa, uniforms } = criarPrograma(gl, {
    vertice: SHADER_DE_VERTICE,
    fragmento: SHADER_DE_FRAGMENTO,
    atributos: ["aOrigem", "aDados", "aBrilho"],
  });
  gl.useProgram(programa);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  let inicioDoPonto = 0;
  [2, 4, 1].forEach((tamanho, posicao) => {
    gl.enableVertexAttribArray(posicao);
    gl.vertexAttribPointer(posicao, tamanho, gl.FLOAT, false, NUMEROS_POR_PONTO * 4, inicioDoPonto * 4);
    inicioDoPonto += tamanho;
  });
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  let atlasEnviado = false;
  function enviarAtlas() {
    if (atlasEnviado) return;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, desenharAtlas());
    atlasEnviado = true;
  }
  document.fonts.ready.then(enviarAtlas); // já com a fonte de código, e antes do primeiro clique

  return function chover({ pontos, tempos, temaDeOrigem, temaDeDestino, inicio, verBuraco }) {
    const nitidez = Math.min(devicePixelRatio, NITIDEZ_MAXIMA);
    canvas.width = innerWidth * nitidez;
    canvas.height = innerHeight * nitidez;
    gl.viewport(0, 0, canvas.width, canvas.height);
    enviarAtlas();
    gl.bufferData(gl.ARRAY_BUFFER, pontos, gl.STATIC_DRAW);

    const { decifrar, queda, devolucao } = tempos;
    gl.uniform2f(uniforms.uTela, innerWidth, innerHeight);
    gl.uniform1f(uniforms.uNitidez, nitidez);
    gl.uniform3f(uniforms.uDecifrar, decifrar.inicio, decifrar.atrasoMaximo, decifrar.duracao);
    gl.uniform4f(uniforms.uQueda, queda.inicio, queda.atrasoMaximo, queda.sorteio, queda.duracao);
    gl.uniform4f(uniforms.uDevolucao, devolucao.inicio, devolucao.atrasoMaximo, devolucao.sorteio, devolucao.duracao);
    gl.uniform1f(uniforms.uTroca, tempos.trocaDoTema);
    gl.uniform1f(uniforms.uRecompor, tempos.recompor);
    document.body.append(canvas);

    function desenhar() {
      const ms = performance.now() - inicio;
      if (ms >= tempos.total) {
        canvas.remove();
        return;
      }
      const { x, y, raio, escuridao, giro, inclinacao } = verBuraco();
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uniforms.uTempo, ms);
      gl.uniform1f(uniforms.uTema, (ms > tempos.trocaDoTema ? temaDeDestino : temaDeOrigem) === "light" ? 1 : 0);
      gl.uniform3f(uniforms.uBuraco, x, y, Math.max(raio, 1));
      gl.uniform1f(uniforms.uEscuridao, escuridao);
      gl.uniform2f(uniforms.uDisco, -giro, Math.max(Math.sin(inclinacao), 0.2));
      RASTROS_MS.forEach((atraso, indice) => {
        gl.uniform1f(uniforms.uRastro, atraso);
        gl.uniform1f(uniforms.uOpacidade, indice === 0 ? 1 : 0.42 * (1 - indice / RASTROS_MS.length));
        gl.drawArrays(gl.POINTS, 0, pontos.length / NUMEROS_POR_PONTO);
      });
      requestAnimationFrame(desenhar);
    }
    desenhar();
  };
}

/** Prepara o canvas do efeito. Sem WebGL, a página só some e volta. */
export function prepararChuvaDeCodigo() {
  const canvas = document.createElement("canvas");
  canvas.id = "codigo";
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: true });
  if (!gl) return { lerCodigoFonte, chover() {} };
  try {
    return { lerCodigoFonte, chover: criarChuva(canvas, gl) };
  } catch (erro) {
    console.error("Chuva de código desligada:", erro);
    return { lerCodigoFonte, chover() {} };
  }
}

// Voo das pétalas: cada letrinha da página se solta, entra em órbita, cai no disco do
// buraco negro e volta para o lugar no outro tema.
// Cada uma é um ponto do WebGL; todo o movimento é calculado no shader.

import { CARACTERES_DE_CODIGO, COLUNAS_DO_ATLAS, desenharAtlas } from "./atlas.js";
import { NUMEROS_POR_PETALA } from "./petalas.js";
import { criarPrograma } from "./webgl.js";

const CELULA_DO_ATLAS = 48; // px
const NITIDEZ_MAXIMA = 2; // pixels da tela por pixel de CSS
const RASTROS_MS = [0, 30, 66, 110]; // cópias atrasadas de cada letrinha, cada vez mais apagadas
const ATRIBUTOS = { aOrigem: 2, aDados: 4, aPeca: 1, aCorAntes: 3, aCorDepois: 3 }; // números em cada um

const SHADER_DE_VERTICE = `
  precision highp float;

  attribute vec2 aOrigem;   // px de CSS, a partir do alto da tela
  attribute vec4 aDados;    // caractere, tamanho (negativo = só aparece no voo), proximidade do buraco negro e sorteio (0 a 1)
  attribute float aPeca;    // proximidade da peça inteira: ela aparece e some de uma vez
  attribute vec3 aCorAntes;
  attribute vec3 aCorDepois;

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

  const float QUANTIDADE = ${CARACTERES_DE_CODIGO.toFixed(1)};

  float acaso(float semente) { return fract(sin(semente * 91.345) * 47453.5453); }
  mat2 rotacao(float angulo) {
    float c = cos(angulo);
    float s = sin(angulo);
    return mat2(c, s, -s, c);
  }

  void main() {
    float tempo = uTempo - uRastro;
    bool voltando = uTempo > uTroca;
    // 0 = no lugar, 1 = engolido
    float ida = clamp((tempo - uQueda.x - aDados.z * uQueda.y - aDados.w * uQueda.z) / uQueda.w, 0.0, 1.0);
    // Na volta, as pétalas de uma peça saem espalhadas, e a última chega na hora de ela reaparecer
    float saida = uDevolucao.x + aDados.w * (aPeca * uDevolucao.y + uDevolucao.z);
    float volta = clamp((tempo - saida) / uDevolucao.w, 0.0, 1.0);
    float queda = voltando ? pow(1.0 - volta, 2.6) : pow(ida, 2.6);

    // Ao se soltar, flutua como uma pétala antes de a gravidade vencer
    float solta = voltando ? 4.0 * queda * (1.0 - queda) * 0.4 : sin(3.14159 * min(ida * 1.35, 1.0));
    float fase = aDados.w * 6.283;
    vec2 flutuar = vec2(
      sin(tempo * 0.0045 + fase + aOrigem.y * 0.013),
      cos(tempo * 0.0037 + fase * 1.7 + aOrigem.x * 0.011)
    ) * 26.0 * solta;

    vec2 afastamento = aOrigem + flutuar - uBuraco.xy;
    float raioInicial = max(length(afastamento), 1.0);
    float anguloInicial = atan(afastamento.y, afastamento.x);
    float raio = raioInicial * (1.0 - queda);

    // Não é um aspirador: a matéria orbita, e quanto mais perto, mais rápido
    float orbita = 2.0 * queda * queda + 6.0 * pow(queda, 7.0);
    float angulo = anguloInicial + (voltando ? orbita : -orbita);

    // Sai do plano da página e se deita no plano do disco
    vec2 lugar = vec2(cos(angulo), sin(angulo)) * raio;
    float deitar = smoothstep(0.2, 0.85, queda);
    lugar = rotacao(-uDisco.x) * lugar;
    lugar.y *= mix(1.0, uDisco.y, deitar);
    lugar = rotacao(uDisco.x) * lugar;

    vec2 naTela = (uBuraco.xy + lugar) / uTela * 2.0 - 1.0;
    gl_Position = vec4(naTela.x, -naTela.y, 0.0, 1.0);

    // Espaguetificação: estica na direção do buraco negro e afina na outra
    float alongar = 1.0 + 2.2 * smoothstep(0.35, 0.95, queda);
    float tamanho = abs(aDados.y) * mix(1.0 + 0.5 * solta, 0.75, queda);
    // Rodopia enquanto flutua
    float giro = solta * (sin(tempo * 0.006 + fase) + 0.6 * sin(fase * 5.0));
    float virar = mix(1.0, 0.35 + 0.65 * abs(cos(tempo * 0.008 + fase)), solta);
    gl_PointSize = tamanho * alongar * 1.5 * uNitidez;
    vInversa = mat2(1.0 / virar, 0.0, 0.0, 1.0) * rotacao(giro + anguloInicial)
      * mat2(1.0 / alongar, 0.0, 0.0, sqrt(alongar))
      * rotacao(-angulo) * alongar * 1.5;

    // Caindo, a letra troca por caracteres de código
    float instante = floor(uTempo / 70.0 + aDados.w * 20.0);
    float sorte = acaso(instante + aDados.w * 517.0);
    float trocar = step(sorte, mix(0.0, 0.5, min(queda * 4.0, 1.0)));
    vCaractere = mix(aDados.x, floor(acaso(sorte * 13.0 + aDados.w) * QUANTIDADE), trocar);

    float inicioDaLeitura = uDecifrar.x + aPeca * uDecifrar.y;
    float chegada = uDevolucao.x + aPeca * uDevolucao.y + uDevolucao.z + uDevolucao.w;
    float opacidade = voltando
      ? 1.0 - smoothstep(chegada, chegada + uRecompor, uTempo)
      : smoothstep(inicioDaLeitura, inicioDaLeitura + uDecifrar.z, uTempo);
    if (aDados.y < 0.0) opacidade *= voltando ? smoothstep(0.0, 0.05, queda) : smoothstep(0.02, 0.2, ida);
    if (uRastro > 0.0) opacidade *= smoothstep(0.0, 0.04, queda);
    float foraDaSombra = smoothstep(0.75, 1.15, length(lugar) / uBuraco.z);
    opacidade *= mix(1.0, foraDaSombra, smoothstep(0.0, 0.3, queda));

    // Leva a cor que tinha na página até o disco. Lá esquenta e, na borda da sombra, avermelha e
    // apaga: a luz perde energia para sair de perto do horizonte.
    vec3 cor = voltando ? aCorDepois : aCorAntes;
    float distancia = raio / uBuraco.z;
    float noDisco = smoothstep(4.0, 2.0, distancia) * smoothstep(0.08, 0.4, queda);
    float naEscuridao = uTema * smoothstep(1.1, 0.75, length(lugar) / max(uEscuridao, 1.0));
    cor = mix(cor, max(cor, vec3(0.95, 0.9, 0.84)), naEscuridao);
    vec3 brasa = mix(vec3(0.85, 0.16, 0.03), vec3(1.0, 0.74, 0.38), smoothstep(1.1, 1.9, distancia));
    cor = mix(cor, brasa, noDisco);
    vCor = vec4(cor, opacidade * uOpacidade);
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

function criarVoo(canvas, gl) {
  const { programa, uniforms } = criarPrograma(gl, {
    vertice: SHADER_DE_VERTICE,
    fragmento: SHADER_DE_FRAGMENTO,
    atributos: Object.keys(ATRIBUTOS),
  });
  gl.useProgram(programa);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  let lidos = 0;
  Object.values(ATRIBUTOS).forEach((tamanho, posicao) => {
    gl.enableVertexAttribArray(posicao);
    gl.vertexAttribPointer(posicao, tamanho, gl.FLOAT, false, NUMEROS_POR_PETALA * 4, lidos * 4);
    lidos += tamanho;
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
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, desenharAtlas(CELULA_DO_ATLAS));
    atlasEnviado = true;
  }
  document.fonts.ready.then(enviarAtlas); // já com a fonte de código, e antes do primeiro clique

  return function voar({ petalas, tempos, temaDeOrigem, temaDeDestino, inicio, verBuraco }) {
    const nitidez = Math.min(devicePixelRatio, NITIDEZ_MAXIMA);
    canvas.width = innerWidth * nitidez;
    canvas.height = innerHeight * nitidez;
    gl.viewport(0, 0, canvas.width, canvas.height);
    enviarAtlas();
    gl.bufferData(gl.ARRAY_BUFFER, petalas, gl.STATIC_DRAW);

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
        gl.uniform1f(uniforms.uOpacidade, indice === 0 ? 1 : 0.35 * (1 - indice / RASTROS_MS.length));
        gl.drawArrays(gl.POINTS, 0, petalas.length / NUMEROS_POR_PETALA);
      });
      requestAnimationFrame(desenhar);
    }
    desenhar();
  };
}

/** Prepara o canvas do efeito. Sem WebGL, a página só some e volta. */
export function prepararVoo() {
  const canvas = document.createElement("canvas");
  canvas.id = "codigo";
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: true });
  if (!gl) return () => {};
  try {
    return criarVoo(canvas, gl);
  } catch (erro) {
    console.error("Voo das pétalas desligado:", erro);
    return () => {};
  }
}

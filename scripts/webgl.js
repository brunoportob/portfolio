// Funções de WebGL usadas pelo fundo e pela chuva de código.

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

/** `atributos`: nomes na ordem das posições (0, 1, 2...). */
export function criarPrograma(gl, { vertice, fragmento, atributos }) {
  const programa = gl.createProgram();
  gl.attachShader(programa, compilarShader(gl, gl.VERTEX_SHADER, vertice));
  gl.attachShader(programa, compilarShader(gl, gl.FRAGMENT_SHADER, fragmento));
  atributos.forEach((nome, posicao) => gl.bindAttribLocation(programa, posicao, nome));
  gl.linkProgram(programa);
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) {
    throw new Error(`Programa WebGL não ligou: ${gl.getProgramInfoLog(programa)}`);
  }
  return { programa, uniforms: localizarUniforms(gl, programa) };
}

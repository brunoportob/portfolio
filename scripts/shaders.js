// O fundo é desenhado em duas passadas:
// 1. CENA: o buraco negro em tons de cinza, em baixa resolução (é a parte cara).
// 2. GRAO: a cena vira pontos na resolução da tela, com as ondas e a troca de tema.

export const MAXIMO_DE_ONDAS = 4;

// Unidade de distância: 1 = raio do horizonte de eventos
export const DISTANCIA_DA_CAMERA = 30;
export const DISTANCIA_FOCAL = 2.3;
export const GIRO_DO_GAS = 2.6; // radianos por segundo do disco, no raio 1; cai com o raio^1,5 (Kepler)

export const SHADER_DE_VERTICE = `
  attribute vec2 aPosicao;
  void main() { gl_Position = vec4(aPosicao, 0.0, 1.0); }
`;

const FUNCOES_DE_RUIDO = `
  float hash(vec2 ponto) {
    vec3 semente = fract(vec3(ponto.xyx) * 0.1031);
    semente += dot(semente, semente.yzx + 33.33);
    return fract((semente.x + semente.y) * semente.z);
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
`;

export const SHADER_DA_CENA = `
  precision highp float;

  uniform vec2  uCentro;      // px da cena: onde fica o buraco negro
  uniform float uEscala;      // px da cena por unidade de imagem
  uniform float uTempo;       // segundos
  uniform float uInclinacao;  // radianos: altura da câmera sobre o disco
  uniform float uGiro;        // radianos: o quanto o disco aparece tombado na tela

  uniform float uForca;       // 0 a 1: engolindo a página

  const int   MAXIMO_DE_PASSOS = 110;
  const float DISTANCIA_DA_CAMERA = ${DISTANCIA_DA_CAMERA.toFixed(1)};
  const float DISTANCIA_FOCAL = ${DISTANCIA_FOCAL.toFixed(1)};
  const float INICIO_DA_CURVATURA = 15.0;
  const float DISCO_INTERNO = 2.7;
  const float DISCO_EXTERNO = 12.5;
  const float PERIODO_DO_FLUXO = 24.0;

  ${FUNCOES_DE_RUIDO}

  // Faixas finas de gás, esticadas no sentido da rotação
  float gas(float raio, float angulo) {
    vec2 volta = vec2(cos(angulo), sin(angulo));
    float faixas = ruido(vec2(raio * 7.0, 3.0) + volta * 1.3);
    float nuvens = ruido(volta * raio * 1.6 + 20.0);
    float detalhe = ruido(vec2(raio * 16.0, 40.0) + volta * 4.0);
    // Nós mais quentes, que a diferença de velocidade estica em arcos: mostram o giro
    float nos = smoothstep(0.5, 0.8, ruido(volta * raio * 0.9 + 70.0));
    return faixas * 0.42 + nuvens * 0.3 + detalhe * 0.18 + nos * 0.3;
  }

  // O gás de dentro gira mais rápido. Duas camadas defasadas se revezam para as
  // faixas não se enrolarem sem fim.
  float gasEmMovimento(float raio, float angulo) {
    float velocidade = ${GIRO_DO_GAS.toFixed(1)} / pow(raio, 1.5);
    float faseA = fract(uTempo / PERIODO_DO_FLUXO);
    float faseB = fract(faseA + 0.5);
    float gasA = gas(raio, angulo + velocidade * faseA * PERIODO_DO_FLUXO);
    float gasB = gas(raio, angulo + velocidade * faseB * PERIODO_DO_FLUXO + 2.0);
    return mix(gasA, gasB, abs(faseA * 2.0 - 1.0));
  }

  float brilhoDoDisco(vec3 ponto, vec3 direcao) {
    float raio = length(ponto.xz);
    float bordas = smoothstep(DISCO_INTERNO, DISCO_INTERNO + 0.5, raio)
                 * smoothstep(DISCO_EXTERNO, DISCO_EXTERNO * 0.45, raio);
    if (bordas <= 0.0) return 0.0;

    // Efeito Doppler: o lado que vem na direção da câmera brilha mais
    vec3 sentido = vec3(-ponto.z, 0.0, ponto.x) / raio;
    float doppler = pow(1.0 + 0.5 * dot(sentido, direcao) , 2.5);

    float textura = smoothstep(0.36, 0.86, gasEmMovimento(raio, atan(ponto.z, ponto.x)));
    return bordas * doppler * textura * 3.2 * pow(DISCO_INTERNO / raio, 0.9);
  }

  float luzDoRaio(vec3 posicao, vec3 direcao) {
    float luz = 0.0;
    float passagem = 1.0;
    float menorRaio = 100.0;
    vec3 momento = cross(posicao, direcao);
    float momentoAoQuadrado = dot(momento, momento);

    for (int passo = 0; passo < MAXIMO_DE_PASSOS; passo++) {
      float raio = length(posicao);
      menorRaio = min(menorRaio, raio);
      if (raio < 1.0) return luz;
      if (raio > INICIO_DA_CURVATURA + 1.0 && dot(posicao, direcao) > 0.0) break;

      float avanco = max(0.05, (raio - 1.0) * 0.12);
      direcao += -1.5 * momentoAoQuadrado * posicao / pow(raio, 5.0) * avanco;
      vec3 proxima = posicao + direcao * avanco;

      bool cruzouODisco = posicao.y * proxima.y < 0.0;
      if (cruzouODisco) {
        vec3 cruzamento = mix(posicao, proxima, posicao.y / (posicao.y - proxima.y));
        float brilho = brilhoDoDisco(cruzamento, normalize(direcao));
        luz += brilho * passagem;
        passagem *= 1.0 - clamp(brilho, 0.0, 0.75);
      }
      posicao = proxima;
    }

    float halo = 0.35 * exp(-(menorRaio - 1.5) * 0.75);
    return luz + halo * passagem;
  }

  void main() {
    vec2 imagem = (gl_FragCoord.xy - uCentro) / uEscala;
    float cosseno = cos(uGiro);
    float seno = sin(uGiro);
    imagem = vec2(cosseno * imagem.x + seno * imagem.y, cosseno * imagem.y - seno * imagem.x);

    vec3 olhar = -vec3(0.0, sin(uInclinacao), cos(uInclinacao));
    vec3 cima = vec3(0.0, cos(uInclinacao), -sin(uInclinacao));
    vec3 direcao = normalize(olhar * DISTANCIA_FOCAL + vec3(imagem.x, 0.0, 0.0) + cima * imagem.y);

    // Longe do buraco negro a luz anda reto: pula direto para perto dele
    vec3 camera = -olhar * DISTANCIA_DA_CAMERA;
    vec3 entrada = camera + direcao * (DISTANCIA_DA_CAMERA - INICIO_DA_CURVATURA);

    float luz = luzDoRaio(entrada, direcao);
    gl_FragColor = vec4(vec3(1.0 - exp(-luz * (1.1 + 0.7 * uForca))), 1.0);
  }
`;

export const SHADER_DO_GRAO = `
  precision highp float;

  uniform sampler2D uCena;
  uniform vec2  uResolucao;
  uniform vec2  uColuna;         // px: centro e metade da largura da coluna de texto
  uniform vec3  uOndas[${MAXIMO_DE_ONDAS}]; // x, y em px e idade em segundos (negativa = sem onda)
  uniform float uTemaDeOrigem;   // 0 escuro, 1 claro
  uniform float uTemaDeDestino;
  uniform float uProgresso;      // 0 a 1 enquanto a nova cor se espalha
  uniform vec2  uBuraco;         // px: centro do buraco negro
  uniform float uSombra;         // px: raio da sombra
  uniform float uEscuridao;      // px: até onde ele escurece o espaço em volta
  uniform float uVoragem;        // 0 a 1: força com que ele engole a página
  uniform float uTempo;          // segundos do disco

  const float VELOCIDADE_DA_ONDA = 620.0;
  const float LARGURA_DA_ONDA = 46.0;

  ${FUNCOES_DE_RUIDO}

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

  // Poeira em órbita, que cai no mesmo sentido do disco. Dentro da sombra não há nada.
  float poeiraCaindo(vec2 afastamento, float distancia) {
    float torcao = -2.6 * log(distancia) - uTempo * 0.35;
    float cosseno = cos(torcao);
    float seno = sin(torcao);
    vec2 volta = afastamento / distancia;
    volta = vec2(cosseno * volta.x - seno * volta.y, seno * volta.x + cosseno * volta.y);
    float riscos = smoothstep(0.5, 0.95, ruido(volta * 26.0 + 50.0));
    float foraDaSombra = smoothstep(1.05, 1.7, distancia / uSombra);
    return riscos * foraDaSombra * exp(-distancia / (3.2 * uSombra)) * uVoragem * 0.5;
  }

  // xy: deslocamento da imagem; z: luz da crista
  vec3 efeitoDaOnda(vec3 onda, vec2 pixel) {
    if (onda.z < 0.0) return vec3(0.0);
    vec2 afastamento = pixel - onda.xy;
    float distancia = max(length(afastamento), 1.0);
    float posicaoNaCrista = (distancia - onda.z * VELOCIDADE_DA_ONDA) / LARGURA_DA_ONDA;
    float crista = exp(-posicaoNaCrista * posicaoNaCrista) * exp(-onda.z * 1.6);
    return vec3(afastamento / distancia * crista * -70.0, crista * 0.4);
  }

  void main() {
    vec2 pixel = floor(gl_FragCoord.xy);

    vec2 desvio = vec2(0.0);
    float luzExtra = 0.0;
    for (int indice = 0; indice < ${MAXIMO_DE_ONDAS}; indice++) {
      vec3 efeito = efeitoDaOnda(uOndas[indice], pixel);
      desvio += efeito.xy;
      luzExtra += efeito.z;
    }

    float luz = texture2D(uCena, (pixel + 0.5 + desvio) / uResolucao).r;

    vec2 afastamento = gl_FragCoord.xy - uBuraco;
    float distanciaDoBuraco = max(length(afastamento), 1.0);
    if (uVoragem > 0.0) luzExtra += poeiraCaindo(afastamento, distanciaDoBuraco) * (1.0 - luz);

    // Atrás do texto o desenho fica mais ralo e apagado, para a leitura não sofrer
    float distanciaDaColuna = abs(gl_FragCoord.x - uColuna.x) - uColuna.y;
    float foraDaColuna = max(smoothstep(-20.0, 130.0, distanciaDaColuna), uVoragem); // engolido o texto, aparece inteiro
    float densidade = (pow(luz, 1.35) * 0.95 + luzExtra + 0.0025 * step(uSombra, distanciaDoBuraco)) * mix(0.2, 1.0, foraDaColuna);
    float pontoAceso = step(hash(pixel), densidade);

    // Troca de tema: a nova cor sai do buraco negro, com uma borda irregular de grão
    float tema = uTemaDeDestino;
    bool trocandoDeTema = uProgresso < 1.0;
    if (trocandoDeTema) {
      float alcance = length(max(uBuraco, uResolucao - uBuraco)); // até o canto mais distante
      vec2 posicao = afastamento / min(uResolucao.x, uResolucao.y);
      float limiar = distanciaDoBuraco / alcance + (fbm(posicao * 3.0 + 11.0) - 0.5) * 0.22 + hash(pixel + 7.0) * 0.06;
      float avanco = mix(-0.2, 1.25, uProgresso);
      float borda = smoothstep(0.07, 0.0, abs(limiar - avanco));
      pontoAceso = max(pontoAceso, step(hash(pixel + 3.0), borda * 0.7));
      tema = mix(uTemaDeOrigem, uTemaDeDestino, step(limiar, avanco));
    }

    // No tema claro, o buraco negro escurece o espaço em volta enquanto puxa
    if (uVoragem > 0.0) {
      float alcanceDoPixel = distanciaDoBuraco * (0.8 + 0.5 * hash(pixel + 19.0));
      tema *= step(uEscuridao, alcanceDoPixel);
    }

    vec3 corDeFundo = mix(vec3(0.039), vec3(0.965), tema);
    vec3 corAtrasDoTexto = mix(vec3(0.24), vec3(0.80), tema);
    vec3 corDoDesenho = mix(vec3(0.80), vec3(0.16), tema);
    vec3 corDoPonto = mix(corAtrasDoTexto, corDoDesenho, foraDaColuna);

    gl_FragColor = vec4(mix(corDeFundo, corDoPonto, pontoAceso), 1.0);
  }
`;

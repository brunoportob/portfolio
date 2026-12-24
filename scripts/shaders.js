// O fundo é desenhado em duas passadas:
// 1. CENA: o buraco negro em tons de cinza, em baixa resolução (é a parte cara).
// 2. GRAO: a cena vira pontos na resolução da tela, com o planeta, o cursor, as ondas e a
//    troca de tema.

export const MAXIMO_DE_ONDAS = 4;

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

// Unidade de distância: 1 = raio do horizonte de eventos
export const SHADER_DA_CENA = `
  precision highp float;

  uniform vec2  uCentro;      // px da cena: onde fica o buraco negro
  uniform float uEscala;      // px da cena por unidade de imagem
  uniform float uTempo;       // segundos
  uniform float uInclinacao;  // radianos: altura da câmera sobre o disco
  uniform float uGiro;        // radianos: o quanto o disco aparece tombado na tela

  const int   MAXIMO_DE_PASSOS = 110;
  const float DISTANCIA_DA_CAMERA = 30.0;
  const float DISTANCIA_FOCAL = 2.3;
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
    return faixas * 0.5 + nuvens * 0.3 + detalhe * 0.2;
  }

  // O gás de dentro gira mais rápido. Duas camadas defasadas se revezam para as
  // faixas não se enrolarem sem fim.
  float gasEmMovimento(float raio, float angulo) {
    float velocidade = 2.6 / pow(raio, 1.5);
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

    float textura = smoothstep(0.22, 0.75, gasEmMovimento(raio, atan(ponto.z, ponto.x)));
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
    gl_FragColor = vec4(vec3(1.0 - exp(-luz * 1.1)), 1.0);
  }
`;

export const SHADER_DO_GRAO = `
  precision highp float;

  uniform sampler2D uCena;
  uniform vec2  uResolucao;
  uniform vec2  uColuna;         // px: centro e metade da largura da coluna de texto
  uniform vec3  uPlaneta;        // px: centro e raio (raio 0 = sem planeta)
  uniform float uTempo;          // segundos
  uniform vec2  uCursor;         // px
  uniform float uForcaDoCursor;  // 0 sem cursor, 1 com cursor
  uniform vec3  uOndas[${MAXIMO_DE_ONDAS}]; // x, y em px e idade em segundos (negativa = sem onda)
  uniform float uTemaDeOrigem;   // 0 escuro, 1 claro
  uniform float uTemaDeDestino;
  uniform float uProgresso;      // 0 a 1 durante a troca de tema

  const float RAIO_DA_LENTE = 46.0;
  const float VELOCIDADE_DA_ONDA = 620.0;
  const float LARGURA_DA_ONDA = 46.0;

  const float PI = 3.14159265;
  const float RAIO_DA_ORBITA = 1.7;    // em raios do planeta, como as medidas abaixo
  const float ACHATAMENTO_DA_ORBITA = 0.26;
  const float RAIO_DO_MOSTRADOR = 2.2;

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

  vec2 girar(vec2 ponto, float angulo) {
    float cosseno = cos(angulo);
    float seno = sin(angulo);
    return vec2(cosseno * ponto.x - seno * ponto.y, seno * ponto.x + cosseno * ponto.y);
  }

  // 1 em cima da linha, 0 longe dela
  float linha(float distancia, float espessura) {
    return smoothstep(espessura, espessura * 0.35, abs(distancia));
  }

  float distanciaDaGrade(float valor, float espaco) {
    return (fract(valor / espaco + 0.5) - 0.5) * espaco;
  }

  // Globo em linhas de latitude e longitude, iluminado pelo lado do buraco negro
  float globo(vec2 ponto, float pixelDoPlaneta) {
    float distancia = length(ponto);
    if (distancia > 1.0) return 0.0;

    vec3 normal = vec3(ponto, sqrt(1.0 - distancia * distancia));
    float luz = 0.22 + 0.78 * max(dot(normal, normalize(vec3(0.8, 0.35, 0.45))), 0.0);

    vec3 superficie = normal;
    superficie.xy = girar(superficie.xy, -0.35);
    superficie.yz = girar(superficie.yz, 0.4);
    float latitude = asin(clamp(superficie.y, -1.0, 1.0));
    float longitude = atan(superficie.x, superficie.z) + uTempo * 0.12;

    float espessura = pixelDoPlaneta * 1.3;
    float paralelos = linha(distanciaDaGrade(latitude, PI / 9.0), espessura);
    float meridianos = linha(distanciaDaGrade(longitude, PI / 9.0) * cos(latitude), espessura);
    float contorno = pow(1.0 - normal.z, 4.0) * 0.5;
    return max(max(paralelos, meridianos) * 0.5, contorno) * luz;
  }

  // Órbita inclinada, com um satélite que deixa um rastro
  float orbita(vec2 ponto, float pixelDoPlaneta) {
    vec2 noPlano = girar(ponto, -0.3);
    bool atrasDoGlobo = noPlano.y > 0.0 && length(ponto) < 1.0;
    if (atrasDoGlobo) return 0.0;

    float inclinado = noPlano.y / ACHATAMENTO_DA_ORBITA;
    float raio = length(vec2(noPlano.x, inclinado));
    float variacao = length(vec2(noPlano.x, inclinado / ACHATAMENTO_DA_ORBITA)) / max(raio, 0.001);
    float trilho = linha((raio - RAIO_DA_ORBITA) / variacao, pixelDoPlaneta * 1.3);

    float anguloDoSatelite = uTempo * 0.35;
    float atraso = fract((anguloDoSatelite - atan(inclinado, noPlano.x)) / (2.0 * PI));
    float rastro = exp(-atraso * 7.0);

    vec2 satelite = RAIO_DA_ORBITA * vec2(cos(anguloDoSatelite), sin(anguloDoSatelite) * ACHATAMENTO_DA_ORBITA);
    float corpo = smoothstep(pixelDoPlaneta * 4.0, pixelDoPlaneta * 2.0, length(noPlano - satelite));
    return max(trilho * (0.14 + 0.6 * rastro), corpo);
  }

  // Dois arcos de risquinhos em volta, como o mostrador de um instrumento
  float mostrador(vec2 ponto, float pixelDoPlaneta) {
    float distancia = length(ponto);
    float angulo = atan(ponto.y, ponto.x) - uTempo * 0.05;
    float trechoVisivel = smoothstep(0.55, 0.75, cos(angulo * 2.0));
    float risco = linha(distanciaDaGrade(angulo, PI / 60.0) * distancia, pixelDoPlaneta * 1.2);
    float faixa = linha(distancia - RAIO_DO_MOSTRADOR, pixelDoPlaneta * 6.0);
    return risco * faixa * trechoVisivel * 0.3;
  }

  float luzDoPlaneta(vec2 pixel) {
    if (uPlaneta.z <= 0.0) return 0.0;
    vec2 ponto = (pixel - uPlaneta.xy) / uPlaneta.z;
    if (length(ponto) > RAIO_DO_MOSTRADOR + 0.2) return 0.0;

    float pixelDoPlaneta = 1.0 / uPlaneta.z;
    return max(
      max(globo(ponto, pixelDoPlaneta), orbita(ponto, pixelDoPlaneta)),
      mostrador(ponto, pixelDoPlaneta)
    );
  }

  // O cursor é um pequeno buraco negro: curva a imagem e tem um anel de luz
  vec2 desvioDoCursor(vec2 afastamento) {
    float distanciaAoQuadrado = max(dot(afastamento, afastamento), 60.0);
    return -afastamento * RAIO_DA_LENTE * RAIO_DA_LENTE / distanciaAoQuadrado * uForcaDoCursor;
  }

  float anelDoCursor(float distancia) {
    float anel = exp(-pow((distancia - RAIO_DA_LENTE * 0.62) / 5.0, 2.0)) * 0.55;
    float halo = exp(-distancia / 55.0) * 0.16 * smoothstep(12.0, 30.0, distancia);
    return (anel + halo) * uForcaDoCursor;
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
    vec2 afastamentoDoCursor = pixel - uCursor;
    float distanciaDoCursor = length(afastamentoDoCursor);

    vec2 desvio = desvioDoCursor(afastamentoDoCursor);
    float luzExtra = anelDoCursor(distanciaDoCursor);
    for (int indice = 0; indice < ${MAXIMO_DE_ONDAS}; indice++) {
      vec3 efeito = efeitoDaOnda(uOndas[indice], pixel);
      desvio += efeito.xy;
      luzExtra += efeito.z;
    }

    float sombraDoCursor = mix(1.0, smoothstep(14.0, 26.0, distanciaDoCursor), uForcaDoCursor);
    float luz = texture2D(uCena, (pixel + 0.5 + desvio) / uResolucao).r * sombraDoCursor;
    luzExtra += luzDoPlaneta(pixel + desvio) * sombraDoCursor;

    // Atrás do texto o desenho fica mais ralo e apagado, para a leitura não sofrer
    float distanciaDaColuna = abs(gl_FragCoord.x - uColuna.x) - uColuna.y;
    float foraDaColuna = smoothstep(-20.0, 130.0, distanciaDaColuna);
    float densidade = (pow(luz, 1.35) * 0.95 + luzExtra + 0.0025) * mix(0.2, 1.0, foraDaColuna);
    float pontoAceso = step(hash(pixel), densidade);

    // Troca de tema: a nova cor avança por manchas de ruído, com uma borda de grão
    float tema = uTemaDeDestino;
    bool trocandoDeTema = uProgresso < 1.0;
    if (trocandoDeTema) {
      vec2 posicao = (gl_FragCoord.xy - 0.5 * uResolucao) / min(uResolucao.x, uResolucao.y);
      float limiar = fbm(posicao * 2.6 + 11.0) * 0.8 + hash(pixel + 7.0) * 0.2;
      float avanco = mix(-0.08, 1.02, uProgresso);
      float borda = smoothstep(0.07, 0.0, abs(limiar - avanco));
      pontoAceso = max(pontoAceso, step(hash(pixel + 3.0), borda * 0.7));
      tema = mix(uTemaDeOrigem, uTemaDeDestino, step(limiar, avanco));
    }

    vec3 corDeFundo = mix(vec3(0.039), vec3(0.965), tema);
    vec3 corAtrasDoTexto = mix(vec3(0.24), vec3(0.80), tema);
    vec3 corDoDesenho = mix(vec3(0.80), vec3(0.16), tema);
    vec3 corDoPonto = mix(corAtrasDoTexto, corDoDesenho, foraDaColuna);

    gl_FragColor = vec4(mix(corDeFundo, corDoPonto, pontoAceso), 1.0);
  }
`;

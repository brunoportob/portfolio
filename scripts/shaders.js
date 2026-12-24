// O fundo é desenhado em duas passadas:
// 1. CENA: o buraco negro em tons de cinza, em baixa resolução (é a parte cara).
// 2. GRAO: a cena vira pontos na resolução da tela, com a nave, as ondas e a troca de tema.

export const RAIO_DA_NAVE = 92; // px: meio comprimento da treliça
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
    gl_FragColor = vec4(vec3(1.0 - exp(-luz * 1.1)), 1.0);
  }
`;

export const SHADER_DO_GRAO = `
  precision highp float;

  uniform sampler2D uCena;
  uniform vec2  uResolucao;
  uniform vec2  uColuna;         // px: centro e metade da largura da coluna de texto
  uniform vec2  uNave;           // px
  uniform float uPresencaDaNave; // 0 invisível, 1 visível
  uniform float uEscalaDaNave;
  uniform vec3  uEsticamento;    // xy: direção; z: quanto (1 = forma normal)
  uniform float uGiroDaNave;     // radianos
  uniform vec3  uDesgaste;       // xy: direção do buraco negro, no eixo da nave; z: 0 inteira, 1 desmanchada
  uniform vec2  uInclinacaoDaNave; // radianos
  uniform vec2  uBuracoNegro;    // px: de onde vem a luz da nave
  uniform vec3  uOndas[${MAXIMO_DE_ONDAS}]; // x, y em px e idade em segundos (negativa = sem onda)
  uniform float uTemaDeOrigem;   // 0 escuro, 1 claro
  uniform float uTemaDeDestino;
  uniform float uProgresso;      // 0 a 1 durante a troca de tema

  const float RAIO_DA_NAVE = ${RAIO_DA_NAVE.toFixed(1)};
  const float MOTOR_X = 0.12;      // os motores ficam no centro de massa, em volta do qual a nave gira
  const float MOTOR_Y = 0.52;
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

  mat2 rotacao(float angulo) {
    float s = sin(angulo);
    float c = cos(angulo);
    return mat2(c, -s, s, c);
  }

  float distanciaAteCaixa(vec3 ponto, vec3 metade) {
    vec3 fora = abs(ponto) - metade;
    return length(max(fora, 0.0)) + min(max(fora.x, max(fora.y, fora.z)), 0.0);
  }

  // Radiadores em pena: estreitos perto do reator, para caber na sombra do escudo dele
  float distanciaAteRadiadores(vec3 ponto) {
    float folga = 0.3 * uDesgaste.z; // as duas asas se afastam conforme a nave se despedaça
    float y = abs(ponto.y) - folga;
    float largura = 0.13 + 0.62 * (ponto.x + 0.92);
    float asa = max(abs(ponto.x + 0.56) - 0.36, max((y - largura) * 0.85, 0.07 - y));
    float vao = 0.02 - abs(mod(ponto.x + 0.92, 0.18) - 0.18);
    return max(max(asa, vao), abs(ponto.z) - 0.02);
  }

  // Uma fileira de contêineres de cada lado da treliça, na altura pedida.
  // Cada um tem a sua espessura e se solta a seu tempo.
  float distanciaAteFileira(vec3 ponto, float altura, float primeiro, float ultimo) {
    float numero = clamp(floor((ponto.x - 0.24) / 0.14), primeiro, ultimo);
    float sorteio = hash(vec2(numero + altura * 40.0, step(0.0, ponto.y) + 3.0));
    float folga = uDesgaste.z * (0.1 + 0.45 * sorteio);
    vec3 noConteiner = vec3(ponto.x - 0.31 - 0.14 * numero, abs(ponto.y) - altura - folga, ponto.z);
    return distanciaAteCaixa(noConteiner, vec3(0.055, 0.076, 0.06 + 0.07 * sorteio));
  }

  // De um lado a fileira de fora é mais curta, para dar lugar ao módulo de pouso
  float distanciaAteCarga(vec3 ponto) {
    vec2 deFora = ponto.y > 0.0 ? vec2(0.0, 1.0) : vec2(1.0, 3.0);
    return min(distanciaAteFileira(ponto, 0.165, 0.0, 3.0), distanciaAteFileira(ponto, 0.335, deFora.x, deFora.y));
  }

  // Um cone truncado, acoplado pela base
  float distanciaAteModuloDePouso(vec3 ponto) {
    vec3 noModulo = ponto - vec3(0.66, 0.355 + 0.5 * uDesgaste.z, 0.0);
    float largura = 0.095 - 0.35 * noModulo.y;
    return max((length(noModulo.xz) - largura) * 0.94, abs(noModulo.y) - 0.1);
  }

  // A Jangada: uma treliça comprida que gira de ponta a ponta para criar gravidade.
  // Numa ponta mora a tripulação; na outra, longe dela, fica o reator.
  // Medidas em meios comprimentos da treliça, que segue o x; a nave gira em volta do z.
  float distanciaAteNave(vec3 ponto) {
    float solta = uDesgaste.z;

    float longarinas = distanciaAteCaixa(vec3(ponto.x, abs(ponto.y) - 0.05, ponto.z), vec3(1.0, 0.018, 0.03));
    float travessa = abs(mod(ponto.x, 0.16) - 0.08) - 0.016;
    float travessas = max(travessa, distanciaAteCaixa(ponto, vec3(1.0, 0.05, 0.02)));

    // Habitat atravessado na ponta, em cinco gomos, com o módulo de comando à frente
    vec3 noHabitat = ponto - vec3(1.02 + 0.25 * solta, 0.0, 0.0);
    float gomos = 0.03 * smoothstep(0.03, 0.0, abs(abs(abs(noHabitat.y) - 0.2) - 0.1));
    float habitat = length(noHabitat - vec3(0.0, clamp(noHabitat.y, -0.4, 0.4), 0.0)) - 0.13 + gomos;
    float comando = distanciaAteCaixa(noHabitat - vec3(0.18, 0.0, 0.0), vec3(0.08, 0.07, 0.07));

    // Antena na ponta do habitat: um prato vazado com o receptor no meio
    vec3 naAntena = noHabitat + vec3(0.0, 0.72 + 0.2 * solta, 0.0);
    float raioDaAntena = length(naAntena.xy);
    float prato = max(min(abs(raioDaAntena - 0.09) - 0.018, raioDaAntena - 0.03), abs(naAntena.z) - 0.02);
    float mastro = distanciaAteCaixa(naAntena - vec3(0.0, 0.1, 0.0), vec3(0.014, 0.1, 0.014));
    float antena = min(prato, mastro);

    // Reator, com o disco do escudo entre ele e o resto da nave
    vec3 noReator = ponto + vec3(1.12 + 0.25 * solta, 0.0, 0.0);
    float reator = length(noReator - vec3(clamp(noReator.x, -0.08, 0.04), 0.0, 0.0)) - 0.075;
    float escudo = max(abs(noReator.x - 0.14) - 0.025, length(noReator.yz) - 0.13);

    // Dois tanques e, nas pontas de um braço, os dois motores
    vec3 noTanque = vec3(ponto.x + 0.05, abs(ponto.y) - 0.175 - 0.2 * solta, ponto.z);
    float tanques = length(noTanque) - 0.115;
    vec3 noMotor = vec3(ponto.x - MOTOR_X, abs(ponto.y), ponto.z);
    float braco = distanciaAteCaixa(noMotor, vec3(0.022, MOTOR_Y, 0.022));
    float motor = distanciaAteCaixa(noMotor - vec3(0.0, MOTOR_Y, 0.0), vec3(0.075, 0.05, 0.09));

    float estrutura = min(min(longarinas, travessas), min(braco, motor));
    float pontas = min(min(min(habitat, comando), antena), min(reator, escudo));
    float carga = min(distanciaAteCarga(ponto), distanciaAteModuloDePouso(ponto));
    return min(min(min(estrutura, pontas), carga), min(tanques, distanciaAteRadiadores(ponto)));
  }

  vec3 paraOEixoDaNave(vec3 ponto) {
    ponto.yz = rotacao(uInclinacaoDaNave.y) * ponto.yz;
    ponto.xz = rotacao(uInclinacaoDaNave.x) * ponto.xz;
    ponto.xy = rotacao(uGiroDaNave) * ponto.xy;
    return ponto;
  }

  vec3 superficieDaNave(vec3 ponto) {
    vec2 passo = vec2(0.01, -0.01);
    return normalize(
      passo.xyy * distanciaAteNave(paraOEixoDaNave(ponto + passo.xyy)) +
      passo.yyx * distanciaAteNave(paraOEixoDaNave(ponto + passo.yyx)) +
      passo.yxy * distanciaAteNave(paraOEixoDaNave(ponto + passo.yxy)) +
      passo.xxx * distanciaAteNave(paraOEixoDaNave(ponto + passo.xxx))
    );
  }

  // Desfaz a escala e o esticamento, para a nave ser desenhada sempre no tamanho normal
  vec2 naMedidaDaNave(vec2 afastamento) {
    vec2 direcao = uEsticamento.xy;
    vec2 lateral = vec2(-direcao.y, direcao.x);
    float aoLongo = dot(afastamento, direcao) / uEsticamento.z;
    float atravessado = dot(afastamento, lateral) * sqrt(uEsticamento.z);
    return (direcao * aoLongo + lateral * atravessado) / uEscalaDaNave;
  }

  // A maré estica a nave na direção do buraco negro: as duas pontas se rompem primeiro
  float resistencia(vec2 noEixo) {
    return 0.5 - 0.56 * abs(dot(noEixo, uDesgaste.xy)) + 0.28 * length(uDesgaste.xy);
  }

  // 1 onde a nave ainda está inteira. A mesma conta está em graos.js, que solta os
  // grãos no momento em que eles somem daqui.
  float aindaInteira(vec2 noEixo, vec2 pixelDaNave) {
    float variacao = 1.0 - 0.7 * length(uDesgaste.xy);
    float momento = resistencia(noEixo) + variacao * (hash(floor(pixelDaNave)) - 0.5);
    return uDesgaste.z <= 0.0 ? 1.0 : step(uDesgaste.z, momento);
  }

  // x: luz da nave; y: quanto ela tapa o que está atrás
  vec2 nave(vec2 afastamento) {
    vec2 naNave = afastamento / RAIO_DA_NAVE;
    if (uPresencaDaNave < 0.01 || length(naNave) > 1.7) return vec2(0.0);

    // Anda em linha reta da frente para o fundo até encostar na nave
    vec3 ponto = vec3(naNave, 1.4);
    float maisPerto = 1.0;
    for (int passo = 0; passo < 44; passo++) {
      float distancia = distanciaAteNave(paraOEixoDaNave(ponto));
      maisPerto = min(maisPerto, distancia);
      if (distancia < 0.012 || ponto.z < -1.4) break;
      ponto.z -= distancia * 0.85;
    }

    // Um contorno vazio separa a nave do disco do buraco negro
    // e some junto com a parte que já se despedaçou
    float contorno = smoothstep(-0.1, 0.2, resistencia(paraOEixoDaNave(vec3(naNave, 0.0)).xy) - uDesgaste.z);
    float silhueta = (1.0 - smoothstep(0.1, 0.2, maisPerto)) * contorno;
    float luz = 0.0;
    if (maisPerto < 0.02) {
      vec3 superficie = superficieDaNave(ponto);
      vec2 ladoDoBuracoNegro = normalize(uBuracoNegro - uNave + 0.01);
      float deFrente = smoothstep(0.35, 0.8, superficie.z);
      float iluminada = max(dot(superficie.xy, ladoDoBuracoNegro), 0.0);
      luz = 0.08 + 0.9 * deFrente + 0.6 * iluminada;
      // Os radiadores são escuros, para o casco claro se destacar
      vec3 noEixo = paraOEixoDaNave(ponto);
      if (distanciaAteRadiadores(noEixo) < 0.02) luz *= 0.6;
      // Contêineres vizinhos têm tons diferentes
      vec2 conteiner = vec2(floor((noEixo.x - 0.24) / 0.14), floor(noEixo.y / 0.25));
      if (distanciaAteCarga(noEixo) < 0.02) luz *= mix(0.35, 1.0, hash(conteiner + 9.0));
      luz *= aindaInteira(noEixo.xy, afastamento);
    }
    return vec2(luz, silhueta) * uPresencaDaNave;
  }

  // Brilho dos dois motores, nas pontas do braço
  float motores(vec2 afastamento) {
    if (uPresencaDaNave < 0.01 || length(afastamento) > RAIO_DA_NAVE * 2.4) return 0.0;
    float brilho = 0.0;
    for (int numero = 0; numero < 2; numero++) {
      // O caminho inverso de paraOEixoDaNave
      vec3 motor = vec3(MOTOR_X, (float(numero) * 2.0 - 1.0) * (MOTOR_Y + 0.07), 0.0);
      motor.xy = rotacao(-uGiroDaNave) * motor.xy;
      motor.xz = rotacao(-uInclinacaoDaNave.x) * motor.xz;
      motor.yz = rotacao(-uInclinacaoDaNave.y) * motor.yz;
      float distancia = length(afastamento - motor.xy * RAIO_DA_NAVE);
      brilho += exp(-distancia / 2.2) * 1.2 + exp(-distancia / 8.0) * 0.16;
    }
    return brilho * uPresencaDaNave * max(1.0 - 2.0 * uDesgaste.z, 0.0);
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
    vec2 afastamentoDaNave = naMedidaDaNave(pixel - uNave);

    vec2 desvio = vec2(0.0);
    float luzExtra = 0.0;
    for (int indice = 0; indice < ${MAXIMO_DE_ONDAS}; indice++) {
      vec3 efeito = efeitoDaOnda(uOndas[indice], pixel);
      desvio += efeito.xy;
      luzExtra += efeito.z;
    }

    vec2 naveNoPixel = nave(afastamentoDaNave);
    float luz = texture2D(uCena, (pixel + 0.5 + desvio) / uResolucao).r * (1.0 - naveNoPixel.y);
    float luzDaNave = naveNoPixel.x + motores(afastamentoDaNave);

    // Atrás do texto o desenho fica mais ralo e apagado, para a leitura não sofrer
    float distanciaDaColuna = abs(gl_FragCoord.x - uColuna.x) - uColuna.y;
    float foraDaColuna = smoothstep(-20.0, 130.0, distanciaDaColuna);
    float densidade = (pow(luz, 1.35) * 0.95 + luzExtra + 0.0025) * mix(0.2, 1.0, foraDaColuna);

    // A nave é pequena: continua nítida até encostar na coluna
    float naveForaDaColuna = smoothstep(-24.0, 0.0, distanciaDaColuna);
    densidade += luzDaNave * mix(0.15, 1.0, naveForaDaColuna);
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
    float destaque = max(foraDaColuna, naveForaDaColuna * min(luzDaNave, 1.0));
    vec3 corDoPonto = mix(corAtrasDoTexto, corDoDesenho, destaque);

    gl_FragColor = vec4(mix(corDeFundo, corDoPonto, pontoAceso), 1.0);
  }
`;

// Grãos soltos da nave: mais fortes que o desenho, para não se perderem no gás
export const SHADERS_DOS_SOLTOS = {
  vertice: `
    attribute vec2 aPosicao; // px, com o y para baixo
    attribute vec2 aTamanhoELuz;
    uniform vec2 uResolucao;
    varying float vLuz;

    void main() {
      vec2 naTela = (floor(aPosicao) + 0.5) / uResolucao * 2.0 - 1.0;
      gl_Position = vec4(naTela.x, -naTela.y, 0.0, 1.0);
      gl_PointSize = aTamanhoELuz.x;
      vLuz = aTamanhoELuz.y;
    }
  `,
  fragmento: `
    precision highp float;
    varying float vLuz;    // 0 apagado, 1 aceso
    uniform float uTema;   // 0 escuro, 1 claro
    uniform vec2  uColuna; // px: centro e metade da largura da coluna de texto

    void main() {
      // Atrás do texto ficam apagados, para a leitura não sofrer
      float foraDaColuna = smoothstep(-20.0, 60.0, abs(gl_FragCoord.x - uColuna.x) - uColuna.y);
      float escuro = mix(0.24, 1.0, foraDaColuna);
      float claro = mix(0.80, 0.0, foraDaColuna);
      float corDeFundo = mix(0.039, 0.965, uTema);
      gl_FragColor = vec4(vec3(mix(corDeFundo, mix(escuro, claro, uTema), vLuz)), 1.0);
    }
  `,
};

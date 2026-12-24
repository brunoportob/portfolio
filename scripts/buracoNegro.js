// O movimento do buraco negro: ele balança devagar o tempo todo e, quando a nave
// se aproxima, o disco gira mais rápido, pulsa e se inclina na direção dela.

import { aproximar } from "./nave.js";

const TEMPO_INICIAL = 20; // segundos: posição do gás quando não há animação
const RAPIDEZ_DO_DISCO = { calmo: 1.5, agitado: 6 };
const RAPIDEZ_DA_AGITACAO = 2.2; // menor = demora mais para reagir e para se acalmar
const BALANCO = { giro: 0.07, inclinacao: 0.035, deriva: 7 }; // radianos, radianos e px
const ATRACAO_PELA_NAVE = 26; // px
const PULSO = { crescimento: 0.05, amplitude: 0.022, porSegundo: 1.3 };

export function criarMovimentoDoBuracoNegro() {
  const movimento = {
    tempoDoDisco: TEMPO_INICIAL,
    deslocamento: { x: 0, y: 0 },
    giro: 0,
    inclinacao: 0,
    ampliacao: 1,
  };
  const atracao = { x: 0, y: 0 };
  let agitacao = 0;
  let segundosPassados = 0;

  return {
    movimento,

    /** `nave.forca` vai de 0 (longe) a 1 (sendo engolida); `centro` é o do buraco negro. */
    atualizar(segundos, nave, centro) {
      segundosPassados += segundos;
      agitacao = aproximar(agitacao, nave.forca, RAPIDEZ_DA_AGITACAO, segundos);

      const distancia = Math.max(Math.hypot(nave.x - centro.x, nave.y - centro.y), 1);
      const puxao = (ATRACAO_PELA_NAVE * nave.forca) / distancia;
      atracao.x = aproximar(atracao.x, (nave.x - centro.x) * puxao, RAPIDEZ_DA_AGITACAO, segundos);
      atracao.y = aproximar(atracao.y, (nave.y - centro.y) * puxao, RAPIDEZ_DA_AGITACAO, segundos);

      const { calmo, agitado } = RAPIDEZ_DO_DISCO;
      const batida = Math.sin(segundosPassados * PULSO.porSegundo * 2 * Math.PI);
      movimento.tempoDoDisco += segundos * (calmo + (agitado - calmo) * agitacao);
      movimento.ampliacao = 1 + agitacao * (PULSO.crescimento + PULSO.amplitude * batida);
      movimento.giro = BALANCO.giro * Math.sin(segundosPassados * 0.43);
      movimento.inclinacao = BALANCO.inclinacao * Math.sin(segundosPassados * 0.31);
      movimento.deslocamento = {
        x: atracao.x + BALANCO.deriva * Math.sin(segundosPassados * 0.37),
        y: atracao.y + BALANCO.deriva * Math.sin(segundosPassados * 0.52),
      };
    },
  };
}

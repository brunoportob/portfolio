// Troca de tema: o buraco negro engole a página em pedaços e a devolve no outro tema.
// Aqui ficam os tempos e o movimento dos pedaços; o buraco negro é desenhado em fundo.js.

/** Tudo em milissegundos, a partir do clique. */
export const TEMPOS = {
  queda: { inicio: 0, atrasoMaximo: 400, duracao: 750 },
  inchaco: { inicio: 0, duracao: 1100 },
  colapso: { inicio: 1100, duracao: 250 },
  trocaDoTema: 1350, // nada da página está à vista neste momento
  frente: { inicio: 1320, duracao: 800 }, // a nova cor se espalha a partir do buraco negro
  renascimento: { inicio: 1350, duracao: 800 },
  devolucao: { inicio: 1450, atrasoMaximo: 350, duracao: 750 },
  total: 2600,
};

const REGIOES = "header, main, footer";
// Pedaços que caem inteiros; o resto do texto cai palavra por palavra
const PECAS_INTEIRAS = "img, svg, input, textarea, button, iframe, .cta, .tag, .search, fieldset label";
const QUEBRAS = /(\s+)|(?<=-)/; // também depois do hífen, onde o navegador pode mudar de linha
const VOLTA = 2.2; // radianos percorridos em volta do buraco negro durante a queda
const PASSOS_DO_CAMINHO = 14;
const ESTICAMENTO = 1.6; // quanto a peça se alonga na direção do buraco negro
const TRANSPARENTE = "rgba(0, 0, 0, 0)";

const raiz = document.documentElement;

function estaNaTela({ top, bottom, left, right, width, height }) {
  return width > 0 && height > 0 && bottom > 0 && top < innerHeight && right > 0 && left < innerWidth;
}

function estaVisivel(elemento) {
  return estaNaTela(elemento.getBoundingClientRect()) && getComputedStyle(elemento).visibility === "visible";
}

function buscarNaPagina(seletor) {
  return [...document.querySelectorAll(`:is(${REGIOES}) :is(${seletor})`)];
}

function listarPecasInteiras() {
  return buscarNaPagina(PECAS_INTEIRAS).filter(
    (elemento) => !elemento.parentElement.closest(PECAS_INTEIRAS) && estaVisivel(elemento)
  );
}

function listarTextosSoltos() {
  const textos = [];
  for (const regiao of document.querySelectorAll(REGIOES)) {
    const caminhante = document.createTreeWalker(regiao, NodeFilter.SHOW_TEXT);
    while (caminhante.nextNode()) {
      const texto = caminhante.currentNode;
      const pai = texto.parentElement;
      if (texto.data.trim() && !pai.closest(PECAS_INTEIRAS) && estaVisivel(pai)) textos.push(texto);
    }
  }
  return textos;
}

// Elementos próprios, e não <span>, para não receberem os estilos feitos para os spans da página
function separarEmPalavras(texto) {
  const trecho = document.createElement("trecho-solto");
  const partes = texto.data.split(QUEBRAS).filter(Boolean).map((parte) => {
    if (!parte.trim()) return parte;
    const palavra = document.createElement("palavra-solta");
    palavra.textContent = parte;
    return palavra;
  });
  trecho.append(...partes);
  texto.replaceWith(trecho);
  return { trecho, texto };
}

function listarMolduras() {
  return [...document.querySelectorAll(REGIOES), ...buscarNaPagina("*")].filter((elemento) => {
    if (elemento.closest(PECAS_INTEIRAS) || !estaVisivel(elemento)) return false;
    const { borderTopWidth, borderBottomWidth, backgroundColor } = getComputedStyle(elemento);
    return borderTopWidth !== "0px" || borderBottomWidth !== "0px" || backgroundColor !== TRANSPARENTE;
  });
}

function medirPeca(elemento, buraco) {
  const { left, top, width, height } = elemento.getBoundingClientRect();
  const x = left + width / 2 - buraco.x;
  const y = top + height / 2 - buraco.y;
  return { elemento, x, y, raio: Math.hypot(x, y), angulo: Math.atan2(y, x) };
}

// queda: 0 = no lugar, 1 = dentro do buraco negro
function posicaoNaEspiral({ x, y, raio, angulo }, queda) {
  const raioAtual = raio * (1 - queda);
  const anguloAtual = angulo + VOLTA * queda * queda;
  const tamanho = Math.max(1 - queda, 0.01) ** 0.7;
  const alongamento = 1 + ESTICAMENTO * Math.sin(Math.PI * queda);
  const deslocamentoX = Math.cos(anguloAtual) * raioAtual - x;
  const deslocamentoY = Math.sin(anguloAtual) * raioAtual - y;
  return {
    transform:
      `translate(${deslocamentoX.toFixed(1)}px, ${deslocamentoY.toFixed(1)}px) rotate(${anguloAtual.toFixed(3)}rad) ` +
      `scale(${(tamanho * alongamento).toFixed(3)}, ${(tamanho / alongamento).toFixed(3)}) rotate(${-angulo.toFixed(3)}rad)`,
    opacity: Math.min(1, (1 - queda) * 5),
  };
}

// As peças mais próximas do buraco negro saem do lugar primeiro
function criarCaminho(peca, alcance) {
  const proximidade = Math.min(peca.raio / alcance, 1);
  const { queda, devolucao, total } = TEMPOS;
  const passos = Array.from({ length: PASSOS_DO_CAMINHO + 1 }, (_, indice) => indice / PASSOS_DO_CAMINHO);
  const quadro = (fase, passo, quantoCaiu) => ({
    ...posicaoNaEspiral(peca, quantoCaiu),
    offset: (fase.inicio + proximidade * fase.atrasoMaximo + passo * fase.duracao) / total,
  });

  const ida = passos.map((passo) => quadro(queda, passo, passo ** 2.4)); // acelera ao cair
  const volta = passos.map((passo) => quadro(devolucao, passo, (1 - passo) ** 2.4)); // freia ao chegar
  const parada = { transform: "none", opacity: 1 };
  return [{ ...parada, offset: 0 }, ...ida, ...volta, { ...parada, offset: 1 }];
}

function apagarMoldura(moldura) {
  const semMoldura = {
    borderColor: TRANSPARENTE,
    backgroundColor: TRANSPARENTE,
    backdropFilter: "blur(0px)",
  };
  return moldura.animate(
    [
      { ...semMoldura, offset: 0.18 },
      { ...semMoldura, offset: 0.78 },
    ],
    TEMPOS.total
  );
}

function impedirRolagem(evento) {
  evento.preventDefault();
}

/**
 * Leva o que está na tela até o buraco negro e traz de volta.
 * `aoEsvaziar` roda quando a página está vazia: é a hora de trocar o tema.
 */
export async function engolirPagina({ buraco, aoEsvaziar }) {
  const molduras = listarMolduras();
  const inteiras = listarPecasInteiras();
  const separados = listarTextosSoltos().map(separarEmPalavras);
  const palavras = separados.flatMap(({ trecho }) => [...trecho.children]);

  // Todas as medidas antes da primeira animação, para o navegador calcular a página uma vez só
  const pecas = [...inteiras, ...palavras].map((elemento) => medirPeca(elemento, buraco));
  const alcance = Math.max(...pecas.map(({ raio }) => raio), 1);

  raiz.classList.add("engolindo");
  addEventListener("wheel", impedirRolagem, { passive: false });
  addEventListener("touchmove", impedirRolagem, { passive: false });
  const hora = setTimeout(aoEsvaziar, TEMPOS.trocaDoTema);

  try {
    const animacoes = [
      ...molduras.map(apagarMoldura),
      ...pecas.map((peca) => peca.elemento.animate(criarCaminho(peca, alcance), TEMPOS.total)),
    ];
    // Todas contam a partir de agora, como o buraco negro, mesmo se o navegador demorar a desenhar
    animacoes.forEach((animacao) => {
      animacao.startTime = document.timeline.currentTime;
    });
    // Espera pelo relógio: uma peça removida no meio do caminho nunca terminaria a animação
    await new Promise((resolver) => setTimeout(resolver, TEMPOS.total));
    animacoes.forEach((animacao) => animacao.cancel());
  } catch (erro) {
    clearTimeout(hora);
    aoEsvaziar();
    throw erro;
  } finally {
    separados.forEach(({ trecho, texto }) => trecho.replaceWith(texto));
    removeEventListener("wheel", impedirRolagem);
    removeEventListener("touchmove", impedirRolagem);
    raiz.classList.remove("engolindo");
  }
}

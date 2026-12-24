// Barra de rolagem: uma linha fina na borda da tela e um pequeno buraco negro que
// marca a posição. Fica por cima do fundo, sem cortar a cena como a barra nativa.

const TAMANHO = 52; // lado do desenho, em px
const FOLGA = { topo: 64, base: 12 }; // distância até o cabeçalho e até o fim da tela
const RAIO_DO_BURACO = 7;
const DISCO = { interno: 9.5, externo: 22, achatamento: 0.3, inclinacao: -0.32 };
const QUANTIDADE_DE_GRAOS = 420;
const GIRO_POR_MS = 0.0011;
const GIRO_POR_PIXEL_ROLADO = 0.006;
const TELA_COM_BARRA = "(min-width: 900px) and (pointer: fine)"; // nas outras, fica a nativa

const raiz = document.documentElement;
const alturaRolavel = () => Math.max(1, raiz.scrollHeight - innerHeight);
const percurso = () => innerHeight - FOLGA.topo - FOLGA.base - TAMANHO;
const limitar = (valor) => Math.min(1, Math.max(0, valor));

function criarGraos() {
  return Array.from({ length: QUANTIDADE_DE_GRAOS }, () => {
    const distancia = Math.random() ** 1.7; // mais grãos perto do buraco
    const raio = DISCO.interno + distancia * (DISCO.externo - DISCO.interno);
    return {
      raio,
      angulo: Math.random() * Math.PI * 2,
      rapidez: (DISCO.interno / raio) ** 1.5, // os de dentro giram mais rápido
      opacidade: 1 - distancia * 0.65,
    };
  });
}

function criarElementos() {
  const barra = document.createElement("div");
  barra.className = "barra";
  barra.setAttribute("aria-hidden", "true"); // teclado e leitores de tela usam a rolagem normal
  const marcador = document.createElement("canvas");
  marcador.className = "barra-marcador";
  barra.append(marcador);
  document.body.append(barra);
  return { barra, marcador };
}

function desenharGraos(ctx, graos, giro, naFrente) {
  graos.forEach(({ raio, angulo, rapidez, opacidade }) => {
    const posicao = angulo + giro * rapidez;
    const profundidade = Math.sin(posicao);
    if (profundidade > 0 !== naFrente) return;
    ctx.globalAlpha = opacidade;
    ctx.fillRect(Math.cos(posicao) * raio - 0.5, profundidade * raio * DISCO.achatamento - 0.5, 1, 1);
  });
  ctx.globalAlpha = 1;
}

function desenharMarcador(ctx, graos, giro) {
  const estilo = getComputedStyle(raiz);
  const fundo = estilo.getPropertyValue("--bg");
  const escala = devicePixelRatio;
  const lado = Math.round(TAMANHO * escala);
  if (ctx.canvas.width !== lado) ctx.canvas.width = ctx.canvas.height = lado;

  ctx.setTransform(escala, 0, 0, escala, lado / 2, lado / 2);
  ctx.clearRect(-TAMANHO / 2, -TAMANHO / 2, TAMANHO, TAMANHO);
  ctx.rotate(DISCO.inclinacao);
  ctx.fillStyle = ctx.strokeStyle = estilo.getPropertyValue("--text");

  desenharGraos(ctx, graos, giro, false);
  ctx.beginPath();
  ctx.arc(0, 0, RAIO_DO_BURACO, 0, Math.PI * 2);
  ctx.save();
  ctx.fillStyle = fundo;
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 1.75;
  ctx.stroke();
  desenharGraos(ctx, graos, giro, true);
}

function permitirArraste(barra) {
  function rolarAte({ clientY }) {
    const progresso = limitar((clientY - FOLGA.topo - TAMANHO / 2) / percurso());
    scrollTo({ top: progresso * alturaRolavel(), behavior: "instant" });
  }

  barra.addEventListener("pointerdown", (evento) => {
    if (evento.button !== 0) return;
    evento.preventDefault(); // não seleciona o texto da página
    barra.setPointerCapture(evento.pointerId);
    barra.classList.add("arrastando");
    rolarAte(evento);
  });
  barra.addEventListener("pointermove", (evento) => {
    if (barra.hasPointerCapture(evento.pointerId)) rolarAte(evento);
  });
  barra.addEventListener("lostpointercapture", () => barra.classList.remove("arrastando"));
}

export function iniciarBarra({ animada }) {
  const { barra, marcador } = criarElementos();
  const ctx = marcador.getContext("2d");
  const graos = criarGraos();
  const telaComBarra = matchMedia(TELA_COM_BARRA);
  let giro = 0;
  let ultimaRolagem = scrollY;
  let ultimoQuadro = performance.now();

  function atualizar(agora) {
    const visivel = telaComBarra.matches && raiz.scrollHeight > innerHeight;
    raiz.classList.toggle("com-barra", visivel);
    if (visivel) {
      if (animada) {
        giro += (agora - ultimoQuadro) * GIRO_POR_MS + Math.abs(scrollY - ultimaRolagem) * GIRO_POR_PIXEL_ROLADO;
      }
      barra.style.setProperty("--posicao", `${FOLGA.topo + limitar(scrollY / alturaRolavel()) * percurso()}px`);
      desenharMarcador(ctx, graos, giro);
    }
    ultimaRolagem = scrollY;
    ultimoQuadro = agora;
  }

  function animar(agora) {
    atualizar(agora);
    requestAnimationFrame(animar);
  }

  permitirArraste(barra);
  if (animada) {
    requestAnimationFrame(animar);
    return;
  }
  const atualizarAgora = () => atualizar(performance.now());
  ["scroll", "resize"].forEach((evento) => addEventListener(evento, atualizarAgora));
  new ResizeObserver(atualizarAgora).observe(document.body);
  new MutationObserver(atualizarAgora).observe(raiz, { attributeFilter: ["data-theme"] });
  atualizarAgora();
}

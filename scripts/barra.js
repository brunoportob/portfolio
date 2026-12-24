// Barra de rolagem: uma linha na borda da tela que se preenche conforme a página rola.
// Fica por cima do fundo, sem cortar a cena como a barra nativa.

const TELA_COM_BARRA = "(min-width: 900px) and (pointer: fine)"; // nas outras, fica a nativa

const raiz = document.documentElement;
const alturaRolavel = () => Math.max(1, raiz.scrollHeight - innerHeight);
const limitar = (valor) => Math.min(1, Math.max(0, valor));

function criarElementos() {
  const barra = document.createElement("div");
  barra.className = "barra";
  barra.setAttribute("aria-hidden", "true"); // teclado e leitores de tela usam a rolagem normal
  const linha = document.createElement("div");
  linha.className = "barra-linha";
  barra.append(linha);
  document.body.append(barra);
  return { barra, linha };
}

function permitirArraste(barra, linha) {
  function rolarAte({ clientY }) {
    const { top, height } = linha.getBoundingClientRect();
    scrollTo({ top: limitar((clientY - top) / height) * alturaRolavel(), behavior: "instant" });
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

export function iniciarBarra() {
  const { barra, linha } = criarElementos();
  const telaComBarra = matchMedia(TELA_COM_BARRA);

  function atualizar() {
    raiz.classList.toggle("com-barra", telaComBarra.matches && raiz.scrollHeight > innerHeight);
    linha.style.setProperty("--progresso", limitar(scrollY / alturaRolavel()));
  }

  permitirArraste(barra, linha);
  addEventListener("scroll", atualizar, { passive: true });
  addEventListener("resize", atualizar);
  telaComBarra.addEventListener("change", atualizar);
  new ResizeObserver(atualizar).observe(document.body); // a pesquisa muda a altura da página
  atualizar();
}

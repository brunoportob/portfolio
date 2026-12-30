// Faixa que passa sem parar: uma cópia da lista entra logo atrás da original.
// O movimento está no style.css; o mouse em cima da faixa pausa.

export function iniciarFaixa(faixa) {
  const copia = faixa.querySelector(".marquee-items").cloneNode(true);
  copia.setAttribute("aria-hidden", "true"); // os leitores de tela leem só a original
  faixa.append(copia);
  faixa.classList.add("moving");
}

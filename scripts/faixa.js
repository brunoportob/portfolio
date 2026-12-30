// Faixa que passa sem parar: uma cópia da lista entra logo atrás da original.
// O movimento está no style.css e começa antes deste arquivo; o mouse em cima pausa.

export async function iniciarFaixa(faixa) {
  const original = faixa.querySelector(".marquee-items");
  const copia = original.cloneNode(true);
  copia.setAttribute("aria-hidden", "true"); // os leitores de tela leem só a original
  faixa.append(copia);

  // A cópia nasce depois: precisa alcançar a original para as duas andarem juntas
  const animacoes = [original, copia].flatMap((lista) => lista.getAnimations());
  const [adiantada, atrasada] = await Promise.all(animacoes.map(({ ready }) => ready));
  if (atrasada) atrasada.currentTime = adiantada.currentTime;
}

// Reações e comentários das páginas de projeto, pelo Disqus (disqus.com).
// As reações são ligadas no painel do Disqus, em Settings > Reactions.

const SHORTNAME_DO_DISQUS = ""; // o "shortname" do site no Disqus; vazio, a seção não aparece
const DISTANCIA_PARA_CARREGAR = "400px";
const IDIOMAS_DO_DISQUS = { "pt-br": "pt_BR", en: "en" };

const raiz = document.documentElement;

export function iniciarComentarios() {
  const secao = document.getElementById("comentarios");
  if (!secao || !SHORTNAME_DO_DISQUS) return;

  // O identificador mantém a conversa ligada ao projeto mesmo se o endereço do site mudar
  function configurar() {
    this.page.identifier = secao.dataset.projeto;
    this.page.url = location.origin + location.pathname;
    this.page.title = secao.dataset.titulo;
    this.language = IDIOMAS_DO_DISQUS[raiz.lang];
  }

  function carregar() {
    window.disqus_config = configurar;
    const script = document.createElement("script");
    script.src = `https://${SHORTNAME_DO_DISQUS}.disqus.com/embed.js`;
    script.setAttribute("data-timestamp", Date.now());
    document.body.append(script);
  }

  // O Disqus escolhe as cores e o idioma ao carregar; depois disso, só recarregando
  function recarregar() {
    window.DISQUS?.reset({ reload: true, config: configurar });
  }

  // Só baixa o Disqus quando o visitante chega perto dos comentários
  const observador = new IntersectionObserver(
    ([entrada]) => {
      if (!entrada.isIntersecting) return;
      observador.disconnect();
      carregar();
    },
    { rootMargin: DISTANCIA_PARA_CARREGAR }
  );

  secao.hidden = false;
  observador.observe(secao);
  document.addEventListener("idioma", recarregar);
  new MutationObserver(recarregar).observe(raiz, { attributeFilter: ["data-theme"] });
}

// Gera projetos/<nome>/index.html a partir do index.html, de onde vêm a descrição, o cabeçalho
// e o rodapé, e do conteudo-dos-projetos.mjs, de onde vem o resto de cada página.
// Gera também scripts/ingles-projetos.js, com a tradução desse conteúdo. Uso, na raiz do repositório: node ferramentas/gerar-paginas.mjs

import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { CONTEUDO } from "./conteudo-dos-projetos.mjs";

const RAIZ = new URL("../", import.meta.url);
const PASTA = new URL("projetos/", RAIZ);
const TRADUCAO = new URL("scripts/ingles-projetos.js", RAIZ);
const OUTROS_PROJETOS = 3;
const WHATSAPP = "https://wa.me/5524998543878?text=";

const inicio = readFileSync(new URL("index.html", RAIZ), "utf8").replace(/\r\n/g, "\n");

function extrair(texto, padrao, oQue) {
  const achado = texto.match(padrao);
  if (!achado) throw new Error(`Não encontrei ${oQue} no index.html`);
  return achado[1] ?? achado[0];
}

function trocar(texto, padrao, novo, oQue) {
  extrair(texto, padrao, oQue);
  return texto.replace(padrao, () => novo);
}

// Os links "#secao" só existem na página inicial
const comLinksParaOInicio = (html) => html.replace(/href="#([^"]*)"/g, (_, secao) => `href="/${secao && `#${secao}`}"`);

function lerProjeto(item) {
  const link = extrair(item, /<h4 class="project-name"><a href="\/projetos\/[^"]+\/">[^<]+<\/a>/, "o link de um projeto");
  const slug = extrair(link, /projetos\/([^"]+)\//, "o endereço de um projeto");
  if (!CONTEUDO[slug]) throw new Error(`Falta o projeto ${slug} no conteudo-dos-projetos.mjs`);
  return {
    slug,
    conteudo: CONTEUDO[slug],
    nome: extrair(link, /">([^<]+)<\/a>/, "o nome de um projeto"),
    data: extrair(item, /<time[\s\S]*?<\/time>/, "a data de um projeto"),
    descricao: extrair(item, /<p>([\s\S]*?)<\/p>/, "a descrição de um projeto"),
    tags: [...item.matchAll(/<button class="tag"[^>]*>([^<]+)<\/button>/g)].map(([, tag]) => tag),
    site: item.match(/class="arrow" href="([^"]+)"/)?.[1],
  };
}

const marcarTags = (tags) => tags.map((tag) => `<span class="tag">${tag}</span>`).join("");

function cartao({ slug, nome, data, descricao, tags }) {
  return `
        <li class="project">
          ${data}
          <div class="project-body">
            <h3 class="project-name"><a href="/projetos/${slug}/">${nome}</a></h3>
            <p>${descricao}</p>
          </div>
          <div class="tags">${marcarTags(tags)}</div>
        </li>`;
}

function cabecaDaPagina({ nome, descricao }) {
  const titulo = `${nome} · Bruno Porto`;
  let cabeca = extrair(inicio, /^[\s\S]*?<\/head>/, "o <head>");
  cabeca = trocar(cabeca, /<title>.*<\/title>/, `<title>${titulo}</title>`, "o título");
  cabeca = trocar(cabeca, /<meta name="description".*>/, `<meta name="description" content="${descricao}">`, "a descrição");
  cabeca = trocar(cabeca, /<meta property="og:title".*>/, `<meta property="og:title" content="${titulo}">`, "o og:title");
  return trocar(cabeca, /<meta property="og:description".*>/, `<meta property="og:description" content="${descricao}">`, "a og:description");
}

const cabecalho = comLinksParaOInicio(
  trocar(extrair(inicio, /<header[\s\S]*?<\/header>/, "o cabeçalho"), /\s*<label class="search">[\s\S]*?<\/label>/, "", "a pesquisa")
);
const rodape = comLinksParaOInicio(extrair(inicio, /<footer[\s\S]*?<\/footer>/, "o rodapé"));

const linkParaConversar = (mensagem) => `${WHATSAPP}${encodeURIComponent(mensagem)}`;

// O pedido de contato já chega dizendo qual projeto a pessoa viu
const linksParaConversar = ({ nome }) => [
  linkParaConversar(`Olá, Bruno! Vi o projeto ${nome} no seu portfolio e tenho um desafio parecido.`),
  linkParaConversar(`Hi, Bruno! I saw the ${nome} project in your portfolio and I have a similar challenge.`),
];

function figura({ arquivo, largura, altura, legenda: [legenda] }) {
  return `
    <figure class="shot">
      <img src="/images/projetos/${arquivo}" width="${largura}" height="${altura}" alt="${legenda}">
      <figcaption>${legenda}</figcaption>
    </figure>
`;
}

function listaDeDetalhes(itens) {
  const linhas = itens.map(([[titulo], [texto]]) => `
        <li>
          <h3>${titulo}</h3>
          <p>${texto}</p>
        </li>`);
  return `<ul class="details">${linhas.join("")}
      </ul>`;
}

function caminho(passos) {
  return `
      <ol class="flow">${passos.map(([passo]) => `
        <li>${passo}</li>`).join("")}
      </ol>`;
}

function secoesDoProjeto({ sobre, recursos, porDentro, imagens = [], fluxo }) {
  return `${imagens.map(figura).join("")}
    <section class="block">
      <h2>Sobre o projeto</h2>
      <div class="about">${sobre.map(([texto]) => `
        <p>${texto}</p>`).join("")}
      </div>${fluxo ? caminho(fluxo) : ""}
    </section>

    <section class="block">
      <h2>O que ele faz</h2>
      ${listaDeDetalhes(recursos)}
    </section>

    <section class="block">
      <h2>Por dentro</h2>
      ${listaDeDetalhes(porDentro)}
    </section>`;
}

function pagina(projeto, outros) {
  const { slug, nome, data, descricao, tags, site } = projeto;
  const linkDoSite = site ? `\n      <div class="links">\n        <a href="${site}" target="_blank" rel="noopener"><span>Acessar o site</span><span aria-hidden="true">↗</span></a>\n      </div>` : "";

  return `${cabecaDaPagina(projeto)}
<body>
  <!-- Gerado por ferramentas/gerar-paginas.mjs: não edite aqui, edite o index.html ou o conteudo-dos-projetos.mjs -->

  <!-- Fundo animado em WebGL (desenhado por scripts/fundo.js) -->
  <canvas id="fundo" aria-hidden="true"></canvas>

  ${cabecalho}

  <main class="wrap">

    <section class="intro project-page">
      <a class="back" href="/#projetos"><span aria-hidden="true">←</span><span>Todos os projetos</span></a>
      ${data}
      <h1>${nome}</h1>
      <p class="bio">${descricao}</p>
      <div class="tags">${marcarTags(tags)}</div>${linkDoSite}
    </section>

${secoesDoProjeto(projeto.conteudo)}

    <section class="block ask">
      <h2>Um desafio parecido na sua empresa?</h2>
      <p>Cada operação tem as suas regras. Descreva a sua, e eu avalio o que faz sentido construir e por onde começar.</p>
      <a class="cta" href="${linksParaConversar(projeto)[0]}" target="_blank" rel="noopener">Falar no WhatsApp</a>
    </section>

    <!-- Reações e comentários (scripts/comentarios.js) -->
    <section id="comentarios" class="block" data-projeto="${slug}" data-titulo="${nome}" hidden>
      <h2>O que você achou?</h2>
      <div id="disqus_thread"></div>
    </section>

    <section class="block">
      <h2>Outros projetos</h2>
      <ul class="featured">${outros.map(cartao).join("")}
      </ul>
    </section>

  </main>

  ${rodape}

  <script type="module" src="/scripts/main.js"></script>
</body>
</html>
`;
}

function traducoesDoProjeto(projeto) {
  const { sobre, recursos, porDentro, imagens = [], fluxo = [] } = projeto.conteudo;
  return [...sobre, ...recursos.flat(), ...porDentro.flat(), ...fluxo, ...imagens.map(({ legenda }) => legenda), linksParaConversar(projeto)];
}

// Um texto repetido em dois projetos só pode ter uma tradução
function juntarTraducoes(pares) {
  const traducoes = new Map();
  pares.forEach(([portugues, ingles]) => {
    if ((traducoes.get(portugues) ?? ingles) !== ingles) throw new Error(`Duas traduções para "${portugues}"`);
    traducoes.set(portugues, ingles);
  });
  return [...traducoes];
}

const projetos = [...inicio.matchAll(/<li class="project"[\s\S]*?<\/li>/g)].map(([item]) => lerProjeto(item));

rmSync(PASTA, { recursive: true, force: true }); // some com a página de projeto removido ou renomeado
projetos.forEach((projeto, posicao) => {
  const seguintes = [...projetos.slice(posicao + 1), ...projetos.slice(0, posicao)].slice(0, OUTROS_PROJETOS);
  const pasta = new URL(`${projeto.slug}/`, PASTA);
  mkdirSync(pasta, { recursive: true });
  writeFileSync(new URL("index.html", pasta), pagina(projeto, seguintes));
});

const traducoes = juntarTraducoes(projetos.flatMap(traducoesDoProjeto));
writeFileSync(TRADUCAO, `// Gerado por ferramentas/gerar-paginas.mjs: não edite aqui, edite o conteudo-dos-projetos.mjs

export const INGLES_DOS_PROJETOS = ${JSON.stringify(traducoes, null, 2)};
`);
console.log(`${projetos.length} páginas geradas em projetos/`);

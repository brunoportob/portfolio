// Gera projetos/<nome>/index.html a partir do index.html, de onde vêm a descrição, o cabeçalho
// e o rodapé, e do conteudo-dos-projetos.mjs, de onde vem o resto de cada página.
// Gera também scripts/ingles-projetos.js, com a tradução desse conteúdo. Uso, na raiz do repositório: node ferramentas/gerar-paginas.mjs

import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { CONTEUDO } from "./conteudo-dos-projetos.mjs";
import { TECNOLOGIAS } from "./tecnologias.mjs";

const RAIZ = new URL("../", import.meta.url);
const PASTA = new URL("projetos/", RAIZ);
const TRADUCAO = new URL("scripts/ingles-projetos.js", RAIZ);
const OUTROS_PROJETOS = 3;
const IMAGENS = new URL("images/projetos/", RAIZ);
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
          <img class="project-thumb" src="/images/projetos/${slug}-mini.webp" width="960" height="600" alt="" loading="lazy">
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
  linkParaConversar(`Olá, Bruno! Vi o projeto ${nome} no seu portfolio e queria saber mais.`),
  linkParaConversar(`Hi, Bruno! I saw the ${nome} project in your portfolio and I'd like to know more.`),
];

// Largura e altura ficam no começo do arquivo, no quadro VP8 do webp
function tamanhoDaImagem(arquivo) {
  const dados = readFileSync(new URL(arquivo, IMAGENS));
  if (dados.toString("latin1", 12, 16) !== "VP8 ") throw new Error(`${arquivo} precisa ser webp com perda e sem transparência`);
  return { largura: dados.readUInt16LE(26) & 0x3fff, altura: dados.readUInt16LE(28) & 0x3fff };
}

function slide(slug, [legenda], posicao) {
  const arquivo = `${slug}-${posicao + 1}.webp`;
  const { largura, altura } = tamanhoDaImagem(arquivo);
  const carregamento = posicao > 0 ? ` loading="lazy"` : "";
  return `
        <li>
          <figure class="shot">
            <a href="/images/projetos/${arquivo}"><img src="/images/projetos/${arquivo}" width="${largura}" height="${altura}" alt="${legenda}"${carregamento}></a>
            <figcaption>${legenda}</figcaption>
          </figure>
        </li>`;
}

function tecnologia(apelido) {
  if (!TECNOLOGIAS[apelido]) throw new Error(`Falta a tecnologia ${apelido} no tecnologias.mjs`);
  const [nome, icone] = TECNOLOGIAS[apelido];
  return `
        <li><svg class="icon icon-solid" aria-hidden="true"><use href="/images/stacks.svg#${icone}"/></svg>${nome}</li>`;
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

function secoesDoProjeto({ slug, conteudo }) {
  const { problema, feito, fluxo, stack, recursos, porDentro, imagens } = conteudo;
  return `
    <!-- Setas e tela cheia em scripts/galeria.js -->
    <div class="carousel">
      <ul class="slides">${imagens.map((legenda, posicao) => slide(slug, legenda, posicao)).join("")}
      </ul>
    </div>

    <section class="block">
      <div class="summary">
        <div>
          <h2>O problema</h2>
          <p>${problema[0]}</p>
        </div>
        <div>
          <h2>O que eu fiz</h2>
          <p>${feito[0]}</p>
        </div>
      </div>${fluxo ? caminho(fluxo) : ""}
    </section>

    <section class="block">
      <h2>Stack</h2>
      <ul class="techs">${stack.map(tecnologia).join("")}
      </ul>
    </section>

    <section class="block">
      <h2>O que ele faz</h2>
      ${listaDeDetalhes(recursos)}
    </section>

    <section class="block">
      <h2>Como foi feito</h2>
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

${secoesDoProjeto(projeto)}

    <section class="block ask">
      <h2>Quer saber mais sobre este projeto?</h2>
      <p>Me chame no WhatsApp e eu conto como ele foi feito.</p>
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
  const { problema, feito, recursos, porDentro, imagens, fluxo = [] } = projeto.conteudo;
  return [problema, feito, ...recursos.flat(), ...porDentro.flat(), ...fluxo, ...imagens, linksParaConversar(projeto)];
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

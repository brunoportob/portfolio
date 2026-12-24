// Formulário de contato: guarda o pedido no Supabase e oferece continuar pelo WhatsApp.
// Sem a chave, ou se o envio falhar, a mensagem segue pronta para o WhatsApp.

import { traduzir } from "./idioma.js";

const SUPABASE = {
  url: "https://oexfvcdaxgzikbgdcyow.supabase.co",
  // Chave publicável (sb_publishable_...), que pode ficar no site. A secreta nunca entra aqui.
  chave: "",
};
const WHATSAPP = "https://wa.me/5524998543878?text=";

const linkComMensagem = ({ nome, contato, mensagem }, tipo) =>
  WHATSAPP +
  encodeURIComponent(
    `${traduzir("Olá, Bruno! Meu nome é")} ${nome} (${contato}).\n${traduzir("Tipo de projeto")}: ${tipo}\n\n${mensagem}`
  );

async function guardar(pedido) {
  const resposta = await fetch(`${SUPABASE.url}/rest/v1/contatos`, {
    method: "POST",
    headers: { apikey: SUPABASE.chave, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ ...pedido, idioma: document.documentElement.lang }),
  });
  if (!resposta.ok) throw new Error(`O Supabase respondeu ${resposta.status}`);
}

export function iniciarContato() {
  const formulario = document.getElementById("formulario");
  const botao = formulario.querySelector("button");
  const aviso = formulario.querySelector(".form-status");
  if (SUPABASE.chave) formulario.querySelector(".via-whatsapp").remove();

  const tipoEscolhido = () => formulario.querySelector("[name=assunto]:checked").nextElementSibling.textContent;

  function avisar(texto, endereco) {
    const link = document.createElement("a");
    link.href = endereco;
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = traduzir("Continuar pelo WhatsApp");
    aviso.replaceChildren(`${traduzir(texto)} `, link);
  }

  async function enviar(evento) {
    evento.preventDefault();
    const { site, ...pedido } = Object.fromEntries(new FormData(formulario));
    if (site) return; // campo escondido: só um robô preenche
    const endereco = linkComMensagem(pedido, tipoEscolhido());

    if (!SUPABASE.chave) {
      window.open(endereco, "_blank", "noopener");
      return avisar("A mensagem está pronta.", endereco);
    }

    botao.disabled = true;
    try {
      await guardar(pedido);
      formulario.reset();
      avisar("Solicitação recebida. Vou analisar e responder. É urgente?", endereco);
    } catch (erro) {
      console.error(erro);
      avisar("Não consegui registrar agora, mas a mensagem está pronta.", endereco);
    } finally {
      botao.disabled = false;
    }
  }

  formulario.addEventListener("submit", enviar);
  formulario.hidden = false;
}

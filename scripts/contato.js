// Formulário de contato: guarda o pedido no Supabase (projeto Yggdrasil, schema portfolio) e oferece continuar pelo WhatsApp.
// Sem a chave, ou se o envio falhar, a mensagem segue pronta para o WhatsApp.

import { traduzir } from "./idioma.js";

const SUPABASE = {
  url: "https://jwegvpwltsvrldzfhrwh.supabase.co",
  // Chave publicável (sb_publishable_...), que pode ficar no site. A secreta nunca entra aqui.
  chave: "",
};
const WHATSAPP = "https://wa.me/5524998543878?text=";

function linkComMensagem({ nome, empresa, telefone, email, mensagem }, tipo) {
  const dados = [
    ["Empresa", empresa],
    ["WhatsApp", telefone],
    ["E-mail", email],
    ["Tipo de projeto", tipo],
  ];
  const linhas = dados.filter(([, valor]) => valor).map(([rotulo, valor]) => `${traduzir(rotulo)}: ${valor}`);
  return WHATSAPP + encodeURIComponent(`${traduzir("Olá, Bruno! Meu nome é")} ${nome}.\n${linhas.join("\n")}\n\n${mensagem}`);
}

async function guardar(pedido) {
  const resposta = await fetch(`${SUPABASE.url}/rest/v1/contatos`, {
    method: "POST",
    headers: { apikey: SUPABASE.chave, "Content-Type": "application/json", "Content-Profile": "portfolio", Prefer: "return=minimal" },
    body: JSON.stringify({ ...pedido, empresa: pedido.empresa || null, idioma: document.documentElement.lang }),
  });
  if (!resposta.ok) throw new Error(`O Supabase respondeu ${resposta.status}`);
}

export function iniciarContato() {
  const formulario = document.getElementById("formulario");
  const botao = formulario.querySelector("button");
  const aviso = formulario.querySelector(".form-status");
  if (SUPABASE.chave) formulario.querySelector(".via-whatsapp").remove();

  const qualProjeto = document.getElementById("qual-projeto");
  const campoOutro = qualProjeto.querySelector("input");
  const opcaoMarcada = () => formulario.querySelector("[name=assunto]:checked");

  // O campo "Qual?" só existe para quem marca "Outro"; desativado, não é exigido nem enviado
  function mostrarCampoOutro() {
    const ehOutro = opcaoMarcada()?.value === "outro";
    qualProjeto.hidden = !ehOutro;
    campoOutro.disabled = !ehOutro;
  }

  function aoEscolherTipo({ target }) {
    if (target.name !== "assunto") return;
    mostrarCampoOutro();
    if (target.value === "outro") campoOutro.focus();
  }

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
    const endereco = linkComMensagem(pedido, pedido.assunto_outro ?? opcaoMarcada().nextElementSibling.textContent);

    if (!SUPABASE.chave) {
      window.open(endereco, "_blank", "noopener");
      return avisar("A mensagem está pronta.", endereco);
    }

    botao.disabled = true;
    try {
      await guardar(pedido);
      formulario.reset();
      mostrarCampoOutro();
      avisar("Solicitação recebida. Vou analisar e responder. É urgente?", endereco);
    } catch (erro) {
      console.error(erro);
      avisar("Não consegui registrar agora, mas a mensagem está pronta.", endereco);
    } finally {
      botao.disabled = false;
    }
  }

  formulario.addEventListener("change", aoEscolherTipo);
  formulario.addEventListener("submit", enviar);
  formulario.hidden = false;
}

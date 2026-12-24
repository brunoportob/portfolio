// Tradução para o inglês: texto da página em português → texto em inglês.
// Ao mudar ou incluir um texto no index.html, atualize a linha dele aqui.
// Os textos próprios de cada projeto ficam em ferramentas/conteudo-dos-projetos.mjs.

import { INGLES_DOS_PROJETOS } from "./ingles-projetos.js";

const linkDoWhatsApp = (mensagem) => `https://wa.me/5524998543878?text=${encodeURIComponent(mensagem)}`;

export const INGLES = new Map([
  // Cabeçalho
  ["Bruno Porto · Desenvolvedor Full Stack", "Bruno Porto · Full Stack Developer"],
  [
    "Bruno Porto, desenvolvedor full stack em Resende - RJ. Desenvolvo sistemas web, aplicativos, sites e integrações com IA sob medida.",
    "Bruno Porto, full stack developer in Resende, Brazil. I build custom web systems, mobile apps, websites and AI integrations.",
  ],
  ["Projetos", "Projects"],
  ["Contato", "Contact"],
  ["Pesquisar…", "Search…"],
  ["Pesquisar projeto", "Search projects"],
  ["Idioma", "Language"],
  ["Alternar tema claro e escuro", "Toggle light and dark theme"],

  // Apresentação
  ["Desenvolvedor Full Stack · Resende - RJ", "Full Stack Developer · Resende, Brazil"],
  ["Desenvolvo", "I build custom"],
  ["sistemas web, aplicativos, sites e integrações com IA", "web systems, mobile apps, websites and AI integrations"],
  [
    "sob medida. Transformo planilhas e processos manuais em sistemas simples de usar e cuido do projeto inteiro: banco de dados, interface e publicação.",
    ". I turn spreadsheets and manual processes into easy-to-use systems, and I take care of the whole project: database, interface and deployment.",
  ],
  ["Falar sobre um projeto", "Talk about a project"],
  [
    linkDoWhatsApp("Olá, Bruno! Vi seu portfolio e quero conversar sobre um projeto."),
    linkDoWhatsApp("Hi, Bruno! I saw your portfolio and I'd like to talk about a project."),
  ],
  ["E-mail", "Email"],

  // Seção de projetos
  ["Destaques", "Featured"],
  ["Destaques anteriores", "Previous featured projects"],
  ["Próximos destaques", "Next featured projects"],
  ["Todos os projetos", "All projects"],
  ["Visualização", "View"],
  ["Lista", "List"],
  ["Grade", "Grid"],
  ["Nenhum projeto encontrado.", "No projects found."],
  ["Limpar pesquisa", "Clear search"],
  ["projeto", "project"],
  ["projetos", "projects"],
  ["na pesquisa", "found"],
  ["de", "of"],
  ["Fev", "Feb"],
  ["Abr", "Apr"],
  ["Mai", "May"],
  ["Ago", "Aug"],
  ["Set", "Sep"],
  ["Out", "Oct"],
  ["Dez", "Dec"],
  ["#ia", "#ai"],

  // Projetos
  ["Centro de Administração", "Admin Center"],
  [
    "Controle de acesso de todas as pessoas em todos os sistemas, com histórico de cada alteração.",
    "Access control for every person across every system, with a history of each change.",
  ],
  ["pfSense e UniFi MCP", "pfSense and UniFi MCP"],
  [
    "Conectores somente leitura para o Claude analisar firewall e rede Wi-Fi.",
    "Read-only connectors that let Claude analyze the firewall and Wi-Fi network.",
  ],
  [
    "Conecta o Claude ao Microsoft Planner para criar e atualizar tarefas por conversa.",
    "Connects Claude to Microsoft Planner to create and update tasks by chatting.",
  ],
  [
    "Site institucional que substituiu o WordPress. Conteúdo editável no banco e 4 idiomas.",
    "Company website that replaced WordPress. Database-driven editable content in 4 languages.",
  ],
  [
    "Requisições de material e almoxarifado, da abertura à conclusão. Substituiu um sistema legado em PHP.",
    "Material requests and warehouse management, from start to finish. Replaced a legacy PHP system.",
  ],
  [
    "Jornal digital interativo para um evento de cultura, com área de redação para publicar reportagens.",
    "Interactive digital newspaper for a culture event, with a newsroom area for publishing stories.",
  ],
  [
    "Cultura organizacional com moedas, níveis e loja de resgates. App para o colaborador, painel para o RH.",
    "Company culture with coins, levels and a rewards store. An app for employees, a dashboard for HR.",
  ],
  ["Agendamento de Veículos", "Vehicle Booking"],
  ["Reserva dos veículos da frota pelo celular.", "Book fleet vehicles from your phone."],
  [
    "Site bilíngue de fabricante de máquinas de embalagem industrial.",
    "Bilingual website for an industrial packaging machine manufacturer.",
  ],
  ["Gestão de Ativos", "Asset Management"],
  [
    "Inventário de TI com login Microsoft, auditoria e QR Code em cada equipamento.",
    "IT inventory with Microsoft sign-in, auditing and a QR code on every device.",
  ],
  ["Roleta de Prêmios", "Prize Wheel"],
  [
    "Sorteios animados para eventos, com controle de probabilidades e modo tela cheia.",
    "Animated prize draws for events, with probability control and full-screen mode.",
  ],
  [
    "Controle de ponto e distribuição de horas por projeto. Substituiu planilhas no fechamento mensal da engenharia.",
    "Time tracking and hours allocation per project. Replaced spreadsheets in the engineering team's monthly closing.",
  ],

  // Páginas dos projetos
  ...INGLES_DOS_PROJETOS,
  ["Sobre o projeto", "About the project"],
  ["O que ele faz", "What it does"],
  ["Por dentro", "Under the hood"],
  ["Precisa de algo parecido?", "Need something similar?"],
  ["Me conte como funciona hoje e o que você quer melhorar.", "Tell me how it works today and what you want to improve."],
  ["Conversar no WhatsApp", "Chat on WhatsApp"],
  ["Acessar o site", "Visit the website"],
  ["Outros projetos", "Other projects"],
  ["O que você achou?", "What do you think?"],
  ["Centro de Administração · Bruno Porto", "Admin Center · Bruno Porto"],
  ["pfSense e UniFi MCP · Bruno Porto", "pfSense and UniFi MCP · Bruno Porto"],
  ["Agendamento de Veículos · Bruno Porto", "Vehicle Booking · Bruno Porto"],
  ["Gestão de Ativos · Bruno Porto", "Asset Management · Bruno Porto"],
  ["Roleta de Prêmios · Bruno Porto", "Prize Wheel · Bruno Porto"],

  // Stack, contato e rodapé
  ["Mobile e desktop", "Mobile and desktop"],
  ["Integrações", "Integrations"],
  ["Deploy e infra", "Deployment and infrastructure"],
  ["Tem um projeto em mente? Me conte o que você precisa.", "Have a project in mind? Tell me what you need."],
  ["Rodapé", "Footer"],
]);

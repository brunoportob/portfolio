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

  // Página inicial: serviços, forma de trabalho e formulário
  ["Serviços", "Services"],
  ["Transformo planilhas e processos manuais em sistemas simples de usar", "I turn spreadsheets and manual processes into easy-to-use systems"],
  ["Crio", "I build custom"],
  ["sistemas web, aplicativos, sites e integrações com IA", "web systems, mobile apps, websites and AI integrations"],
  ["sob medida para empresas. Cuido do projeto inteiro: banco de dados, interface e publicação.", "for businesses. I take care of the whole project: database, interface and deployment."],
  ["Contar meu projeto", "Tell me about your project"],
  ["Ver projetos", "See projects"],
  ["O que eu faço", "What I do"],
  ["Sistemas web", "Web systems"],
  ["Para tirar da planilha pedidos, aprovações, horas, estoque ou controle de acesso.", "To move requests, approvals, hours, inventory or access control out of spreadsheets."],
  ["Aplicativos", "Mobile apps"],
  ["Para quem precisa resolver pelo celular, longe do computador.", "For people who need to get things done on their phone, away from a computer."],
  ["Sites", "Websites"],
  ["Para apresentar a empresa e receber contatos, com mais de um idioma se precisar.", "To present your company and receive inquiries, in more than one language if needed."],
  ["IA e integrações", "AI and integrations"],
  ["Para conectar o Claude às ferramentas que a equipe já usa e consultar ou registrar tudo por conversa.", "To connect Claude to the tools your team already uses, and look things up or log them by chatting."],
  ["Exemplos:", "Examples:"],
  ["Algumas telas", "A few screens"],
  ["Site em 4 idiomas", "Website in 4 languages"],
  ["Jornal digital com jogos", "Digital newspaper with games"],
  ["Aplicativo para eventos", "App for events"],
  ["Como trabalho", "How I work"],
  ["Conversa", "Conversation"],
  ["Você me conta como funciona hoje e onde o tempo se perde.", "You tell me how things work today and where time gets lost."],
  ["Proposta", "Proposal"],
  ["Digo o que vale a pena fazer, com escopo, prazo e valor antes de começar.", "I tell you what is worth building, with scope, timeline and price before starting."],
  ["Construção", "Development"],
  ["Você acompanha e testa versões funcionando, em vez de esperar pelo fim.", "You follow along and test working versions instead of waiting for the end."],
  ["No ar", "Launch"],
  ["Publico, importo os dados que você já tem e ajudo a equipe a começar.", "I deploy it, import the data you already have and help your team get started."],
  ["Seu nome", "Your name"],
  ["WhatsApp ou e-mail", "WhatsApp or email"],
  ["O que você precisa?", "What do you need?"],
  ["Sistema web", "Web system"],
  ["Aplicativo", "Mobile app"],
  ["Site", "Website"],
  ["IA ou integração", "AI or integration"],
  ["Ainda não sei", "Not sure yet"],
  ["Como funciona hoje?", "How does it work today?"],
  ["Ex.: controlamos os pedidos em uma planilha e perdemos o histórico.", "E.g.: we track orders in a spreadsheet and lose the history."],
  ["Enviar pelo WhatsApp", "Send via WhatsApp"],
  ["Enviar", "Send"],
  ["Uso seus dados só para responder a este contato.", "I only use your details to reply to this message."],
  ["Olá, Bruno! Meu nome é", "Hi, Bruno! My name is"],
  ["Continuar pelo WhatsApp", "Continue on WhatsApp"],
  ["A mensagem está pronta.", "Your message is ready."],
  ["Recebi seu contato e vou responder. Tem pressa?", "I got your message and will reply. In a hurry?"],
  ["Não consegui registrar agora, mas a mensagem está pronta.", "I couldn't save it right now, but your message is ready."],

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

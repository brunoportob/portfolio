// Tradução para o inglês: texto da página em português → texto em inglês.
// Ao mudar ou incluir um texto no index.html, atualize a linha dele aqui.
// Os textos próprios de cada projeto ficam em ferramentas/conteudo-dos-projetos.mjs.

import { INGLES_DOS_PROJETOS } from "./ingles-projetos.js";

const linkDoWhatsApp = (mensagem) => `https://wa.me/5524998543878?text=${encodeURIComponent(mensagem)}`;

export const INGLES = new Map([
  // Cabeçalho
  ["Bruno Porto · Desenvolvedor Full Stack", "Bruno Porto · Full Stack Developer"],
  [
    "Software sob medida para empresas: sistemas web, aplicativos, sites e integrações com IA, do modelo de dados à implantação. Bruno Porto, desenvolvedor full stack em Resende - RJ.",
    "Custom software for companies: web systems, mobile apps, websites and AI integrations, from data model to rollout. Bruno Porto, full stack developer in Resende, Brazil.",
  ],
  ["Projetos", "Projects"],
  ["Contato", "Contact"],
  ["Pesquisar…", "Search…"],
  ["Pesquisar projeto", "Search projects"],
  ["Idioma", "Language"],
  ["Alternar tema claro e escuro", "Toggle light and dark theme"],

  // Apresentação
  ["Falar no WhatsApp", "Chat on WhatsApp"],
  [
    linkDoWhatsApp("Olá, Bruno! Vi seu portfolio e gostaria de solicitar um orçamento."),
    linkDoWhatsApp("Hi, Bruno! I saw your portfolio and I'd like to request a quote."),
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
  ["Reserva de veículos da frota pelo celular, com registro de saída, retorno e quilometragem.", "Fleet vehicle booking on your phone, with departure, return and mileage records."],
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
  ["Software sob medida para empresas que cresceram além das planilhas", "Custom software for companies that have outgrown spreadsheets"],
  ["Projeto e desenvolvo", "I design and build"],
  ["sistemas web, aplicativos, sites e integrações com IA", "web systems, mobile apps, websites and AI integrations"],
  [
    "que organizam a operação, reduzem o trabalho repetido e registram cada decisão. Do modelo de dados à implantação, você trata direto com quem constrói.",
    "that organize operations, cut repetitive work and record every decision. From data model to rollout, you deal directly with the person building it.",
  ],
  ["Solicitar orçamento", "Request a quote"],
  ["Conhecer os projetos", "Explore the projects"],
  ["Especialidades", "Expertise"],
  ["Sistemas web", "Web systems"],
  ["Requisições, aprovações, horas e acessos em um fluxo único, com regras claras e histórico de cada decisão.", "Requests, approvals, hours and access in a single flow, with clear rules and a history of every decision."],
  ["Aplicativos", "Mobile apps"],
  ["A operação na mão de quem está em campo, com registro na hora e no lugar em que o trabalho acontece.", "Operations in the hands of people in the field, recorded when and where the work happens."],
  ["Sites", "Websites"],
  ["Presença digital que apresenta a empresa com clareza, em vários idiomas, e leva o visitante até o contato.", "A digital presence that presents your company clearly, in several languages, and leads visitors to get in touch."],
  ["IA e integrações", "AI and integrations"],
  ["IA conectada às ferramentas que a equipe já usa, com acesso controlado, para consultar dados e executar tarefas por conversa.", "AI connected to the tools your team already uses, with controlled access, to query data and carry out tasks by chatting."],
  ["Exemplos:", "Examples:"],
  ["Projetos em imagens", "Projects in pictures"],
  ["Site em 4 idiomas", "Website in 4 languages"],
  ["Jornal digital com jogos", "Digital newspaper with games"],
  ["Aplicativo para eventos", "App for events"],
  ["Método", "Method"],
  ["Diagnóstico", "Diagnosis"],
  ["Entendo o processo atual, quem participa dele e onde estão os gargalos.", "I study the current process, who takes part in it and where the bottlenecks are."],
  ["Proposta", "Proposal"],
  ["Você recebe escopo, prazo e investimento definidos antes de qualquer linha de código.", "You get a defined scope, timeline and investment before any code is written."],
  ["Desenvolvimento", "Development"],
  ["Entregas parciais em funcionamento, para validar cedo e corrigir o rumo sem desperdício.", "Working partial deliveries, to validate early and adjust course without waste."],
  ["Implantação", "Rollout"],
  ["Publicação, migração dos dados existentes e acompanhamento da equipe nos primeiros usos.", "Deployment, migration of existing data and support for the team as they get started."],
  ["Nome", "Name"],
  ["Empresa (opcional)", "Company (optional)"],
  ["Empresa", "Company"],
  ["Outro", "Other"],
  ["Qual?", "Which one?"],
  ["Tipo de projeto", "Project type"],
  ["Sistema web", "Web system"],
  ["Aplicativo", "Mobile app"],
  ["Site", "Website"],
  ["IA ou integração", "AI or integration"],
  ["Preciso de orientação", "I need guidance"],
  ["Descrição do projeto", "Project description"],
  ["Ex.: as requisições de compra circulam por e-mail e planilha. Precisamos de aprovação por setor e histórico.", "E.g.: purchase requests go around by email and spreadsheet. We need approval per department and a history."],
  ["Vamos avaliar o seu projeto", "Let's assess your project"],
  ["O pedido abre pronto no WhatsApp, é só enviar.", "Your request opens ready in WhatsApp, just hit send."],
  ["Prefere falar direto?", "Prefer to talk directly?"],
  ["Uso seus dados só para responder a este contato.", "I only use your details to reply to this message."],
  ["Olá, Bruno! Meu nome é", "Hi, Bruno! My name is"],
  ["Continuar pelo WhatsApp", "Continue on WhatsApp"],
  ["A mensagem está pronta.", "Your message is ready."],
  ["Solicitação recebida. Vou analisar e responder. É urgente?", "Request received. I will review it and reply. Is it urgent?"],
  ["Não consegui registrar agora, mas a mensagem está pronta.", "I couldn't save it right now, but your message is ready."],

  // Páginas dos projetos
  ...INGLES_DOS_PROJETOS,
  ["Sobre o projeto", "About the project"],
  ["O que ele faz", "What it does"],
  ["Por dentro", "Under the hood"],
  ["Um desafio parecido na sua empresa?", "A similar challenge in your company?"],
  ["Cada operação tem as suas regras. Descreva a sua, e eu avalio o que faz sentido construir e por onde começar.", "Every operation has its own rules. Describe yours, and I will assess what is worth building and where to start."],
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
  ["Descreva o desafio da sua empresa. Eu analiso o cenário e respondo com um caminho possível.", "Describe the challenge your company faces. I will review it and reply with a possible way forward."],
  ["Rodapé", "Footer"],
]);

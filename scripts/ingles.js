// Tradução para o inglês: texto da página em português → texto em inglês.
// Ao mudar ou incluir um texto no index.html, atualize a linha dele aqui.
// Os textos próprios de cada projeto ficam em ferramentas/conteudo-dos-projetos.mjs.

import { INGLES_DOS_PROJETOS } from "./ingles-projetos.js";

const linkDoWhatsApp = (mensagem) => `https://wa.me/5524998543878?text=${encodeURIComponent(mensagem)}`;

export const INGLES = new Map([
  // Cabeçalho
  ["Bruno Porto · Desenvolvedor Full Stack", "Bruno Porto · Full Stack Developer"],
  [
    "Portfólio de Bruno Porto, desenvolvedor full stack em Resende - RJ: sistemas web, aplicativos, sites e integrações com IA.",
    "Portfolio of Bruno Porto, full stack developer in Resende, Brazil: web systems, mobile apps, websites and AI integrations.",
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
    linkDoWhatsApp("Olá, Bruno! Vi seu portfolio e gostaria de conversar."),
    linkDoWhatsApp("Hi, Bruno! I saw your portfolio and I'd like to talk."),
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
  ["O que faço", "What I do"],
  ["Desenvolvedor Full Stack · Resende - RJ", "Full Stack Developer · Resende, Brazil"],
  ["Olá, sou Bruno Porto", "Hi, I'm Bruno Porto"],
  ["Desenvolvo", "I build"],
  ["sistemas web, aplicativos, sites e integrações com IA", "web systems, mobile apps, websites and AI integrations"],
  [
    ", do modelo de dados à interface e à publicação. Aqui estão os projetos que já construí, de sistemas que substituíram planilhas a conectores que ligam o Claude às ferramentas do dia a dia.",
    ", from data model to interface and deployment. Here are the projects I have built, from systems that replaced spreadsheets to connectors that link Claude to everyday tools.",
  ],
  ["Ver projetos", "View projects"],
  ["Entrar em contato", "Get in touch"],
  ["Sistemas web", "Web systems"],
  ["Sistemas de requisições, aprovações, horas e acessos, com regras claras e histórico de cada decisão.", "Systems for requests, approvals, hours and access, with clear rules and a history of every decision."],
  ["Aplicativos", "Mobile apps"],
  ["Aplicativos para resolver pelo celular: reservar um veículo, registrar o retorno, trocar moedas por prêmios.", "Apps to get things done on your phone: book a vehicle, record its return, exchange coins for rewards."],
  ["Sites", "Websites"],
  ["Sites institucionais e interativos, com conteúdo que a própria equipe consegue editar.", "Company and interactive websites, with content the team can edit on its own."],
  ["IA e integrações", "AI and integrations"],
  ["Conectores que ligam o Claude a ferramentas de trabalho, com acesso controlado, para consultar dados e executar tarefas por conversa.", "Connectors that link Claude to work tools, with controlled access, to query data and carry out tasks by chatting."],
  ["Exemplos:", "Examples:"],
  ["Projetos em imagens", "Projects in pictures"],
  ["Site em 4 idiomas", "Website in 4 languages"],
  ["Jornal digital com jogos", "Digital newspaper with games"],
  ["Aplicativo para eventos", "App for events"],
  ["Como trabalho", "How I work"],
  ["Entender", "Understand"],
  ["Começo pelo processo atual: quem participa dele e onde estão os gargalos.", "I start with the current process: who takes part in it and where the bottlenecks are."],
  ["Planejar", "Plan"],
  ["Defino o modelo de dados, as telas e as regras antes de escrever código.", "I define the data model, the screens and the rules before writing code."],
  ["Construir", "Build"],
  ["Entrego em partes que já funcionam, para validar cedo e corrigir o rumo.", "I deliver in working parts, to validate early and adjust course."],
  ["Publicar", "Deploy"],
  ["Coloco no ar, migro os dados que já existem e acompanho os primeiros usos.", "I deploy it, migrate the existing data and follow the first uses."],
  ["Nome", "Name"],
  ["Outro", "Other"],
  ["Qual assunto?", "Which subject?"],
  ["Assunto", "Subject"],
  ["Sistema web", "Web system"],
  ["Aplicativo", "Mobile app"],
  ["Site", "Website"],
  ["IA ou integração", "AI or integration"],
  ["Mensagem", "Message"],
  ["Enviar mensagem", "Send message"],
  ["Vamos conversar", "Let's talk"],
  ["A mensagem abre pronta no WhatsApp, é só enviar.", "Your message opens ready in WhatsApp, just hit send."],
  ["Prefere falar direto?", "Prefer to talk directly?"],
  ["Uso seus dados só para responder a este contato.", "I only use your details to reply to this message."],
  ["Olá, Bruno! Meu nome é", "Hi, Bruno! My name is"],
  ["Continuar pelo WhatsApp", "Continue on WhatsApp"],
  ["A mensagem está pronta.", "Your message is ready."],
  ["Mensagem recebida. Vou ler e responder.", "Message received. I will read it and reply."],
  ["Não consegui registrar agora, mas a mensagem está pronta.", "I couldn't save it right now, but your message is ready."],

  // Páginas dos projetos
  ...INGLES_DOS_PROJETOS,
  ["Sobre o projeto", "About the project"],
  ["O que ele faz", "What it does"],
  ["Por dentro", "Under the hood"],
  ["Quer saber mais sobre este projeto?", "Want to know more about this project?"],
  ["Me chame para conversar sobre como ele foi feito.", "Message me to talk about how it was built."],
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
  ["Quer saber mais sobre um projeto ou trocar uma ideia? Escreva para mim.", "Want to know more about a project or exchange ideas? Write to me."],
  ["Rodapé", "Footer"],
]);

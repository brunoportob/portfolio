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
  ["O que eu faço", "What I do"],
  ["Desenvolvedor Full Stack · Resende - RJ", "Full Stack Developer · Resende, Brazil"],
  ["Olá, sou Bruno Porto", "Hi, I'm Bruno Porto"],
  ["Desenvolvo", "I build"],
  ["sistemas web, aplicativos, sites e integrações com IA", "web systems, mobile apps, websites and AI integrations"],
  [
    "e cuido de todas as etapas, do banco de dados à publicação. Neste portfólio, apresento meus projetos e explico como cada um foi feito.",
    "and take care of every stage, from the database to deployment. In this portfolio, I present my projects and explain how each one was made.",
  ],
  ["Ver projetos", "View projects"],
  ["Entrar em contato", "Get in touch"],
  ["Sistemas web", "Web systems"],
  ["Sistemas para requisições, aprovações, controle de horas e de acessos, com regras claras e histórico das decisões.", "Systems for requests, approvals, time tracking and access control, with clear rules and a history of decisions."],
  ["Aplicativos", "Mobile apps"],
  ["Aplicativos para tarefas do dia a dia, como reservar um veículo ou trocar moedas por prêmios.", "Apps for everyday tasks, such as booking a vehicle or exchanging coins for rewards."],
  ["Sites", "Websites"],
  ["Sites institucionais e interativos, com conteúdo que a própria equipe pode atualizar.", "Company and interactive websites, with content the team can update on its own."],
  ["IA e integrações", "AI and integrations"],
  ["Conectores que permitem ao Claude consultar dados e executar tarefas em outras ferramentas, com acesso controlado.", "Connectors that let Claude query data and carry out tasks in other tools, with controlled access."],
  ["Exemplos:", "Examples:"],
  ["Como eu trabalho", "How I work"],
  ["Entender", "Understand"],
  ["Primeiro, entendo como o processo funciona hoje, quem participa e onde estão os problemas.", "First, I learn how the process works today, who takes part in it and where the problems are."],
  ["Planejar", "Plan"],
  ["Antes de programar, defino os dados, as telas e as regras do sistema.", "Before coding, I define the system's data, screens and rules."],
  ["Construir", "Build"],
  ["Desenvolvo em etapas e mostro cada parte pronta, para fazer os ajustes logo no início.", "I develop in stages and show each finished part, so adjustments happen early on."],
  ["Publicar", "Deploy"],
  ["Publico o sistema, migro os dados existentes e acompanho a equipe no começo do uso.", "I deploy the system, migrate the existing data and support the team as they start using it."],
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
  ["A mensagem abre pronta no WhatsApp. É só enviar.", "Your message opens ready in WhatsApp. Just hit send."],
  ["Prefere falar direto?", "Prefer to talk directly?"],
  ["Seus dados são usados apenas para responder à sua mensagem.", "Your details are only used to reply to your message."],
  ["Olá, Bruno! Meu nome é", "Hi, Bruno! My name is"],
  ["Continuar pelo WhatsApp", "Continue on WhatsApp"],
  ["A mensagem está pronta.", "Your message is ready."],
  ["Mensagem recebida. Vou ler e responder.", "Message received. I will read it and reply."],
  ["Não consegui registrar agora, mas a mensagem está pronta.", "I couldn't save it right now, but your message is ready."],

  // Páginas dos projetos
  ...INGLES_DOS_PROJETOS,
  ["Imagem anterior", "Previous image"],
  ["Próxima imagem", "Next image"],
  ["Ampliar", "Expand"],
  ["Ampliar imagem", "Expand image"],
  ["Fechar", "Close"],
  ["O problema", "The problem"],
  ["O que eu fiz", "What I did"],
  ["HTML e CSS", "HTML and CSS"],
  ["O que ele faz", "What it does"],
  ["Como foi feito", "How it was built"],
  ["Quer saber mais sobre este projeto?", "Want to know more about this project?"],
  ["Me chame no WhatsApp e eu conto como ele foi feito.", "Message me on WhatsApp and I'll tell you how it was built."],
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
  ["Quer saber mais sobre um projeto ou trocar uma ideia? Mande uma mensagem.", "Want to know more about a project or exchange ideas? Send me a message."],
  ["Rodapé", "Footer"],
]);

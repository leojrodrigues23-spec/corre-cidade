import {
  Bell,
  CalendarDays,
  Download,
  Home,
  Lightbulb,
  MessageCircle,
  Music,
  ShieldCheck,
  UserPlus,
  Users,
  type LucideIcon,
} from 'lucide-react-native';

import type { AccentName } from '@/theme';

/** Conteúdo de ajuda: tela de entrada, apresentação do primeiro acesso e tutorial. */

export type Feature = { icon: LucideIcon; accent: AccentName; title: string; text: string };

/** O que o app faz — resumo para quem ainda não conhece. */
export const FEATURES: Feature[] = [
  { icon: CalendarDays, accent: 'purple', title: 'Ensaios e cultos', text: 'Data, hora, local e as músicas de cada ensaio num só lugar.' },
  { icon: Users, accent: 'pink', title: 'Escala da banda', text: 'Quem toca o quê em cada culto. Cada um confirma a presença com um toque.' },
  { icon: Music, accent: 'green', title: 'Cifras no tom certo', text: 'Repertório da equipe com cifras que mudam de tom na hora.' },
  { icon: MessageCircle, accent: 'cyan', title: 'Chat de cada ensaio', text: 'Texto, foto e áudio, sem misturar com o grupo da igreja.' },
  { icon: Bell, accent: 'amber', title: 'Lembretes', text: 'Aviso quando você é escalado, quando marcam ensaio e antes de começar.' },
];

/** Primeiros passos, mostrados na tela de entrada. */
export const GETTING_STARTED = [
  { title: 'Crie sua conta', text: 'Com e-mail e senha ou com o Google.' },
  { title: 'Entre na equipe', text: 'Use o link de convite do líder. Se for o líder, crie o ministério da igreja.' },
  { title: 'Pronto', text: 'Veja seus ensaios, confirme a presença e abra as cifras.' },
];

/** Telas da apresentação do primeiro acesso. */
export type IntroSlide = Feature & { leaderOnly?: boolean };
export const INTRO_SLIDES: IntroSlide[] = [
  { icon: Home, accent: 'purple', title: 'Tudo da equipe de louvor', text: 'Ensaios, escala, cifras e conversa da banda em um app só. Vamos ver o básico em 1 minuto.' },
  { icon: CalendarDays, accent: 'purple', title: 'Seus ensaios', text: 'Na aba Agenda ficam os próximos ensaios e cultos. Toque em um para ver as músicas, a escala e o chat.' },
  { icon: Users, accent: 'pink', title: 'Confirme sua presença', text: 'Quando te escalarem você recebe um aviso. Abra o ensaio, vá em Escala e toque em Confirmar ou Recusar.' },
  { icon: Music, accent: 'green', title: 'Cifras no seu tom', text: 'No Repertório, abra uma música e toque em Transpor Tom. Dá para aumentar a letra e usar Dó-Ré-Mi.' },
  { icon: MessageCircle, accent: 'cyan', title: 'Chat do ensaio', text: 'Cada ensaio tem o seu chat. Segure o microfone para mandar áudio, ou envie foto do repertório impresso.' },
  { icon: Lightbulb, accent: 'amber', title: 'Sua ideia pode virar função', text: 'Sentiu falta de alguma coisa? Envie sua ideia em Perfil → Sugerir uma função. Quando ela entrar no app, aparece em Novidades e você recebe um aviso.' },
  { icon: ShieldCheck, accent: 'blue', title: 'Você organiza a equipe', text: 'Como líder, você cria ensaios (botão +), monta o setlist, escala a banda e cadastra músicas. Convide a equipe em Perfil → Convidar membros.', leaderOnly: true },
];

/** Tutorial completo (Perfil → Como usar o app). */
export type GuideSection = { icon: LucideIcon; accent: AccentName; title: string; steps: string[]; leaderSteps?: string[] };
export const GUIDE: GuideSection[] = [
  {
    icon: Home,
    accent: 'purple',
    title: 'Início',
    steps: [
      'Mostra o próximo ensaio com data, hora, local e quem já confirmou.',
      'Os atalhos levam direto para o ensaio, o repertório, o chat e a escala.',
      'O sino no topo mostra seus avisos (escala, novos ensaios, mensagens).',
    ],
  },
  {
    icon: CalendarDays,
    accent: 'purple',
    title: 'Agenda e ensaios',
    steps: [
      'A aba Agenda lista todos os ensaios e cultos marcados.',
      'Toque em um ensaio para ver três partes: Músicas, Escala e Chat.',
      'Em Músicas aparece o setlist na ordem, com o tom de cada música.',
    ],
    leaderSteps: [
      'Toque no + da Agenda para marcar um ensaio (tipo de culto, data, hora e local).',
      'No ensaio, use Adicionar música para montar o setlist e escolha o tom.',
      'Toque em Reordenar para mudar a ordem das músicas.',
    ],
  },
  {
    icon: Users,
    accent: 'pink',
    title: 'Escala',
    steps: [
      'Mostra quem toca cada função: vocal, back, violão, guitarra, baixo, teclado e bateria.',
      'Quando você é escalado recebe um aviso. Abra o ensaio → Escala e toque em Confirmar ou Recusar.',
    ],
    leaderSteps: [
      'Toque em uma função para escolher quem vai tocar. Quem toca aquele instrumento aparece primeiro.',
      'Use Deixar vago para tirar alguém da função.',
      'Precisa de mais vozes? Em Editar Escala, toque em + Back Vocal (ou outra função) para abrir mais uma vaga.',
      'Dá para escalar quem ainda não entrou no app. Quando a pessoa entrar pelo convite, a escala já é dela.',
    ],
  },
  {
    icon: Music,
    accent: 'green',
    title: 'Repertório e cifras',
    steps: [
      'A aba Repertório tem todas as músicas da equipe. Busque por nome, artista ou tom.',
      'Na cifra, toque em Transpor Tom para mudar o tom só para você.',
      'Use A− e A+ para mudar o tamanho da letra.',
      'Prefere Dó-Ré-Mi? Mude em Perfil → Notação dos acordes.',
      'Abrir no Cifra Club abre a busca da música no site, para consulta.',
    ],
    leaderSteps: [
      'Toque no + do Repertório para cadastrar uma música e colar a cifra.',
      'Na cifra, Editar Cifra permite corrigir letra e acordes.',
    ],
  },
  {
    icon: MessageCircle,
    accent: 'cyan',
    title: 'Chat do ensaio',
    steps: [
      'Cada ensaio tem seu próprio chat com a banda escalada.',
      'Segure o botão do microfone para gravar um áudio. Solte para enviar.',
      'Use o botão de anexo ou a câmera para mandar fotos.',
      'Você vê quem está digitando e quem já leu.',
    ],
  },
  {
    icon: Bell,
    accent: 'amber',
    title: 'Avisos',
    steps: [
      'Você recebe aviso quando é escalado, quando marcam um ensaio, antes do ensaio começar e de mensagens novas.',
      'Em Perfil → Preferências você liga ou desliga os avisos de ensaio e do chat e escolhe a antecedência do lembrete.',
    ],
  },
  {
    icon: UserPlus,
    accent: 'blue',
    title: 'Equipe e convites',
    steps: [
      'Para entrar numa equipe, use o link de convite que o líder mandou.',
      'Participa de mais de uma igreja? Troque em Perfil → Igreja e ministério.',
    ],
    leaderSteps: [
      'Em Perfil → Integrantes, cadastre a equipe pelo nome, com a função e o papel de cada um.',
      'Abra a pessoa, coloque o e-mail ou o WhatsApp e toque em Enviar: ela recebe um link só dela e entra já com a função certa.',
      'Se a pessoa criar a conta com o e-mail que você cadastrou, ela entra na equipe sozinha.',
      'Em Perfil → Convidar membros, compartilhe o link geral pelo WhatsApp.',
      'Escolha se quem usa o link entra direto ou precisa da sua aprovação. Os pedidos aparecem na mesma tela.',
      'Em Permissões da equipe, defina quem é líder (pode organizar ensaios e escalas).',
    ],
  },
  {
    icon: Lightbulb,
    accent: 'amber',
    title: 'Sugestões e novidades',
    steps: [
      'Tem uma ideia para o app? Vá em Perfil → Sugerir uma função, escreva a ideia e toque em Enviar.',
      'Acompanhe o andamento em Minhas sugestões: Recebida, Nos planos ou Adicionada ao app.',
      'Você recebe um aviso quando sua ideia muda de situação.',
      'Em Perfil → Novidades do app ficam as funções que entraram recentemente. O selo "Novo" mostra o que você ainda não viu.',
    ],
  },
  {
    icon: Download,
    accent: 'slate',
    title: 'Instalar no celular',
    steps: [
      'iPhone: abra o site no Safari, toque em Compartilhar e depois em "Adicionar à Tela de Início".',
      'Android: abra o site no Chrome, toque no menu ⋮ e depois em "Instalar app".',
      'O ícone fica na tela inicial e abre como um aplicativo.',
      'Quando houver novidade, aparece "Nova versão disponível". Toque em Atualizar.',
    ],
  },
];

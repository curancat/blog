/**
 * Dados dos 3 Miraculous (temas/admins), trilhas de som ambiente e posts iniciais.
 * Nomenclatura direta, normal e em português brasileiro.
 */

export const THEME_ORDER = ['cabra', 'galo', 'borboleta'];
export const ADMIN_ORDER = ['litlegot', 'abrax', 'psique'];

export const ADMIN_TO_THEME = {
  litlegot: 'cabra',
  abrax: 'galo',
  psique: 'borboleta',
};

export const THEME_TO_ADMIN = {
  cabra: 'litlegot',
  galo: 'abrax',
  borboleta: 'psique',
};

export const AMBIENT_TRACKS = {
  cabra: {
    id: 'cabra',
    label: 'Cabra — Estúdio Grafite',
    subtitle: 'Ambiente minimalista calmo (foco e desenho)',
    src: './audio/cabra-ambiente.wav',
    color: '#E2E8F0',
  },
  galo: {
    id: 'galo',
    label: 'Galo — Noite Cobalto',
    subtitle: 'Pad lo-fi quente com pulso suave',
    src: './audio/galo-ambiente.wav',
    color: '#F97316',
  },
  borboleta: {
    id: 'borboleta',
    label: 'Borboleta — Synth Violeta',
    subtitle: 'Sintetizador noturno atmosférico',
    src: './audio/borboleta-ambiente.wav',
    color: '#A855F7',
  },
};

export const MIRACULOUS_DATA = {
  cabra: {
    themeKey: 'cabra',
    adminKey: 'litlegot',
    label: 'Cabra',
    fullName: 'Miraculous da Cabra',
    shortDesc: 'Tema escuro grafite com destaque em prata e branco.',
    themeColor: '#090A0D',
    colors: {
      primary: '#E2E8F0',
      secondary: '#94A3B8',
      surface: '#13161D',
      bg: '#090A0D',
      soft: 'rgba(226, 232, 240, 0.11)',
      border: 'rgba(226, 232, 240, 0.30)',
      text: '#F1F5F9',
    },
    paletteSwatches: [
      { name: 'Fundo grafite', hex: '#090A0D' },
      { name: 'Superfície', hex: '#13161D' },
      { name: 'Prata principal', hex: '#E2E8F0' },
      { name: 'Cinza titânio', hex: '#94A3B8' },
    ],
    defaultBanner: './images/banner-cabra.png',
    specs: {
      kwami: 'Ziggy',
      kwamiAparicao:
        'Branco com chifres, braços, pernas e uma mancha ao redor do olho direito pretos; orelhas de cabra e cauda curta.',
      kwamiPersonalidade:
        'Gentil, curioso, expressivo e brincalhão. Gosta de educação (pede "por favor") e se emociona fácil com arte e histórias.',
      conceito: 'Paixão',
      joia: 'Par de presilhas de cabelo',
      joiaDetalhes:
        'Duas peças planas pretas com bordas e espirais cinza lembrando chifres de cabra. Possui 5 segmentos que indicam o tempo restante para portadores menores de idade.',
      joiaTemporada6:
        'A partir da 6ª temporada, fica maior e mais metálica, parecendo grandes chifres cinza curvados para dentro; ativada, ganha formato de diamante em degradê cinza e branco.',
      poderEspecial: 'Gênesis',
      poderDescricao:
        'Permite criar qualquer objeto real desenhando-o no ar com o pincel. Diferente do Talismã da Joaninha, os objetos criados são comuns e não têm propriedades mágicas próprias.',
      ferramenta: 'Pincel',
      ferramentaUso:
        'Ferramenta resistente usada para ativar o Gênesis, como bastão de apoio/defesa, comunicador e equipamento para respirar debaixo d’água.',
      ativacao: '“Balir” (PT-BR) / “Transforma-me” (PT-PT)',
      desativacao: 'Não confirmada oficialmente em PT-BR',
      portadorAtual: 'Nathaniel Kurtzberg (Caprikid)',
      origemCaixa: 'Caixa dos Miraculous Chinesa (8º signo do zodíaco chinês)',
      limitacoes: [
        'Os objetos gerados pelo Gênesis são físicos e reais, mas não possuem efeitos mágicos.',
        'Portadores menores de idade podem usar o poder uma vez por transformação, com limite de cerca de 5 minutos antes de voltar ao normal.',
        'Após destransformar, o kwami precisa se alimentar para recarregar.',
        'A partir do treino adulto na série, o portador pode manter a transformação e reutilizar o poder.',
      ],
      curiosidades: [
        'O nome Ziggy é uma referência ao músico David Bowie (Ziggy Stardust).',
        'No traje do Caprikid, o pincel fica encaixado na parte de trás da cintura quando não está em uso.',
        'Na 5ª temporada, o Miraculous chegou a ser reforjado em um anel Alliance antes de ser restaurado e devolvido a Nathaniel.',
      ],
    },
  },

  galo: {
    themeKey: 'galo',
    adminKey: 'abrax',
    label: 'Galo',
    fullName: 'Miraculous do Galo',
    shortDesc: 'Tema azul-cobalto escuro com destaque em laranja, ouro e vermelho.',
    themeColor: '#070A12',
    colors: {
      primary: '#F97316',
      secondary: '#F59E0B',
      tertiary: '#EF4444',
      surface: '#11182B',
      bg: '#070A12',
      soft: 'rgba(249, 115, 22, 0.13)',
      border: 'rgba(249, 115, 22, 0.36)',
      text: '#FDBA74',
    },
    paletteSwatches: [
      { name: 'Cobalto escuro', hex: '#070A12' },
      { name: 'Superfície', hex: '#11182B' },
      { name: 'Laranja solar', hex: '#F97316' },
      { name: 'Ouro âmbar', hex: '#F59E0B' },
    ],
    defaultBanner: './images/banner-galo.png',
    specs: {
      kwami: 'Orikko',
      kwamiAparicao:
        'Pele laranja-queimada em degradê mais claro na base, olhos laranja, crista na cabeça, bico amarelo e cauda com três pontas.',
      kwamiPersonalidade:
        'Direto, sério e confiante; costuma manter os olhos semicerrados nas primeiras aparições e é bem objetivo sobre as regras do seu poder.',
      conceito: 'Pretensão',
      joia: 'Anel de polegar',
      joiaDetalhes:
        'Dois anéis dourados ligados por corrente, com uma ponta no topo semelhante à espora de galo e 5 segmentos laranja (2 em cima, 3 embaixo).',
      joiaTemporada6:
        'Na 6ª temporada, passa a ter 3 segmentos vermelhos mais grossos e ponta mais fina; no modo camuflado de Marc, vira um elo dourado com linhas pretas lembrando a caneta-tinteiro.',
      poderEspecial: 'Sublimação',
      poderDescricao:
        'Concede ao portador qualquer habilidade ou superpoder específico que ele escolher para cumprir seu objetivo.',
      ferramenta: 'Caneta-tinteiro',
      ferramentaUso:
        'Ferramenta inquebrável usada em combate, como comunicador e também para respirar embaixo d’água.',
      ativacao: '“Nascer do sol” / “Sunrise” (EN)',
      desativacao: 'Não confirmada oficialmente',
      portadorAtual: 'Marc Anciel (Rooster Bold)',
      origemCaixa: 'Caixa dos Miraculous Chinesa (10º signo do zodíaco chinês)',
      limitacoes: [
        'A Sublimação precisa ser uma habilidade/poder, nunca um pedido ou desejo genérico.',
        'Não pode copiar um poder que já pertence a outro kwami (cada conceito é único).',
        'Não pode interferir na magia de outro kwami — por exemplo, não revela identidades secretas protegidas pela camuflagem quântica.',
        'Em portadores jovens, consome a energia em 5 minutos; já com domínio adulto (mostrado na 6ª temporada), pode ser usado sem limite de tempo.',
      ],
      curiosidades: [
        'O traje de Rooster Bold combina azul-cobalto muito escuro, casaco laranja com caudas em formato de penas, detalhes vermelhos e botas douradas.',
        'Marc Anciel (Rooster Bold) e Nathaniel Kurtzberg (Caprikid) estrearam juntos como heróis no episódio “Penaltime”.',
        'Um dos portadores mais antigos registrados na história da série foi Gōngjī, na China antiga.',
      ],
    },
  },

  borboleta: {
    themeKey: 'borboleta',
    adminKey: 'psique',
    label: 'Borboleta',
    fullName: 'Miraculous da Borboleta',
    shortDesc: 'Tema índigo escuro com destaque em violeta e lavanda.',
    themeColor: '#090710',
    colors: {
      primary: '#A855F7',
      secondary: '#C084FC',
      tertiary: '#DDD6FE',
      surface: '#161125',
      bg: '#090710',
      soft: 'rgba(168, 85, 247, 0.14)',
      border: 'rgba(168, 85, 247, 0.38)',
      text: '#D8B4FE',
    },
    paletteSwatches: [
      { name: 'Índigo escuro', hex: '#090710' },
      { name: 'Superfície', hex: '#161125' },
      { name: 'Violeta', hex: '#A855F7' },
      { name: 'Lavanda', hex: '#C084FC' },
    ],
    defaultBanner: './images/banner-borboleta.png',
    specs: {
      kwami: 'Nooroo',
      kwamiAparicao:
        'Pequeno, roxo-claro/lavanda, com quatro asas de borboleta (as inferiores com cauda longa), olhos roxo-escuros e uma espiral roxa na testa.',
      kwamiPersonalidade:
        'Educado, calmo, prestativo e conhecedor das regras dos Miraculous. Sempre demonstra desconforto quando seu poder é usado de forma errada.',
      conceito: 'Transmissão',
      joia: 'Broche relicário',
      joiaDetalhes:
        'Botão oval violeta intenso com borda escura, linhas finas ramificadas, dobradiça lateral (abre para guardar uma foto) e 4 tiras roxas claras formando asas.',
      joiaTemporada6:
        'Na 6ª temporada, as asas ficam mais grossas e detalhadas e o centro violeta ganha um anel luminoso com núcleo mais escuro. Nooroo também exibe padrões escuros nas asas quando parado.',
      poderEspecial: 'Kamikotização / Akumatização',
      poderDescricao:
        'Energiza uma borboleta comum (Kamiko para o bem, Akuma para o mal) que se liga a um objeto de alguém com emoção intensa, concedendo poderes e criando vínculo telepático.',
      ferramenta: 'Bengala',
      ferramentaUso:
        'Contém lâmina oculta, atua como comunicador e armazena borboletas no interior para uso posterior.',
      ativacao: '“Asas de luz, cresçam” (uso positivo) / “Asas negras, cresçam” (negativo)',
      desativacao: '“Asas de luz, caiam” / “Asas negras, caiam”',
      portadorAtual: 'Betterfly (verso alternativo) • Chrysalis / Cerise (série principal, S6)',
      origemCaixa: 'Caixa dos Miraculous Chinesa (nível superior)',
      limitacoes: [
        'Só detecta emoções (positivas ou negativas) — não lê pensamentos diretamente antes do vínculo.',
        'Quem recebe a borboleta precisa aceitar o acordo; se a emoção diminuir, o alvo pode recusar.',
        'Normalmente mantém um único campeão ativo por vez, precisando revogar o anterior antes de criar outro.',
        'Na 6ª temporada surgem variações avançadas: Ultrakuma (mais forte que Megakuma) e Antikuma (anula poderes temporariamente).',
      ],
      curiosidades: [
        'Em grego, a palavra “psique” (psychḗ) significa tanto mente quanto borboleta.',
        'Também é chamado de Miraculous da Mariposa em alguns episódios e traduções.',
        'Reúne várias habilidades ligadas ao mesmo conceito: empatia, telepatia, concessão e revogação de poderes.',
      ],
    },
  },
};

export function getMiraculousByTheme(themeKey) {
  return MIRACULOUS_DATA[themeKey] || MIRACULOUS_DATA.cabra;
}

export function getMiraculousByAdmin(adminKey) {
  const themeKey = ADMIN_TO_THEME[adminKey] || 'cabra';
  return MIRACULOUS_DATA[themeKey];
}

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;
const NOW = Date.now();

export const DEFAULT_BLOG_CONFIG = {
  name: 'Trio da Confusão',
  tagline: 'Blog coletivo · 3 admins · 3 temas',
  bio: 'Um perfil compartilhado por litlegot, abrax e psique. Aqui a gente posta desenhos, ideias, setups, vídeos, teorias de Miraculous e o caos organizado de cada semana.',
  bannerUrl: './images/banner-main.png',
  avatarUrl: '',
  defaultTheme: 'cabra',
  notice:
    'Use o menu de temas para alternar entre Cabra, Galo e Borboleta. Você também pode ligar o som ambiente e definir nome e foto no perfil para comentar.',
  footerText: 'Trio da Confusão — Administrado por litlegot, abrax e psique.',
  customAudioUrl: '',
  customAudioName: 'Trilha personalizada do blog',
};

export const DEFAULT_ADMIN_PROFILES = {
  litlegot: {
    key: 'litlegot',
    handle: 'litlegot',
    displayName: 'litlegot',
    role: 'Admin · Tema Cabra',
    themeKey: 'cabra',
    miraculousLabel: 'Miraculous da Cabra',
    kwami: 'Ziggy',
    avatarUrl: '',
    bannerUrl: './images/banner-cabra.png',
    bio: 'Desenho digital, rascunhos, design de interface e projetos criativos no geral. Time Ziggy / Caprikid.',
    communityName: 'Comunidade de litlegot',
    communityTagline: 'Arte, rascunhos, referências visuais e design',
    communityDescription:
      'Espaço para acompanhar desenhos em andamento, testes de estilo, dicas de mesa digitalizadora e posts no tema do Miraculous da Cabra.',
    communityBannerUrl: './images/banner-cabra.png',
    communityRules: [
      'Respeite o trabalho e a opinião de todo mundo nos comentários.',
      'Ao sugerir referências ou links, informe o que é antes.',
      'Sem spam ou divulgação fora do assunto do post.',
    ],
  },
  abrax: {
    key: 'abrax',
    handle: 'abrax',
    displayName: 'abrax',
    role: 'Admin · Tema Galo',
    themeKey: 'galo',
    miraculousLabel: 'Miraculous do Galo',
    kwami: 'Orikko',
    avatarUrl: '',
    bannerUrl: './images/banner-galo.png',
    bio: 'Escrita, roteiros, tecnologia, testes de setup e discussões aleatórias da madrugada. Time Orikko / Rooster Bold.',
    communityName: 'Comunidade de abrax',
    communityTagline: 'Texto, tecnologia, setups e experimentos',
    communityDescription:
      'Cantinho para anotações, análises rápidas, ferramentas úteis, roteiros e atualizações no tema do Miraculous do Galo.',
    communityBannerUrl: './images/banner-galo.png',
    communityRules: [
      'Debates são bem-vindos, desde que com respeito.',
      'Avise quando um comentário tiver spoiler de episódio novo.',
      'Mantenha os comentários organizados dentro do tema da postagem.',
    ],
  },
  psique: {
    key: 'psique',
    handle: 'psique',
    displayName: 'psique',
    role: 'Admin · Tema Borboleta',
    themeKey: 'borboleta',
    miraculousLabel: 'Miraculous da Borboleta',
    kwami: 'Nooroo',
    avatarUrl: '',
    bannerUrl: './images/banner-borboleta.png',
    bio: 'Música, edição de vídeo, teorias de Miraculous e playlists para focar. Time Nooroo / Borboleta.',
    communityName: 'Comunidade de psique',
    communityTagline: 'Teorias, música, edição e recomendações',
    communityDescription:
      'Posts sobre episódios, detalhes de roteiro, trilhas sonoras, clipes e bastidores de edição no tema do Miraculous da Borboleta.',
    communityBannerUrl: './images/banner-borboleta.png',
    communityRules: [
      'Marque spoilers com [SPOILER] antes do texto.',
      'Críticas construtivas são sempre bem-vindas.',
      'Nada de ataques pessoais ou flood de GIFs.',
    ],
  },
};

export const DEFAULT_POSTS = {
  post_boas_vindas: {
    id: 'post_boas_vindas',
    title: 'Bem-vindos ao novo Trio da Confusão',
    content:
      'Colocamos no ar a versão nova do nosso blog coletivo! A ideia é simples: um único espaço administrado por nós três (**litlegot**, **abrax** e **psique**), onde cada um tem sua própria comunidade e seu tema escuro inspirado em um Miraculous.\n\nO que você já pode fazer por aqui:\n- Trocar o tema entre **Cabra**, **Galo** e **Borboleta** no menu de temas\n- Ligar o **som de fundo** (trilha automática por tema ou faixa escolhida)\n- Filtrar postagens por admin, tema, hashtag ou tipo de mídia\n- Ordenar por mais novos, mais curtidos, mais antigos ou mais comentados\n- Abrir os comentários em popup, mandar GIFs e responder outras pessoas\n- Configurar seu **nome de identificação** e **foto de perfil** usando seu ID anônimo\n\nSe quiser mandar um oi, é só abrir os comentários aqui embaixo.',
    authorKey: 'litlegot',
    communityKey: 'geral',
    themeKey: 'cabra',
    hashtags: ['novidades', 'trio', 'miraculous', 'blog'],
    media: [
      {
        url: './images/banner-main.png',
        type: 'image',
        provider: 'local',
        caption: 'Visual do cabeçalho principal com as cores dos três temas.',
      },
    ],
    createdAt: NOW - 2 * HOUR,
    updatedAt: NOW - 2 * HOUR,
    likesCount: 42,
    commentsCount: 3,
    pinned: true,
    status: 'published',
    isSeed: true,
  },

  post_cabra_setup: {
    id: 'post_cabra_setup',
    title: 'Organizando a mesa de desenho e testando pincéis novos',
    content:
      'Passei o fim de semana arrumando o canto de desenho para ficar mais limpo e direto ao ponto. Menos cabos aparecendo, iluminação fria mais suave e um caderno só para rascunhos rápidos antes de passar para a mesa digitalizadora.\n\nAproveitei para estudar os detalhes do novo visual do **Caprikid** e do pincel da 6ª temporada — o acabamento em cinza metálico e preto combinou demais com a paleta do nosso tema Cabra.\n\nSe vocês quiserem, no próximo post eu deixo a lista das configurações de traço que mais uso.',
    authorKey: 'litlegot',
    communityKey: 'litlegot',
    themeKey: 'cabra',
    hashtags: ['desenho', 'cabra', 'setup', 'arte'],
    media: [
      {
        url: './images/post-sketch-desk.png',
        type: 'image',
        provider: 'local',
        caption: 'Mesa atualizada para os rascunhos da semana.',
      },
    ],
    createdAt: NOW - 1 * DAY,
    updatedAt: NOW - 1 * DAY,
    likesCount: 29,
    commentsCount: 2,
    pinned: false,
    status: 'published',
    isSeed: true,
  },

  post_galo_setup: {
    id: 'post_galo_setup',
    title: 'Diário de setup + anotações sobre o poder da Sublimação',
    content:
      'Mudei a iluminação atrás do monitor para um laranja bem suave contra o fundo azul escuro — cansa bem menos a vista quando fico escrevendo de madrugada.\n\nTambém revisei as regras oficiais do **Miraculous do Galo (Orikko)** para montar a aba de fichas aqui do blog. Muita gente esquece que a Sublimação tem limites bem claros:\n- Precisa ser uma habilidade específica, não um desejo solto\n- Não copia poderes que já pertencem a outro kwami\n- Não quebra a camuflagem quântica de outros portadores\n\nQual habilidade criativa vocês escolheriam se pudessem usar uma vez?',
    authorKey: 'abrax',
    communityKey: 'abrax',
    themeKey: 'galo',
    hashtags: ['galo', 'setup', 'roteiro', 'miraculous'],
    media: [
      {
        url: './images/post-cobalt-setup.png',
        type: 'image',
        provider: 'local',
        caption: 'Iluminação noturna para escrever e testar código.',
      },
    ],
    createdAt: NOW - 3 * DAY,
    updatedAt: NOW - 3 * DAY,
    likesCount: 54,
    commentsCount: 2,
    pinned: true,
    status: 'published',
    isSeed: true,
  },

  post_borboleta_audio: {
    id: 'post_borboleta_audio',
    title: 'Trilhas, edição de áudio e o visual da Borboleta na 6ª temporada',
    content:
      'Finalizei um teste de mixagem usando uma playlist mais calma para trabalhar nos próximos vídeos curtos do blog. Adorei como a luz violeta baixa deixou o estúdio bem confortável.\n\nAproveitando o tema: o que vocês acharam do redesign do **Broche da Borboleta** e do **Nooroo** na 6ª temporada? As asas mais detalhadas e a diferença entre **Kamiko**, **Akuma**, **Ultrakuma** e **Antikuma** deixaram a parte de roteiro bem mais interessante de analisar.',
    authorKey: 'psique',
    communityKey: 'psique',
    themeKey: 'borboleta',
    hashtags: ['borboleta', 'musica', 'teorias', 'edicao'],
    media: [
      {
        url: './images/post-violet-synth.png',
        type: 'image',
        provider: 'local',
        caption: 'Teste de áudio e gravação para os próximos posts.',
      },
    ],
    createdAt: NOW - 5 * DAY,
    updatedAt: NOW - 5 * DAY,
    likesCount: 67,
    commentsCount: 2,
    pinned: true,
    status: 'published',
    isSeed: true,
  },

  post_video_preview: {
    id: 'post_video_preview',
    title: 'Teste de preview de vídeo por link da nuvem',
    content:
      'Deixando esse post de exemplo para mostrar como funcionam os previews de vídeo direto por link. Quando um admin cola um link do **YouTube**, **Vimeo**, **Google Drive**, **Cloudinary** ou um arquivo **.mp4/.webm**, o blog monta o player automaticamente dentro do card.\n\nClique no botão de play abaixo para carregar o vídeo sem sair da página.',
    authorKey: 'abrax',
    communityKey: 'abrax',
    themeKey: 'galo',
    hashtags: ['video', 'novidades', 'projetos'],
    media: [
      {
        url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
        type: 'youtube',
        videoId: 'jfKfPfyJRdk',
        embedUrl: 'https://www.youtube-nocookie.com/embed/jfKfPfyJRdk?rel=0',
        thumbUrl: './images/banner-galo.png',
        provider: 'YouTube',
        caption: 'Rádio lo-fi de exemplo — link incorporado com carregamento sob demanda.',
      },
    ],
    createdAt: NOW - 8 * DAY,
    updatedAt: NOW - 8 * DAY,
    likesCount: 19,
    commentsCount: 1,
    pinned: false,
    status: 'published',
    isSeed: true,
  },

  post_borboleta_notas: {
    id: 'post_borboleta_notas',
    title: 'Lista rápida: 3 ideias que queremos testar neste mês',
    content:
      'Conversamos ontem e separamos três formatos novos para testar com vocês por aqui:\n\n1. **Post coletivo da semana** — cada um comenta a mesma pergunta no próprio estilo.\n2. **Galeria de rascunhos e bastidores** — prints, esboços e vídeos curtos direto da nuvem.\n3. **Tópicos por hashtag** — para achar qualquer assunto antigo em segundos.\n\nFaltou alguma ideia? Deixe sua sugestão nos comentários.',
    authorKey: 'psique',
    communityKey: 'psique',
    themeKey: 'borboleta',
    hashtags: ['projetos', 'trio', 'rotina'],
    media: [],
    createdAt: NOW - 14 * DAY,
    updatedAt: NOW - 14 * DAY,
    likesCount: 38,
    commentsCount: 1,
    pinned: false,
    status: 'published',
    isSeed: true,
  },
};

export const DEFAULT_COMMENTS = {
  post_boas_vindas: {
    c_welcome_1: {
      id: 'c_welcome_1',
      text: 'Ficou muito limpo o visual escuro! Testei os três temas e o do Galo está incrível.',
      authorId: 'TC-4M9K-22P1',
      authorName: 'rafa.dev',
      authorAvatar: '',
      presetId: 'cyan',
      isAdmin: false,
      createdAt: NOW - 95 * 60 * 1000,
      likesCount: 5,
      parentId: null,
    },
    c_welcome_2: {
      id: 'c_welcome_2',
      text: 'Valeu! A gente queria algo rápido no celular e sem poluição na tela.',
      authorId: 'abrax',
      authorName: 'abrax',
      authorAvatar: '',
      isAdmin: true,
      adminKey: 'abrax',
      createdAt: NOW - 70 * 60 * 1000,
      likesCount: 3,
      parentId: 'c_welcome_1',
    },
    c_welcome_3: {
      id: 'c_welcome_3',
      text: 'Gostei de poder colocar nome e foto sem precisar criar conta.',
      authorId: 'TC-8X2L-90D4',
      authorName: 'camila',
      authorAvatar: '',
      presetId: 'violet',
      isAdmin: false,
      createdAt: NOW - 35 * 60 * 1000,
      likesCount: 4,
      parentId: null,
    },
  },
  post_cabra_setup: {
    c_cabra_1: {
      id: 'c_cabra_1',
      text: 'Posta sim as configurações de pincel! Esse caderno em preto e branco ficou ótimo.',
      authorId: 'TC-7Q3N-15B8',
      authorName: 'lucas_art',
      authorAvatar: '',
      presetId: 'silver',
      isAdmin: false,
      createdAt: NOW - 18 * HOUR,
      likesCount: 6,
      parentId: null,
    },
    c_cabra_2: {
      id: 'c_cabra_2',
      text: 'Anotado, vou separar os prints ainda essa semana.',
      authorId: 'litlegot',
      authorName: 'litlegot',
      authorAvatar: '',
      isAdmin: true,
      adminKey: 'litlegot',
      createdAt: NOW - 16 * HOUR,
      likesCount: 2,
      parentId: 'c_cabra_1',
    },
  },
  post_galo_setup: {
    c_galo_1: {
      id: 'c_galo_1',
      text: 'Eu escolheria aprender qualquer idioma instantaneamente por 5 minutos kkk',
      authorId: 'TC-3H6V-71R2',
      authorName: 'duda',
      authorAvatar: '',
      presetId: 'amber',
      isAdmin: false,
      createdAt: NOW - 2 * DAY,
      likesCount: 11,
      parentId: null,
    },
    c_galo_2: {
      id: 'c_galo_2',
      text: 'Essa é boa e ainda respeita a regra de não copiar outro kwami.',
      authorId: 'abrax',
      authorName: 'abrax',
      authorAvatar: '',
      isAdmin: true,
      adminKey: 'abrax',
      createdAt: NOW - 2 * DAY + 2 * HOUR,
      likesCount: 4,
      parentId: 'c_galo_1',
    },
  },
  post_borboleta_audio: {
    c_borb_1: {
      id: 'c_borb_1',
      text: 'O conceito de Antikuma mudou bastante o ritmo dos episódios, muito bom.',
      authorId: 'TC-9K4W-54E3',
      authorName: 'nina_m',
      authorAvatar: '',
      presetId: 'indigo',
      isAdmin: false,
      createdAt: NOW - 4 * DAY,
      likesCount: 9,
      parentId: null,
    },
    c_borb_2: {
      id: 'c_borb_2',
      text: 'Sim! Vou fazer um post separando todas as diferenças em tópicos.',
      authorId: 'psique',
      authorName: 'psique',
      authorAvatar: '',
      isAdmin: true,
      adminKey: 'psique',
      createdAt: NOW - 4 * DAY + HOUR,
      likesCount: 5,
      parentId: 'c_borb_1',
    },
  },
  post_video_preview: {
    c_vid_1: {
      id: 'c_vid_1',
      text: 'Carregou rapidinho aqui no celular, boa escolha deixar o play sob demanda.',
      authorId: 'TC-2P8J-41F6',
      authorName: 'thiago',
      authorAvatar: '',
      presetId: 'emerald',
      isAdmin: false,
      createdAt: NOW - 6 * DAY,
      likesCount: 3,
      parentId: null,
    },
  },
  post_borboleta_notas: {
    c_notas_1: {
      id: 'c_notas_1',
      text: 'Voto no post coletivo da semana! Sempre rende boas respostas.',
      authorId: 'TC-8X2L-90D4',
      authorName: 'camila',
      authorAvatar: '',
      presetId: 'violet',
      isAdmin: false,
      createdAt: NOW - 11 * DAY,
      likesCount: 7,
      parentId: null,
    },
  },
};

export const RTDB_RULES_SNIPPET = `{
  "rules": {
    "blogConfig": {
      ".read": true,
      ".write": "auth != null"
    },
    "adminProfiles": {
      ".read": true,
      ".write": "auth != null"
    },
    "admins": {
      "$uid": {
        ".read": "auth != null && auth.uid == $uid",
        ".write": "auth != null && auth.uid == $uid"
      }
    },
    "posts": {
      ".read": true,
      ".indexOn": ["createdAt", "likesCount", "authorKey", "communityKey", "themeKey"],
      "$postId": {
        ".write": "auth != null",
        "likesCount": {
          ".write": true,
          ".validate": "newData.isNumber() && newData.val() >= 0"
        },
        "commentsCount": {
          ".write": true,
          ".validate": "newData.isNumber() && newData.val() >= 0"
        }
      }
    },
    "postLikes": {
      ".read": true,
      "$postId": {
        "$visitorKey": {
          ".write": true
        }
      }
    },
    "comments": {
      ".read": true,
      "$postId": {
        "$commentId": {
          ".write": "auth != null || (!data.exists() && newData.child('isAdmin').val() != true) || (data.exists() && data.child('isAdmin').val() != true)",
          "likesCount": {
            ".write": true,
            ".validate": "newData.isNumber() && newData.val() >= 0"
          }
        }
      }
    },
    "anonProfiles": {
      ".read": true,
      "$visitorId": {
        ".write": true
      }
    }
  }
}`;
